import type { Timestamp } from 'firebase-admin/firestore'

export type WsRole = 'owner' | 'admin' | 'member'
export type BoardRole = 'board_admin' | 'board_member' | 'viewer'
export type PermissionAction = 'MEMBER_ADDED' | 'ROLE_CHANGED' | 'ACCESS_REVOKED'

export type UserDoc = { email: string; fullName: string; status: 'active' | 'locked' }

export type WorkspaceDoc = { name: string; ownerId: string; status: 'active' | 'suspended' | 'archived' }

export type BoardDoc = {
  workspaceId: string
  name: string
  visibility: 'private' | 'workspace' | 'public'
  status: 'active' | 'archived'
  memberIds: string[]
  memberRoles: Record<string, BoardRole>
  version: number
}

export type InviteDoc = {
  email: string
  scope: 'workspace' | 'board'
  workspaceId: string
  boardId: string | null
  role: WsRole | BoardRole
  status: 'pending' | 'accepted'
  invitedBy: string
  createdAt: Timestamp
}
