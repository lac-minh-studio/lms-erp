import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import {
  collection,
  collectionGroup,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore'

// Unit test Security Rules theo ma trận RBAC. Chạy bằng: pnpm test:rules (cần Firestore Emulator).

let env: RulesTestEnvironment

const WS = 'ws1'
const users = ['owner', 'admin', 'member', 'memberV', 'outsider', 'guest', 'guestX'] as const
type Uid = (typeof users)[number]

// Thư viện test trả Firestore bản compat, hàm modular vẫn dùng được nên ép kiểu.
const as = (uid: Uid) => env.authenticatedContext(uid, { email: `${uid}@team.vn` }).firestore() as unknown as Firestore
const anon = () => env.unauthenticatedContext().firestore() as unknown as Firestore

const board = (over: Record<string, unknown>) => ({
  workspaceId: WS,
  name: 'Bảng',
  description: '',
  color: 'slate',
  visibility: 'workspace',
  status: 'active',
  memberIds: ['owner'],
  memberRoles: { owner: 'board_admin' },
  createdBy: 'owner',
  archivedAt: null,
  version: 0,
  ...over,
})

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-trello-clone',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})

afterAll(async () => {
  await env.cleanup()
})

// Dữ liệu mẫu: ws1 có owner, admin, member, memberV. guest và guestX không thuộc workspace.
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore() as unknown as Firestore
    for (const u of users) await setDoc(doc(db, 'users', u), { email: `${u}@team.vn`, fullName: u, status: 'active' })
    await setDoc(doc(db, 'workspaces', WS), { name: 'Sản phẩm', description: '', ownerId: 'owner', status: 'active', createdBy: 'owner' })
    const roles: Record<string, string> = { owner: 'owner', admin: 'admin', member: 'member', memberV: 'member' }
    for (const [uid, role] of Object.entries(roles)) {
      await setDoc(doc(db, 'workspaces', WS, 'members', uid), { workspaceId: WS, userId: uid, role })
    }
    await setDoc(doc(db, 'workspaces', WS, 'invites', 'i1'), { email: 'new@team.vn', status: 'pending', scope: 'workspace' })

    await setDoc(doc(db, 'boards', 'bPrivate'), board({ visibility: 'private', memberIds: ['owner', 'memberV'], memberRoles: { owner: 'board_admin', memberV: 'viewer' } }))
    await setDoc(doc(db, 'boards', 'bWs'), board({}))
    await setDoc(doc(db, 'boards', 'bPublic'), board({ visibility: 'public' }))
    await setDoc(doc(db, 'boards', 'bGuest'), board({ visibility: 'private', memberIds: ['owner', 'guest', 'guestX'], memberRoles: { owner: 'board_admin', guest: 'viewer', guestX: 'board_admin' } }))
    await setDoc(doc(db, 'boards', 'bArchived'), board({ status: 'archived' }))
    await setDoc(doc(db, 'boards', 'bPrivate', 'members', 'memberV'), { boardId: 'bPrivate', workspaceId: WS, userId: 'memberV', role: 'viewer', isGuest: false })
    await setDoc(doc(db, 'boards', 'bGuest', 'members', 'guest'), { boardId: 'bGuest', workspaceId: WS, userId: 'guest', role: 'viewer', isGuest: true })

    await setDoc(doc(db, 'permissionUpdates', 'p1'), { targetUserId: 'member', action: 'ROLE_CHANGED' })
    await setDoc(doc(db, 'auditLogs', 'a1'), { action: 'x' })
  })
})

describe('users', () => {
  it('người đăng nhập xem được hồ sơ người khác', async () => {
    await assertSucceeds(getDoc(doc(as('member'), 'users', 'owner')))
  })
  it('chưa đăng nhập không xem được, không ai liệt kê được', async () => {
    await assertFails(getDoc(doc(anon(), 'users', 'owner')))
    await assertFails(getDocs(collection(as('owner'), 'users')))
  })
  it('chỉ tự tạo hồ sơ của mình đúng khuôn', async () => {
    const profile = { email: 'newbie@team.vn', fullName: 'Người mới', providerId: 'password', emailVerified: false, status: 'active', createdAt: serverTimestamp() }
    const db = env.authenticatedContext('newbie', { email: 'newbie@team.vn' }).firestore() as unknown as Firestore
    await assertSucceeds(setDoc(doc(db, 'users', 'newbie'), profile))
    await assertFails(setDoc(doc(db, 'users', 'someone'), profile))
  })
  it('không tự đổi trạng thái tài khoản', async () => {
    await assertFails(updateDoc(doc(as('member'), 'users', 'member'), { status: 'locked' }))
    await assertSucceeds(updateDoc(doc(as('member'), 'users', 'member'), { fullName: 'Tên mới' }))
  })
})

describe('workspaces', () => {
  it('thành viên đọc được, người ngoài và Guest không', async () => {
    await assertSucceeds(getDoc(doc(as('member'), 'workspaces', WS)))
    await assertFails(getDoc(doc(as('outsider'), 'workspaces', WS)))
    await assertFails(getDoc(doc(as('guest'), 'workspaces', WS)))
  })
  it('tạo workspace phải kèm vai trò Owner của chính mình', async () => {
    const db = as('outsider')
    const ws = { name: 'Mới', description: '', color: 'slate', ownerId: 'outsider', status: 'active', createdBy: 'outsider', createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
    await assertFails(setDoc(doc(db, 'workspaces', 'ws2'), ws))
    const batch = writeBatch(db)
    batch.set(doc(db, 'workspaces', 'ws2'), ws)
    batch.set(doc(db, 'workspaces', 'ws2', 'members', 'outsider'), { workspaceId: 'ws2', userId: 'outsider', role: 'owner', joinedAt: serverTimestamp() })
    await assertSucceeds(batch.commit())
  })
  it('Owner/Admin sửa tên, Member không', async () => {
    const patch = { name: 'Tên mới', description: 'mô tả', updatedAt: serverTimestamp() }
    await assertSucceeds(updateDoc(doc(as('admin'), 'workspaces', WS), patch))
    await assertFails(updateDoc(doc(as('member'), 'workspaces', WS), patch))
  })
  it('chỉ Owner xóa mềm workspace', async () => {
    const del = (uid: Uid) => ({ status: 'archived', deletedAt: serverTimestamp(), deletedBy: uid, updatedAt: serverTimestamp() })
    await assertFails(updateDoc(doc(as('admin'), 'workspaces', WS), del('admin')))
    await assertSucceeds(updateDoc(doc(as('owner'), 'workspaces', WS), del('owner')))
  })
  it('không ai xóa hẳn workspace từ client', async () => {
    await assertFails(deleteDoc(doc(as('owner'), 'workspaces', WS)))
  })
})

describe('workspaces/{id}/members', () => {
  it('thành viên xem danh sách, người ngoài và Guest không', async () => {
    await assertSucceeds(getDocs(collection(as('member'), 'workspaces', WS, 'members')))
    await assertFails(getDocs(collection(as('outsider'), 'workspaces', WS, 'members')))
    await assertFails(getDocs(collection(as('guest'), 'workspaces', WS, 'members')))
  })
  it('mời, đổi vai trò, gỡ không làm được từ client (chỉ Cloud Functions)', async () => {
    await assertFails(setDoc(doc(as('owner'), 'workspaces', WS, 'members', 'outsider'), { workspaceId: WS, userId: 'outsider', role: 'member' }))
    await assertFails(updateDoc(doc(as('owner'), 'workspaces', WS, 'members', 'member'), { role: 'admin' }))
    await assertFails(deleteDoc(doc(as('owner'), 'workspaces', WS, 'members', 'member')))
  })
  it('không tự nâng mình lên Owner ở workspace có sẵn', async () => {
    await assertFails(setDoc(doc(as('outsider'), 'workspaces', WS, 'members', 'outsider'), { workspaceId: WS, userId: 'outsider', role: 'owner', joinedAt: serverTimestamp() }))
    await assertFails(updateDoc(doc(as('member'), 'workspaces', WS, 'members', 'member'), { role: 'owner' }))
  })
  it('truy vấn "vai trò của tôi" chỉ trả của mình', async () => {
    await assertSucceeds(getDocs(query(collectionGroup(as('member'), 'members'), where('userId', '==', 'member'))))
    await assertFails(getDocs(query(collectionGroup(as('member'), 'members'), where('userId', '==', 'owner'))))
  })
  it('lời mời đang chờ: Owner/Admin xem, Member không, không ai ghi', async () => {
    await assertSucceeds(getDocs(collection(as('admin'), 'workspaces', WS, 'invites')))
    await assertFails(getDocs(collection(as('member'), 'workspaces', WS, 'invites')))
    await assertFails(setDoc(doc(as('owner'), 'workspaces', WS, 'invites', 'i2'), { email: 'x@team.vn' }))
  })
})

describe('boards: quyền đọc', () => {
  it('bảng riêng tư: Owner/Admin workspace và người được thêm xem được, Member khác không', async () => {
    await assertSucceeds(getDoc(doc(as('owner'), 'boards', 'bPrivate')))
    await assertSucceeds(getDoc(doc(as('admin'), 'boards', 'bPrivate')))
    await assertSucceeds(getDoc(doc(as('memberV'), 'boards', 'bPrivate')))
    await assertFails(getDoc(doc(as('member'), 'boards', 'bPrivate')))
    await assertFails(getDoc(doc(as('outsider'), 'boards', 'bPrivate')))
  })
  it('bảng workspace: thành viên workspace xem được, người ngoài không', async () => {
    await assertSucceeds(getDoc(doc(as('member'), 'boards', 'bWs')))
    await assertFails(getDoc(doc(as('outsider'), 'boards', 'bWs')))
    await assertFails(getDoc(doc(anon(), 'boards', 'bWs')))
  })
  it('bảng public: ai cũng đọc được, kể cả chưa đăng nhập', async () => {
    await assertSucceeds(getDoc(doc(anon(), 'boards', 'bPublic')))
    await assertSucceeds(getDoc(doc(as('outsider'), 'boards', 'bPublic')))
  })
  it('Single-Board Guest chỉ xem đúng bảng được mời', async () => {
    await assertSucceeds(getDoc(doc(as('guest'), 'boards', 'bGuest')))
    await assertFails(getDoc(doc(as('guest'), 'boards', 'bWs')))
    await assertFails(getDoc(doc(as('guest'), 'boards', 'bPrivate')))
  })
  it('truy vấn danh sách khớp Rules', async () => {
    await assertSucceeds(getDocs(query(collection(as('guest'), 'boards'), where('memberIds', 'array-contains', 'guest'))))
    const wsQuery = (db: Firestore) =>
      getDocs(query(collection(db, 'boards'), where('workspaceId', '==', WS), where('visibility', 'in', ['workspace', 'public']), where('status', '==', 'active')))
    await assertSucceeds(wsQuery(as('member')))
    await assertFails(getDocs(query(collection(as('member'), 'boards'), where('workspaceId', '==', WS))))
    await assertSucceeds(getDocs(query(collection(as('admin'), 'boards'), where('workspaceId', '==', WS))))
    await assertSucceeds(getDocs(query(collection(anon(), 'boards'), where('visibility', '==', 'public'), where('status', '==', 'active'))))
  })
})

describe('boards: quyền ghi', () => {
  const rename = (db: Firestore, id: string, version = 1) => updateDoc(doc(db, 'boards', id), { name: 'Đổi tên', updatedAt: serverTimestamp(), version })

  it('bảng public chỉ đọc với người ngoài', async () => {
    await assertFails(rename(as('outsider'), 'bPublic'))
    await assertFails(rename(anon(), 'bPublic'))
  })
  it('Viewer và Board Member không sửa cài đặt bảng', async () => {
    await assertFails(rename(as('memberV'), 'bPrivate'))
    await assertFails(rename(as('member'), 'bWs'))
  })
  it('Board Admin sửa được, phải tăng version đúng 1', async () => {
    await assertSucceeds(rename(as('admin'), 'bWs'))
    await assertFails(rename(as('owner'), 'bPrivate', 5))
  })
  it('Guest có memberRoles board_admin vẫn bị giới hạn ở Board Member', async () => {
    await assertFails(rename(as('guestX'), 'bGuest'))
  })
  it('memberIds, memberRoles chỉ Cloud Functions đổi', async () => {
    const db = as('owner')
    await assertFails(updateDoc(doc(db, 'boards', 'bWs'), { 'memberRoles.member': 'board_admin', version: 1 }))
    await assertFails(updateDoc(doc(db, 'boards', 'bGuest'), { [`memberRoles.guest`]: deleteField(), version: 1 }))
  })
  it('tạo bảng: thành viên workspace, người tạo là board_admin duy nhất', async () => {
    const db = as('member')
    const fresh = board({ memberIds: ['member'], memberRoles: { member: 'board_admin' }, createdBy: 'member', createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
    const batch = writeBatch(db)
    batch.set(doc(db, 'boards', 'bNew'), fresh)
    batch.set(doc(db, 'boards', 'bNew', 'members', 'member'), { boardId: 'bNew', workspaceId: WS, userId: 'member', role: 'board_admin', isGuest: false, fullName: 'member', email: 'member@team.vn', addedBy: 'member', joinedAt: serverTimestamp() })
    await assertSucceeds(batch.commit())
    await assertFails(setDoc(doc(db, 'boards', 'bNew2'), { ...fresh, memberIds: ['member', 'outsider'], memberRoles: { member: 'board_admin', outsider: 'board_admin' } }))
    await assertFails(setDoc(doc(as('outsider'), 'boards', 'bNew3'), board({ memberIds: ['outsider'], memberRoles: { outsider: 'board_admin' }, createdBy: 'outsider' })))
  })
  it('xóa 2 bước: chỉ xóa bảng đã lưu trữ', async () => {
    await assertFails(deleteDoc(doc(as('owner'), 'boards', 'bWs')))
    await assertSucceeds(deleteDoc(doc(as('owner'), 'boards', 'bArchived')))
    await assertFails(deleteDoc(doc(as('member'), 'boards', 'bArchived')))
  })
})

describe('boards/{id}/members', () => {
  it('người có vai trò trên bảng xem danh sách, người xem public và người ngoài không', async () => {
    await assertSucceeds(getDocs(collection(as('memberV'), 'boards', 'bPrivate', 'members')))
    await assertSucceeds(getDocs(collection(as('guest'), 'boards', 'bGuest', 'members')))
    await assertFails(getDocs(collection(as('member'), 'boards', 'bPrivate', 'members')))
    await assertFails(getDocs(collection(as('outsider'), 'boards', 'bPublic', 'members')))
  })
  it('client không tự thêm, đổi, gỡ thành viên bảng', async () => {
    await assertFails(setDoc(doc(as('owner'), 'boards', 'bWs', 'members', 'guest'), { boardId: 'bWs', userId: 'guest', role: 'viewer' }))
    await assertFails(setDoc(doc(as('outsider'), 'boards', 'bWs', 'members', 'outsider'), { boardId: 'bWs', workspaceId: WS, userId: 'outsider', role: 'board_admin', isGuest: false, addedBy: 'outsider' }))
    await assertFails(updateDoc(doc(as('owner'), 'boards', 'bPrivate', 'members', 'memberV'), { role: 'board_admin' }))
    await assertFails(deleteDoc(doc(as('owner'), 'boards', 'bPrivate', 'members', 'memberV')))
  })
})

describe('permissionUpdates và dữ liệu hệ thống', () => {
  it('chỉ đọc tín hiệu của chính mình, không ai ghi', async () => {
    await assertSucceeds(getDoc(doc(as('member'), 'permissionUpdates', 'p1')))
    await assertFails(getDoc(doc(as('owner'), 'permissionUpdates', 'p1')))
    await assertSucceeds(getDocs(query(collection(as('member'), 'permissionUpdates'), where('targetUserId', '==', 'member'))))
    await assertFails(setDoc(doc(as('owner'), 'permissionUpdates', 'p2'), { targetUserId: 'member' }))
  })
  it('auditLogs và collection lạ bị chặn', async () => {
    await assertFails(getDoc(doc(as('owner'), 'auditLogs', 'a1')))
    await assertFails(setDoc(doc(as('owner'), 'random', 'x'), { a: 1 }))
  })
})

describe('thu hồi quyền tức thì', () => {
  it('gỡ khỏi workspace: lần đọc kế tiếp bị chặn ngay', async () => {
    await assertSucceeds(getDoc(doc(as('member'), 'boards', 'bWs')))
    await env.withSecurityRulesDisabled((ctx) => deleteDoc(doc(ctx.firestore() as unknown as Firestore, 'workspaces', WS, 'members', 'member')))
    await assertFails(getDoc(doc(as('member'), 'boards', 'bWs')))
    await assertFails(getDoc(doc(as('member'), 'workspaces', WS)))
  })
  it('gỡ Guest khỏi bảng: mất quyền đọc ngay', async () => {
    await assertSucceeds(getDoc(doc(as('guest'), 'boards', 'bGuest')))
    await env.withSecurityRulesDisabled((ctx) =>
      updateDoc(doc(ctx.firestore() as unknown as Firestore, 'boards', 'bGuest'), { memberIds: ['owner', 'guestX'], 'memberRoles.guest': deleteField() }),
    )
    await assertFails(getDoc(doc(as('guest'), 'boards', 'bGuest')))
  })
  it('hạ Admin xuống Member: mất quyền Board Admin trên bảng riêng tư ngay', async () => {
    await assertSucceeds(rename2(as('admin')))
    await env.withSecurityRulesDisabled((ctx) => updateDoc(doc(ctx.firestore() as unknown as Firestore, 'workspaces', WS, 'members', 'admin'), { role: 'member' }))
    await assertFails(getDoc(doc(as('admin'), 'boards', 'bPrivate')))
  })
})

function rename2(db: Firestore) {
  return updateDoc(doc(db, 'boards', 'bPrivate'), { name: 'Đổi', updatedAt: serverTimestamp(), version: 1 })
}
