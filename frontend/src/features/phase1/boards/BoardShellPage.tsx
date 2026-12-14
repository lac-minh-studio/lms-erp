import { Lock, Pencil, Users } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import { boardRoleLabel } from '../../../store/access'
import { colorHex } from '../../../shared/lib/colors'

/**
 * SCR-BD-03 ở Phase 1: chỉ dựng khung rỗng (tiêu đề, quyền, các cột trống).
 * Cột, card, kéo thả đầy đủ nằm ở features/phase2/board, mở khi VITE_PHASE=2.
 */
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
  return (
    <div className="board-shell">
      <div className="board-main">
        <div className="board-toolbar">
          <span className="board-dot lg" style={{ background: colorHex(board.color) }} aria-hidden />
          <h1>{board.name}</h1>
          <span className="access-chip">
            {board.visibility === 'private' ? <Lock size={12} /> : <Users size={12} />}
            {board.visibility === 'private' ? 'Riêng tư' : 'Cả workspace'}
          </span>
          {role && <span className={`role-chip ${role === 'board_admin' ? 'admin' : ''}`}>{boardRoleLabel[role]}</span>}
          {board.status === 'archived' && <span className="role-chip">Đã lưu trữ</span>}
          <span className="spacer" />
          {s.adminOn(board.id) && board.status === 'active' && (
            <button className="btn" onClick={() => s.setModal({ kind: 'boardSettings', boardId: board.id })}>
              <Pencil size={14} /> Cài đặt bảng
            </button>
          )}
        </div>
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
