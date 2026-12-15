// Kiểu dữ liệu giao diện dùng với dữ liệu mẫu. Kiểu document Firestore nằm ở types/firestore.ts.
// Tên vai trò bám theo tài liệu BA final (RBAC-01).

/**
 * Vai trò trong một workspace. Owner và Admin có quyền Board Admin trên mọi bảng, kể cả bảng riêng tư.
 * Guest (khách của một bảng) thuộc Phase 2, Phase 1 chỉ dùng Owner, Admin, Member.
 */
export type WsRole = 'Owner' | 'Admin' | 'Member' | 'Guest'

/** Vai trò trong một bảng (Phase 1 làm đủ 3 cấp). */
export type BoardRole = 'board_admin' | 'board_member' | 'viewer'

/** Trạng thái lưu trữ, theo BA dùng status thay cho cờ isArchived. */
export type ActiveStatus = 'active' | 'archived'

export type Priority = 'Cao' | 'Vừa' | 'Thấp'

/** workspace: mọi thành viên workspace xem được. private: chỉ người có vai trò trong board.memberRoles và Owner/Admin. */
export type Visibility = 'workspace' | 'private'

/** Mẫu danh sách khi tạo bảng mới. */
export type Template = 'basic' | 'dev'

export type Workspace = {
  id: string
  name: string
  desc: string
  /** Mã màu nhận diện workspace, dùng ở bộ chuyển và trang tất cả workspace. */
  color: string
  createdBy: string
  /** archived: Owner đã xóa workspace (xóa mềm). Không ghi là đang hoạt động. */
  status?: 'active' | 'archived'
  deletedAt?: string
}

export type Comment = { by: string; text: string; time: string }
export type CheckItem = { text: string; done: boolean }

export type Card = {
  id: string
  title: string
  desc: string
  assignee: string
  due: string
  labels: string[]
  comments: Comment[]
  files: string[]
  checklist: CheckItem[]
  priority: Priority
  archived?: boolean
  watching?: boolean
  /** Admin đã tick xác nhận hoàn thành. */
  done?: boolean
  doneBy?: string
  doneAt?: string
  /** Tăng 1 mỗi lần kéo thả. Ghi với version cũ thì bị từ chối để tránh ghi đè (BA: transaction + version). */
  version?: number
}

export type List = { id: string; title: string; cards: Card[]; collapsed?: boolean }

export type Board = {
  id: string
  workspaceId: string
  name: string
  desc: string
  lists: List[]
  /** Member được chuyển card từ list này sang các list trong mảng. null là tự do, trừ list Done. */
  rules: Record<string, string[]> | null
  /** List mà Member phải bình luận hoàn thành kèm evidence trước khi chuyển card đi. */
  evidenceFrom: string | null
  doneList: string
  /** List chờ Admin duyệt, hiện ở mục Chờ duyệt của trang Tổng quan. */
  approveList: string | null
  color: string
  visibility: Visibility
  /**
   * Người được thêm trực tiếp vào bảng và vai trò của họ. Bảng riêng tư chỉ những người này xem được.
   * Owner/Admin workspace luôn là Board Admin nên không cần nằm ở đây. Tối đa 5 board_admin.
   */
  memberRoles: Record<string, BoardRole>
  status: ActiveStatus
  archivedAt?: string
}

export type Member = {
  name: string
  email: string
  pending?: boolean
  /** Vai trò theo từng workspace. Không có khóa nghĩa là không thuộc workspace đó. */
  roles: Record<string, WsRole>
}

export type Log = {
  id: string
  text: string
  by: string
  time: string
  boardId: string
  cardId?: string
}

export type Data = {
  workspaces: Workspace[]
  boards: Board[]
  members: Member[]
  logs: Log[]
  user: string
}

/** Hàng việc dùng chung cho dashboard, thông báo và tìm kiếm. */
export type CardRow = { board: Board; list: List; card: Card }
