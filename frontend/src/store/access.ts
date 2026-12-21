import type { Board, BoardRole, Data, Member, Workspace, WsRole } from '../types/domain'

// Giới hạn nghiệp vụ theo BA final (RBAC-05, RBAC-08, REQ-06).
export const LIMITS = { workspacesPerUser: 5, adminsPerWorkspace: 5, boardAdminsPerBoard: 5, assigneesPerCard: 10 } as const

export const roleLabel: Record<WsRole, string> = { Owner: 'Owner', Admin: 'Admin', Member: 'Member', Guest: 'Khách' }

export const boardRoleLabel: Record<BoardRole, string> = { board_admin: 'Board Admin', board_member: 'Board Member', viewer: 'Board Viewer' }

// Owner và Admin là Board Admin trên mọi bảng của workspace.
export const isWsAdmin = (r: WsRole | null | undefined) => r === 'Owner' || r === 'Admin'

export const findMember = (d: Data, name: string) => d.members.find((m) => m.name === name)

// Workspace đã bị Owner xóa (xóa mềm) thì không ai còn vai trò trong đó.
export const isWsActive = (d: Data, wsId: string) => d.workspaces.find((w) => w.id === wsId)?.status !== 'archived'

export const roleIn = (d: Data, name: string, wsId: string): WsRole | null =>
  isWsActive(d, wsId) ? (findMember(d, name)?.roles[wsId] ?? null) : null

// Vai trò trên bảng: Owner/Admin workspace là Board Admin, rồi memberRoles, rồi Member với bảng không riêng tư.
// Single-Board Guest (không thuộc workspace) tối đa Board Member.
export function boardRoleOf(d: Data, b: Board, name: string): BoardRole | null {
  if (!isWsActive(d, b.workspaceId)) return null
  const r = roleIn(d, name, b.workspaceId)
  if (isWsAdmin(r)) return 'board_admin'
  const explicit = b.memberRoles[name]
  if (explicit) return explicit === 'board_admin' && !r ? 'board_member' : explicit
  if (r === 'Member' && b.visibility !== 'private') return 'board_member'
  return null
}

export const isPublicBoard = (b: Board) => b.visibility === 'public' && b.status === 'active'

// Mở được bảng: có vai trò, hoặc bảng public (chỉ đọc).
export const canSee = (d: Data, b: Board, name: string) => boardRoleOf(d, b, name) !== null || (isPublicBoard(b) && isWsActive(d, b.workspaceId))

// Người ngoài workspace được mời thẳng vào bảng.
export const isGuestOn = (d: Data, b: Board, name: string) => !!b.memberRoles[name] && !roleIn(d, name, b.workspaceId)

export const guestBoards = (d: Data, name: string) => d.boards.filter((b) => b.status === 'active' && isWsActive(d, b.workspaceId) && isGuestOn(d, b, name))

// Nhãn quyền hiện trên header bảng.
export function accessLabel(d: Data, b: Board, name: string): string | null {
  const r = boardRoleOf(d, b, name)
  if (r) return isGuestOn(d, b, name) ? `${boardRoleLabel[r]} · Khách` : boardRoleLabel[r]
  return isPublicBoard(b) ? 'Người xem Public · chỉ đọc' : null
}

export const isBoardAdmin = (d: Data, b: Board, name: string) => boardRoleOf(d, b, name) === 'board_admin'

// Board Member trở lên sửa nội dung bảng, Viewer chỉ xem.
export const canEditBoard = (d: Data, b: Board, name: string) => {
  const r = boardRoleOf(d, b, name)
  return r === 'board_admin' || r === 'board_member'
}

// Số Board Admin gán riêng, không tính Owner/Admin workspace.
export const boardAdminCount = (b: Board) => Object.values(b.memberRoles).filter((r) => r === 'board_admin').length

export const workspacesOf = (d: Data, name: string): Workspace[] => {
  const m = findMember(d, name)
  return m ? d.workspaces.filter((w) => m.roles[w.id] && w.status !== 'archived') : []
}

// Danh sách bảng của tôi: chỉ bảng có vai trò, không liệt kê bảng public của nơi khác.
export const visibleBoards = (d: Data, name: string) => d.boards.filter((b) => boardRoleOf(d, b, name) !== null)

export const wsMembers = (d: Data, wsId: string): Member[] => d.members.filter((m) => m.roles[wsId])

export const adminCount = (d: Data, wsId: string) => d.members.filter((m) => isWsAdmin(m.roles[wsId])).length
