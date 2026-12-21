import { collection, onSnapshot, query, Timestamp, where } from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import { firebase } from '../firebase'
import type { BoardRoleDoc } from '../../types/firestore'
import { currentUid } from './shared'

// Gọi Cloud Functions quản lý thành viên (backend/functions/src/members).
const call =
  <I, O = unknown>(name: string) =>
  (data: I): Promise<O> =>
    httpsCallable<I, O>(firebase().functions, name)(data).then((r) => r.data)

type InviteResult = { status: 'added' | 'pending'; email: string }

export const inviteWorkspaceMemberFn = call<{ workspaceId: string; email: string; role: 'admin' | 'member' }, InviteResult>('inviteWorkspaceMember')
export const updateWorkspaceMemberRoleFn = call<{ workspaceId: string; userId: string; role: 'admin' | 'member' }>('updateWorkspaceMemberRole')
export const removeWorkspaceMemberFn = call<{ workspaceId: string; userId: string }>('removeWorkspaceMember')
export const inviteBoardMemberFn = call<{ boardId: string; email: string; role: BoardRoleDoc }, InviteResult>('inviteBoardMember')
export const updateBoardMemberRoleFn = call<{ boardId: string; userId: string; role: BoardRoleDoc }>('updateBoardMemberRole')
export const removeBoardMemberFn = call<{ boardId: string; userId: string }>('removeBoardMember')
export const claimInvitesFn = call<Record<string, never>, { joined: number }>('claimInvites')

export type PermissionEvent = { action: 'MEMBER_ADDED' | 'ROLE_CHANGED' | 'ACCESS_REVOKED'; workspaceId: string; boardId: string | null }

// Nghe PERMISSION_UPDATED của chính mình từ thời điểm đăng nhập để tải lại quyền ngay.
export function watchPermissionUpdates(since: Date, onEvent: (e: PermissionEvent) => void): () => void {
  const { db } = firebase()
  const q = query(collection(db, 'permissionUpdates'), where('targetUserId', '==', currentUid()), where('createdAt', '>', Timestamp.fromDate(since)))
  return onSnapshot(q, (snap) =>
    snap.docChanges().forEach((c) => {
      if (c.type === 'added') onEvent(c.doc.data() as PermissionEvent)
    }),
  )
}
