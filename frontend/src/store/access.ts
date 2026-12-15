import type { Board, BoardRole, Data, Member, Workspace, WsRole } from '../types/domain'

// Giới hạn nghiệp vụ theo BA final (RBAC-05, RBAC-08, REQ-06).
export const LIMITS = { workspacesPerUser: 5, adminsPerWorkspace: 5, boardAdminsPerBoard: 5, assigneesPerCard: 10 } as const

export const roleLabel: Record<WsRole, string> = { Owner: 'Owner', Admin: 'Admin', Member: 'Member', Guest: 'Khách' }

export const boardRoleLabel: Record<BoardRole, string> = { board_admin: 'Board Admin', board_member: 'Board Member', viewer: 'Board Viewer' }

/** Owner và Admin có quyền Board Admin trên mọi bảng của workspace. */
export const isWsAdmin = (r: WsRole | null | undefined) => r === 'Owner' || r === 'Admin'

export const findMember = (d: Data, name: string) => d.members.find((m) => m.name === name)

/** Workspace còn hoạt động. Workspace Owner đã xóa (xóa mềm) thì không ai còn vai trò trong đó. */
export const isWsActive = (d: Data, wsId: string) => d.workspaces.find((w) => w.id === wsId)?.status !== 'archived'

export const roleIn = (d: Data, name: string, wsId: string): WsRole | null =>
  isWsActive(d, wsId) ? (findMember(d, name)?.roles[wsId] ?? null) : null

/**
 * Vai trò thực tế của một người trên bảng, theo 2 cấp của Phase 1.
 * Owner/Admin workspace: luôn Board Admin, kể cả bảng riêng tư.
 * Có tên trong memberRoles: lấy đúng vai trò đó.
 * Member workspace với bảng chế độ Workspace: mặc định Board Member.
 * Còn lại: không vào được bảng.
 */
export function boardRoleOf(d: Data, b: Board, name: string): BoardRole | null {
  const r = roleIn(d, name, b.workspaceId)
  if (!r) return null
  if (isWsAdmin(r)) return 'board_admin'
  const explicit = b.memberRoles[name]
  if (explicit) return explicit
  if (r === 'Member' && b.visibility === 'workspace') return 'board_member'
  return null
}

export const canSee = (d: Data, b: Board, name: string) => boardRoleOf(d, b, name) !== null

export const isBoardAdmin = (d: Data, b: Board, name: string) => boardRoleOf(d, b, name) === 'board_admin'

/** Board Member trở lên được sửa nội dung bảng. Viewer chỉ xem. */
export const canEditBoard = (d: Data, b: Board, name: string) => {
  const r = boardRoleOf(d, b, name)
  return r === 'board_admin' || r === 'board_member'
}

/** Số Board Admin được gán riêng trên bảng, không tính Owner/Admin workspace. */
export const boardAdminCount = (b: Board) => Object.values(b.memberRoles).filter((r) => r === 'board_admin').length

export const workspacesOf = (d: Data, name: string): Workspace[] => {
  const m = findMember(d, name)
  return m ? d.workspaces.filter((w) => m.roles[w.id] && w.status !== 'archived') : []
}

export const visibleBoards = (d: Data, name: string) => d.boards.filter((b) => canSee(d, b, name))

export const wsMembers = (d: Data, wsId: string): Member[] => d.members.filter((m) => m.roles[wsId])

export const adminCount = (d: Data, wsId: string) => d.members.filter((m) => isWsAdmin(m.roles[wsId])).length
