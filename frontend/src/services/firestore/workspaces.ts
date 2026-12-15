import { collection, collectionGroup, doc, getDoc, getDocs, increment, query, serverTimestamp, updateDoc, where, writeBatch } from 'firebase/firestore'
import { firebase } from '../firebase'
import { COLLECTIONS, type WithId, type WorkspaceDoc, type WorkspaceMemberDoc } from '../../types/firestore'
import { BATCH_LIMIT, chunk, currentUid } from './shared'

export type WorkspaceInput = { name: string; description: string; color: string }

/**
 * Tạo workspace và document members của người tạo trong cùng một batch.
 * Rules kiểm tra bằng getAfter: người tạo phải là owner ngay khi workspace xuất hiện.
 */
export async function createWorkspaceDoc(id: string, input: WorkspaceInput): Promise<void> {
  const { db } = firebase()
  const uid = currentUid()
  const batch = writeBatch(db)
  batch.set(doc(db, COLLECTIONS.workspaces, id), {
    name: input.name,
    description: input.description,
    color: input.color,
    ownerId: uid,
    status: 'active',
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  batch.set(doc(db, COLLECTIONS.workspaces, id, COLLECTIONS.members, uid), {
    workspaceId: id,
    userId: uid,
    role: 'owner',
    joinedAt: serverTimestamp(),
  })
  await batch.commit()
}

/** SCR-WS-03. Owner hoặc Admin sửa tên, mô tả. Rules chỉ cho đổi 3 trường này. */
export async function updateWorkspaceDoc(id: string, patch: { name: string; description: string }): Promise<void> {
  const { db } = firebase()
  await updateDoc(doc(db, COLLECTIONS.workspaces, id), { name: patch.name, description: patch.description, updatedAt: serverTimestamp() })
}

/**
 * SCR-WS-03. Owner xóa workspace theo kiểu xóa mềm:
 * 1. Lưu trữ mọi bảng đang hoạt động của workspace (vô hiệu hóa, không xóa dữ liệu).
 * 2. Đổi workspace sang status archived, ghi deletedAt, deletedBy.
 * Bảng được xử lý trước để nếu lỗi giữa chừng thì workspace vẫn còn và chạy lại được.
 * Dọn hẳn dữ liệu là việc của Cloud Function deleteWorkspace khi backend được deploy.
 * Trả về số bảng đã lưu trữ.
 */
export async function deleteWorkspaceDoc(id: string): Promise<number> {
  const { db } = firebase()
  const uid = currentUid()
  const active = await getDocs(query(collection(db, COLLECTIONS.boards), where('workspaceId', '==', id), where('status', '==', 'active')))

  const groups = chunk(active.docs, BATCH_LIMIT)
  for (const group of groups) {
    const batch = writeBatch(db)
    group.forEach((b) =>
      batch.update(b.ref, { status: 'archived', archivedAt: serverTimestamp(), updatedAt: serverTimestamp(), version: increment(1) }),
    )
    await batch.commit()
  }

  await updateDoc(doc(db, COLLECTIONS.workspaces, id), {
    status: 'archived',
    deletedAt: serverTimestamp(),
    deletedBy: uid,
    updatedAt: serverTimestamp(),
  })
  return active.size
}

export type Membership = { workspace: WithId<WorkspaceDoc>; role: WorkspaceMemberDoc['role'] }

/** Workspace đang hoạt động mà người đăng nhập là thành viên. Dùng index members.userId (collection group). */
export async function listMyWorkspaces(): Promise<Membership[]> {
  const { db } = firebase()
  const uid = currentUid()
  const mine = await getDocs(query(collectionGroup(db, COLLECTIONS.members), where('userId', '==', uid)))
  const rows = await Promise.all(
    mine.docs.map(async (m) => {
      const member = m.data() as WorkspaceMemberDoc
      const ws = await getDoc(doc(db, COLLECTIONS.workspaces, member.workspaceId))
      if (!ws.exists()) return null
      const data = ws.data() as WorkspaceDoc
      return data.status === 'active' ? { workspace: { id: ws.id, ...data }, role: member.role } : null
    }),
  )
  return rows.filter((r): r is Membership => r !== null)
}

/** Thành viên của một workspace, kèm hồ sơ users để có tên và email. */
export async function listWorkspaceMembers(workspaceId: string) {
  const { db } = firebase()
  const snap = await getDocs(collection(db, COLLECTIONS.workspaces, workspaceId, COLLECTIONS.members))
  return Promise.all(
    snap.docs.map(async (m) => {
      const member = m.data() as WorkspaceMemberDoc
      const user = await getDoc(doc(db, COLLECTIONS.users, member.userId))
      const profile = user.exists() ? (user.data() as { email: string; fullName: string }) : { email: '', fullName: member.userId }
      return { ...member, email: profile.email, fullName: profile.fullName }
    }),
  )
}
