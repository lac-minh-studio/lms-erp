import type { ErrCode } from './errors'
import { LIMITS } from './limits'
import type { BoardRole, WsRole } from './types'

// Luật phân quyền RBAC theo BA (RBAC-02, 07, 08, 09, 14, 16). Hàm thuần để test không cần Emulator.
// Trả null nếu được phép, ngược lại trả mã lỗi và câu báo.

export type Denied = { code: ErrCode; message: string }
const deny = (code: ErrCode, message: string): Denied => ({ code, message })

export const isWsAdmin = (r: WsRole | null) => r === 'owner' || r === 'admin'

export function canInviteWorkspace(actor: WsRole | null, role: 'admin' | 'member', adminCount: number): Denied | null {
  if (!isWsAdmin(actor)) return deny('ERR_FORBIDDEN', 'Chỉ Owner hoặc Admin được mời thành viên')
  if (role === 'admin' && actor !== 'owner') return deny('ERR_FORBIDDEN', 'Chỉ Owner được mời người làm Admin')
  if (role === 'admin' && adminCount >= LIMITS.adminsPerWorkspace) return deny('ERR_ADMIN_LIMIT', 'Workspace đã đạt giới hạn 5 Admin.')
  return null
}

// Đổi vai trò Member và Admin là quyền của Owner. Admin chỉ mời và gỡ Member (SCR-WS-04).
export function canChangeWorkspaceRole(
  actor: WsRole | null,
  target: WsRole | null,
  next: 'admin' | 'member',
  adminCount: number,
  self: boolean,
): Denied | null {
  if (!target) return deny('ERR_NOT_FOUND', 'Người này không ở trong workspace')
  if (target === 'owner') return deny('ERR_FORBIDDEN', 'Không thể thay đổi vai trò Owner')
  if (self) return deny('ERR_FORBIDDEN', 'Không tự đổi vai trò của mình')
  if (actor !== 'owner') return deny('ERR_FORBIDDEN', 'Bạn không có quyền thay đổi vai trò này')
  if (next === 'admin' && target !== 'admin' && adminCount >= LIMITS.adminsPerWorkspace)
    return deny('ERR_ADMIN_LIMIT', 'Workspace đã đạt giới hạn 5 Admin.')
  return null
}

export function canRemoveWorkspaceMember(actor: WsRole | null, target: WsRole | null, self: boolean): Denied | null {
  if (!target) return deny('ERR_NOT_FOUND', 'Người này không ở trong workspace')
  if (target === 'owner') return deny('ERR_FORBIDDEN', 'Không thể xóa Owner. Chuyển quyền Owner trước.')
  if (self) return null
  if (actor === 'owner') return null
  if (actor === 'admin' && target === 'member') return null
  if (actor === 'admin') return deny('ERR_FORBIDDEN', 'Admin không thể xóa Admin khác. Liên hệ Owner.')
  return deny('ERR_FORBIDDEN', 'Bạn không có quyền xóa thành viên này')
}

// Vai trò thực tế trên bảng. Guest (không thuộc workspace) tối đa board_member.
export function effectiveBoardRole(
  wsRole: WsRole | null,
  explicit: BoardRole | null,
  visibility: 'private' | 'workspace' | 'public',
): BoardRole | null {
  if (isWsAdmin(wsRole)) return 'board_admin'
  if (explicit) return explicit === 'board_admin' && !wsRole ? 'board_member' : explicit
  if (wsRole === 'member' && visibility !== 'private') return 'board_member'
  return null
}

export const countBoardAdmins = (roles: Record<string, BoardRole>) => Object.values(roles).filter((r) => r === 'board_admin').length

export function canInviteBoard(
  actor: BoardRole | null,
  targetWsRole: WsRole | null,
  alreadyExplicit: boolean,
  role: BoardRole,
  boardAdmins: number,
): Denied | null {
  if (actor !== 'board_admin') return deny('ERR_FORBIDDEN', 'Chỉ Board Admin được thêm thành viên')
  if (isWsAdmin(targetWsRole)) return deny('ERR_ALREADY_MEMBER', 'Owner/Admin workspace đã là Board Admin của mọi bảng')
  if (alreadyExplicit) return deny('ERR_ALREADY_MEMBER', 'Người này đã ở trong bảng')
  if (!targetWsRole && role === 'board_admin') return deny('ERR_FORBIDDEN', 'Single-Board Guest chỉ là Board Member hoặc Board Viewer')
  if (role === 'board_admin' && boardAdmins >= LIMITS.boardAdminsPerBoard) return deny('ERR_BOARD_ADMIN_LIMIT', 'Bảng đã đạt giới hạn 5 Board Admin')
  return null
}

export function canChangeBoardRole(
  actor: BoardRole | null,
  targetWsRole: WsRole | null,
  current: BoardRole | null,
  next: BoardRole,
  boardAdmins: number,
): Denied | null {
  if (actor !== 'board_admin') return deny('ERR_FORBIDDEN', 'Chỉ Board Admin được đổi vai trò trên bảng')
  if (isWsAdmin(targetWsRole)) return deny('ERR_FORBIDDEN', 'Không đổi được vai trò của Owner/Admin workspace trên bảng')
  if (!current) return deny('ERR_NOT_FOUND', 'Người này chưa ở trong bảng')
  if (!targetWsRole && next === 'board_admin') return deny('ERR_FORBIDDEN', 'Single-Board Guest chỉ là Board Member hoặc Board Viewer')
  if (next === 'board_admin' && current !== 'board_admin' && boardAdmins >= LIMITS.boardAdminsPerBoard)
    return deny('ERR_BOARD_ADMIN_LIMIT', 'Bảng đã đạt giới hạn 5 Board Admin')
  return null
}

export function canRemoveBoardMember(actor: BoardRole | null, targetWsRole: WsRole | null, current: BoardRole | null, self: boolean): Denied | null {
  if (isWsAdmin(targetWsRole)) return deny('ERR_FORBIDDEN', 'Không thể gỡ Owner/Admin workspace khỏi bảng')
  if (!current) return deny('ERR_NOT_FOUND', 'Người này chưa ở trong bảng')
  if (self) return null
  if (actor !== 'board_admin') return deny('ERR_FORBIDDEN', 'Chỉ Board Admin được gỡ thành viên')
  return null
}
