import type { Dispatch, SetStateAction } from 'react'
import type { Board, BoardRole, Card, Data, Member, Template, Visibility, Workspace, WsRole } from '../types/domain'
import type { UI } from './storage'
import type { RemoteApi } from '../services/remote'

export type OpenCard = { boardId: string; cardId: string } | null
export type ModalState = 'newBoard' | 'invite' | 'newWorkspace' | 'deleteWorkspace' | { kind: 'boardSettings'; boardId: string } | { kind: 'boardMembers'; boardId: string } | null
export type NewBoardInput = { name: string; desc: string; template: Template; color: string; visibility: Visibility }
export type BoardPatch = Partial<Pick<Board, 'name' | 'desc' | 'color' | 'visibility' | 'memberRoles'>>

/** Phần dùng chung mà các nhóm action cần. */
export type ActionCtx = {
  data: Data
  setData: Dispatch<SetStateAction<Data>>
  setUi: Dispatch<SetStateAction<UI>>
  setOpenCard: (o: OpenCard) => void
  notify: (msg: string, tone?: 'ok' | 'error') => void
  /** Báo lỗi hoặc thao tác bị chặn, hiện toast màu đỏ. */
  warn: (msg: string) => void
  user: string
  activeWs: Workspace
  /** Người đăng nhập có quyền Board Admin trên bảng này không (Owner/Admin workspace). */
  adminOn: (boardId: string) => boolean
  // Ghi lên Firestore khi bật chế độ firestore. Lỗi thì gọi undo và hiện toast đỏ.
  // reload: tải lại dữ liệu sau khi Cloud Function ghi xong.
  sync: (task: (api: RemoteApi) => Promise<unknown>, undo: () => void, opts?: { reload?: boolean }) => void
}

export type CardActions = {
  patchCard: (boardId: string, cardId: string, patch: Partial<Card>, logText?: string) => void
  createCard: (boardId: string, listId: string, title: string) => void
  moveCard: (boardId: string, activeId: string, overId: string) => void
  archiveCard: (boardId: string, cardId: string) => void
  restoreCard: (boardId: string, cardId: string) => void
  addComment: (boardId: string, cardId: string, text: string) => void
  toggleDone: (boardId: string, cardId: string) => void
}

export type ListActions = {
  createList: (boardId: string, title: string) => void
  renameList: (boardId: string, listId: string, title: string) => void
  deleteList: (boardId: string, listId: string) => void
  toggleCollapse: (boardId: string, listId: string) => void
  collapseEmpty: (boardId: string, collapse: boolean) => void
}

export type BoardActions = {
  createBoard: (input: NewBoardInput) => string | null
  updateBoard: (boardId: string, patch: BoardPatch) => void
  addBoardMember: (boardId: string, email: string, role: BoardRole) => boolean
  setBoardRole: (boardId: string, name: string, role: BoardRole) => void
  removeBoardMember: (boardId: string, name: string) => void
  archiveBoard: (boardId: string) => void
  restoreBoard: (boardId: string) => void
  deleteBoard: (boardId: string) => void
}

export type WorkspaceActions = {
  setWs: (id: string) => void
  createWorkspace: (name: string, desc: string, color: string) => string | null
  /** SCR-WS-03. Owner hoặc Admin sửa tên, mô tả. Trả true khi lưu được. */
  updateWorkspace: (id: string, patch: { name: string; desc: string }) => boolean
  /** SCR-WS-03. Chỉ Owner. confirmName phải trùng tên workspace. Trả true khi xóa được. */
  deleteWorkspace: (id: string, confirmName: string) => boolean
}

export type MemberActions = {
  addMember: (email: string, role: WsRole) => boolean
  setMemberRole: (name: string, role: WsRole) => void
  removeMember: (name: string) => void
}

export type SessionActions = {
  /** Xóa dữ liệu mẫu, tải lại trang. */
  reset: () => void
}

export type Store = CardActions &
  ListActions &
  BoardActions &
  WorkspaceActions &
  MemberActions &
  SessionActions & {
    data: Data
    /** Tên hiển thị của người đăng nhập, khớp Member.name trong dữ liệu mẫu. */
    user: string
    ui: UI
    /** false khi người dùng mới đăng ký, chưa tạo hoặc được mời vào workspace nào (SCR-WS-01). */
    hasWorkspace: boolean
    /** Đang tải dữ liệu từ Firestore sau khi đăng nhập (chỉ ở chế độ firestore). */
    syncing: boolean
    /** Workspace đang mở. */
    ws: Workspace
    /** Workspace người đăng nhập thuộc về, kể cả với tư cách khách. */
    workspaces: Workspace[]
    /** Vai trò trong workspace đang mở. */
    role: WsRole
    /** Owner hoặc Admin của workspace đang mở. */
    isAdmin: boolean
    roleIn: (wsId: string) => WsRole | null
    /** Bảng đang hoạt động, xem được, trong workspace đang mở. */
    boards: Board[]
    /** Bảng đã lưu trữ trong workspace đang mở mà người này xem được. */
    archivedBoards: Board[]
    /** Vai trò của người đăng nhập trên bảng. */
    boardRole: (boardId: string) => BoardRole | null
    /** Bảng đang hoạt động xem được ở mọi workspace, dùng cho thông báo, tìm kiếm và trang tất cả workspace. */
    allBoards: Board[]
    // Bảng tôi là Single-Board Guest, ở workspace mình không thuộc.
    sharedBoards: Board[]
    /** Thành viên workspace đang mở. */
    members: Member[]
    canSee: (board: Board, name?: string) => boolean
    adminOn: (boardId: string) => boolean
    openCard: OpenCard
    /** Mở card ở bất kỳ workspace nào, tự chuyển sang workspace chứa card. */
    showCard: (boardId: string, cardId: string) => void
    closeCard: () => void
    modal: ModalState
    setModal: (m: ModalState) => void
    notify: (msg: string, tone?: 'ok' | 'error') => void
    toggleNav: () => void
    toggleActivity: () => void
    markSeen: (ids: string[]) => void
    inviteLink: string
  }
