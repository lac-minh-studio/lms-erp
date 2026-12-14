import { Activity, Archive, Filter, Lock, MoreHorizontal, Pencil, Rows3, Trash2, Users } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import type { Board } from '../../../types/domain'
import { colorHex } from '../../../shared/lib/colors'
import { Popover } from '../../../shared/ui'
import { emptyFilter, isFiltering, type BoardFilter } from './boardFilter'

type Props = { board: Board; filter: BoardFilter; setFilter: (f: BoardFilter) => void; onArchived: () => void }

export function BoardToolbar({ board, filter, setFilter, onArchived }: Props) {
  const s = useStore()
  const filtering = isFiltering(filter)
  const archivedCount = board.lists.reduce((n, l) => n + l.cards.filter((c) => c.archived).length, 0)

  return (
    <div className="board-toolbar">
      <span className="board-dot lg" style={{ background: colorHex(board.color) }} aria-hidden />
      <h1>{board.name}</h1>
      {board.visibility === 'private' ? (
        <span className="access-chip" title={`Bảng riêng tư: ${Object.keys(board.memberRoles).join(', ')} và Owner/Admin workspace`}>
          <Lock size={12} /> Riêng tư · {Object.keys(board.memberRoles).length} người
        </span>
      ) : (
        <span className="access-chip" title="Mọi thành viên của workspace đều xem được bảng này">
          <Users size={12} /> Cả workspace
        </span>
      )}
      <span className="muted desc">{board.desc}</span>
      <span className="spacer" />

      <Popover
        trigger={({ toggle }) => (
          <button className={`btn ${filtering ? 'on' : ''}`} onClick={toggle}>
            <Filter size={14} /> Lọc{filtering && <i className="dot" />}
          </button>
        )}
      >
        {(close) => (
          <div className="menu wide">
            <label>
              Người phụ trách
              <select value={filter.assignee} onChange={(e) => setFilter({ ...filter, assignee: e.target.value })}>
                <option value="">Tất cả</option>
                {s.members
                  .filter((m) => !m.pending)
                  .map((m) => (
                    <option key={m.name} value={m.name}>
                      {m.name}
                      {m.name === s.user ? ' (tôi)' : ''}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Deadline
              <select value={filter.due} onChange={(e) => setFilter({ ...filter, due: e.target.value as BoardFilter['due'] })}>
                <option value="">Tất cả</option>
                <option value="overdue">Quá hạn</option>
                <option value="week">Trong 7 ngày</option>
              </select>
            </label>
            <label className="check-line">
              <input type="checkbox" checked={filter.hideDone} onChange={(e) => setFilter({ ...filter, hideDone: e.target.checked })} />
              Ẩn việc đã hoàn thành
            </label>
            <div className="menu-actions">
              <button className="btn" disabled={!filtering} onClick={() => setFilter(emptyFilter)}>
                Xóa lọc
              </button>
              <button className="btn primary" onClick={close}>
                Xong
              </button>
            </div>
          </div>
        )}
      </Popover>

      <button className={`btn ${s.ui.activity ? 'on' : ''}`} onClick={s.toggleActivity} aria-pressed={s.ui.activity}>
        <Activity size={14} /> Hoạt động
      </button>

      <Popover
        trigger={({ toggle }) => (
          <button className="icon-btn bordered" onClick={toggle} aria-label="Tùy chọn bảng">
            <MoreHorizontal size={16} />
          </button>
        )}
      >
        {(close) => (
          <div className="menu">
            <button
              onClick={() => {
                s.collapseEmpty(board.id, true)
                close()
              }}
            >
              <Rows3 size={14} /> Thu gọn danh sách trống
            </button>
            <button
              onClick={() => {
                s.collapseEmpty(board.id, false)
                close()
              }}
            >
              <Rows3 size={14} /> Mở rộng tất cả
            </button>
            <button
              onClick={() => {
                onArchived()
                close()
              }}
            >
              <Archive size={14} /> Đã lưu trữ ({archivedCount})
            </button>
            {s.adminOn(board.id) && (
              <>
                <hr />
                <button
                  onClick={() => {
                    s.setModal({ kind: 'boardSettings', boardId: board.id })
                    close()
                  }}
                >
                  <Pencil size={14} /> Cài đặt bảng
                </button>
                <button
                  className="danger-text"
                  onClick={() => {
                    close()
                    if (window.confirm(`Xóa bảng “${board.name}” cùng toàn bộ công việc trong bảng?`)) {
                      s.deleteBoard(board.id)
                      location.hash = '#/boards'
                    }
                  }}
                >
                  <Trash2 size={14} /> Xóa bảng
                </button>
              </>
            )}
          </div>
        )}
      </Popover>
    </div>
  )
}
