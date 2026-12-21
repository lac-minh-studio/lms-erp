import { collection, deleteDoc, doc, getDocs, increment, query, serverTimestamp, updateDoc, where, writeBatch, type QueryConstraint } from 'firebase/firestore'
import { firebase } from '../firebase'
import { COLLECTIONS, type ActiveStatusDoc, type BoardDoc, type BoardRoleDoc, type VisibilityDoc, type WithId } from '../../types/firestore'
import { currentUid } from './shared'

export type BoardInput = { workspaceId: string; name: string; description: string; color: string; visibility: VisibilityDoc }

// SCR-BD-02: người tạo là board_admin và nằm trong memberIds.
export async function createBoardDoc(id: string, input: BoardInput): Promise<void> {
  const { db, auth } = firebase()
  const uid = currentUid()
  const batch = writeBatch(db)
  batch.set(doc(db, COLLECTIONS.boards, id), {
    workspaceId: input.workspaceId,
    name: input.name,
    description: input.description,
    color: input.color,
    visibility: input.visibility,
    status: 'active',
    archivedAt: null,
    memberIds: [uid],
    memberRoles: { [uid]: 'board_admin' },
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    version: 0,
  })
  // Rules chỉ cho người tạo tự ghi vai trò board_admin của mình trong cùng batch.
  batch.set(doc(db, COLLECTIONS.boards, id, COLLECTIONS.members, uid), {
    boardId: id,
    workspaceId: input.workspaceId,
    userId: uid,
    role: 'board_admin',
    isGuest: false,
    fullName: auth.currentUser?.displayName ?? '',
    email: auth.currentUser?.email ?? '',
    addedBy: uid,
    joinedAt: serverTimestamp(),
  })
  await batch.commit()
}

// Bảng tôi được thêm trực tiếp, gồm cả bảng ở workspace khác khi là Single-Board Guest.
export async function listMyBoards(): Promise<WithId<BoardDoc>[]> {
  const { db } = firebase()
  const snap = await getDocs(query(collection(db, COLLECTIONS.boards), where('memberIds', 'array-contains', currentUid())))
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as BoardDoc) }))
}

export type BoardMemberDoc = { userId: string; role: BoardRoleDoc; isGuest: boolean; fullName: string; email: string }

export async function listBoardMembers(boardId: string): Promise<BoardMemberDoc[]> {
  const { db } = firebase()
  const snap = await getDocs(collection(db, COLLECTIONS.boards, boardId, COLLECTIONS.members))
  return snap.docs.map((d) => d.data() as BoardMemberDoc)
}

export type BoardPatchDoc = Partial<Pick<BoardDoc, 'name' | 'description' | 'color' | 'visibility'>>

/** Board Admin sửa thông tin bảng. Mỗi lần sửa tăng version 1 theo Rules. */
export async function updateBoardDoc(id: string, patch: BoardPatchDoc): Promise<void> {
  const { db } = firebase()
  await updateDoc(doc(db, COLLECTIONS.boards, id), { ...patch, updatedAt: serverTimestamp(), version: increment(1) })
}

/** Lưu trữ hoặc khôi phục bảng. */
export async function setBoardStatusDoc(id: string, status: ActiveStatusDoc): Promise<void> {
  const { db } = firebase()
  await updateDoc(doc(db, COLLECTIONS.boards, id), {
    status,
    archivedAt: status === 'archived' ? serverTimestamp() : null,
    updatedAt: serverTimestamp(),
    version: increment(1),
  })
}

/** Xóa vĩnh viễn, Rules chỉ cho xóa bảng đã lưu trữ (xóa 2 bước). */
export async function deleteBoardDoc(id: string): Promise<void> {
  const { db } = firebase()
  await deleteDoc(doc(db, COLLECTIONS.boards, id))
}

// SCR-BD-01: truy vấn tách theo vai trò để khớp Rules.
export async function listBoards(workspaceId: string, wsAdmin: boolean, status: ActiveStatusDoc = 'active'): Promise<WithId<BoardDoc>[]> {
  const { db } = firebase()
  const uid = currentUid()
  const base: QueryConstraint[] = [where('workspaceId', '==', workspaceId), where('status', '==', status)]
  const queries = wsAdmin
    ? [query(collection(db, COLLECTIONS.boards), ...base)]
    : [
        query(collection(db, COLLECTIONS.boards), ...base, where('visibility', 'in', ['workspace', 'public'])),
        query(collection(db, COLLECTIONS.boards), ...base, where('memberIds', 'array-contains', uid)),
      ]
  const snaps = await Promise.all(queries.map((q) => getDocs(q)))
  const byId = new Map<string, WithId<BoardDoc>>()
  snaps.forEach((s) => s.docs.forEach((d) => byId.set(d.id, { id: d.id, ...(d.data() as BoardDoc) })))
  return [...byId.values()]
}

/** Bảng đang hoạt động, đúng điều kiện lọc của thẻ SCR-BD-01 (status == active thay cho isArchived == false). */
export const listActiveBoards = (workspaceId: string, wsAdmin: boolean) => listBoards(workspaceId, wsAdmin, 'active')
