import { Archive, ArchiveRestore, Globe, Lock, Pencil, UserPlus, Users } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import { accessLabel } from '../../../store/access'
import { colorHex } from '../../../shared/lib/colors'
import { formatDay } from '../../../shared/lib/date'
import { go } from '../../../app/router'
import BoardTitle from './BoardTitle'

// SCR-BD-03 Phase 1: khung rỗng của bảng. Kanban đầy đủ ở features/phase2/board.
export default function BoardShellPage({ id }: { id: string }) {
  const s = useStore()
  const board = s.data.boards.find((b) => b.id === id)

  if (!board || !s.canSee(board)) {
    return (
      <div className="page">
        <h1>Không mở được bảng</h1>
        <p className="muted">
          Bảng không tồn tại, hoặc là bảng riêng tư bạn chưa được thêm vào. <a href="#/boards">Quay lại danh sách bảng</a>
        </p>
      </div>
    )
  }

  const role = s.boardRole(board.id)
  const admin = s.adminOn(board.id)
  const archived = board.status === 'archived'
  return (
    <div className="board-shell">
      <div className="board-main">
        <div className="board-toolbar">
          <span className="board-dot lg" style={{ background: colorHex(board.color) }} aria-hidden />
          <BoardTitle key={board.name} board={board} />
          <span className="access-chip">
            {board.visibility === 'private' ? <Lock size={12} /> : board.visibility === 'public' ? <Globe size={12} /> : <Users size={12} />}
            {board.visibility === 'private' ? 'Riêng tư' : board.visibility === 'public' ? 'Public' : 'Cả workspace'}
          </span>
          <span className={`role-chip ${role === 'board_admin' ? 'admin' : ''}`}>{accessLabel(s.data, board, s.user)}</span>
          {archived && <span className="role-chip">Đã lưu trữ</span>}
          <span className="spacer" />
          {role && (
            <button className="btn" onClick={() => s.setModal({ kind: 'boardMembers', boardId: board.id })}>
              <UserPlus size={14} /> Thành viên
            </button>
          )}
          {admin && !archived && (
            <>
              <button className="btn" onClick={() => s.setModal({ kind: 'boardSettings', boardId: board.id })}>
                <Pencil size={14} /> Cài đặt bảng
              </button>
              <button
                className="btn"
                onClick={() => {
                  s.archiveBoard(board.id)
                  go('#/boards')
                }}
              >
                <Archive size={14} /> Lưu trữ bảng
              </button>
            </>
          )}
        </div>
        {archived && (
          <div className="archived-banner" role="status">
            <span>
              Bảng đã lưu trữ ngày {board.archivedAt ? formatDay(board.archivedAt) : ''}, chỉ còn xem. <a href="#/boards/archived">Xem các bảng đã lưu trữ</a>
            </span>
            {admin && (
              <button className="btn success" onClick={() => s.restoreBoard(board.id)}>
                <ArchiveRestore size={14} /> Khôi phục
              </button>
            )}
          </div>
        )}
        <p className="phase-note">Giao diện Kanban (cột, card, kéo thả) thuộc Phase 2. Phase 1 chỉ hiển thị khung của bảng.</p>
        <div className="board-scroll">
          <div className="columns">
            {board.lists.map((l) => (
              <section className="column shell-column" key={l.id} aria-label={l.title}>
                <div className="column-head">
                  <h2 title={l.title}>{l.title}</h2>
                </div>
                <div className="card-stack shell-stack" />
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
