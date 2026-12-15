import type { Timestamp } from 'firebase/firestore'

// Kiểu document cho 4 collection cốt lõi của Phase 1, theo Report03_final mục 3.3 và 3.4.
// Tên trường camelCase. Mô tả từng trường và đối chiếu checklist của mentor ở docs/schema.md.

export type WsRoleDoc = 'owner' | 'admin' | 'member'
export type BoardRoleDoc = 'board_admin' | 'board_member' | 'viewer'
export type VisibilityDoc = 'private' | 'workspace' | 'public'
export type ActiveStatusDoc = 'active' | 'archived'

/** Document kèm id, vì Firestore để id ở ngoài phần data. */
export type WithId<T> = T & { id: string }

/** users/{uid}. Tạo ngay khi đăng ký, id trùng uid của Firebase Auth. */
export type UserDoc = {
  email: string
  fullName: string
  providerId: 'password' | 'google.com'
  emailVerified: boolean
  avatarUrl?: string | null
  status: 'active' | 'locked'
  createdAt: Timestamp
}

/** workspaces/{workspaceId} */
export type WorkspaceDoc = {
  name: string
  description: string
  /** Mã màu nhận diện, giao diện dùng ở bộ chuyển workspace. */
  color?: string
  ownerId: string
  /** archived: workspace đã bị Owner xóa (xóa mềm), không ai vào được nữa. */
  status: 'active' | 'suspended' | 'archived'
  createdBy: string
  createdAt: Timestamp
  updatedAt: Timestamp
  /** Có khi Owner xóa workspace ở SCR-WS-03. */
  deletedAt?: Timestamp
  deletedBy?: string
}

/** workspaces/{workspaceId}/members/{uid}. id document trùng uid để tra quyền nhanh. */
export type WorkspaceMemberDoc = {
  workspaceId: string
  userId: string
  role: WsRoleDoc
  invitedBy?: string
  joinedAt: Timestamp
}

/** boards/{boardId} */
export type BoardDoc = {
  workspaceId: string
  name: string
  description: string
  color: string
  visibility: VisibilityDoc
  status: ActiveStatusDoc
  /** uid được thêm trực tiếp, dùng cho truy vấn array-contains "bảng của tôi". */
  memberIds: string[]
  /** uid sang vai trò bảng. Rules đọc map này để kiểm tra quyền. */
  memberRoles: Record<string, BoardRoleDoc>
  createdBy: string
  createdAt: Timestamp
  updatedAt: Timestamp
  archivedAt: Timestamp | null
  version: number
}

/** Tên collection, tránh gõ sai chuỗi ở nhiều nơi. */
export const COLLECTIONS = {
  users: 'users',
  workspaces: 'workspaces',
  members: 'members',
  boards: 'boards',
} as const
