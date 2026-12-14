import { useState } from 'react'
import { Archive, ArchiveRestore, ChevronDown, ChevronRight, Lock, MoreHorizontal, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import { boardRoleLabel } from '../../../store/access'
import { boardProgress } from '../../../store/selectors'
import { colorHex } from '../../../shared/lib/colors'
import { Popover } from '../../../shared/ui'
import type { Board } from '../../../types/domain'

/** SCR-BD-01: danh sách bảng của workspace đang mở, kèm mục bảng đã lưu trữ. */
export default function BoardsPage() {
  const s = useStore()
  const canCreate = s.role !== 'Guest'
  const [showArchived, setShowArchived] = useState(false)

  const access = (b: Board) => {
    const direct = Object.keys(b.memberRoles).length
    return b.visibility === 'private' ? `${direct} người được thêm` : 'Cả workspace'
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Bảng trong {s.ws.name}</h1>
          <p className="muted">Mỗi team một bảng riêng. Bảng lưu trữ chỉ còn xem và không hiện ở thanh bên.</p>
        </div>
        {canCreate && (
          <button className="btn primary" onClick={() => s.setModal('newBoard')}>
            <Plus size={15} /> Tạo bảng
          </button>
        )}
      </div>

      <div className="board-grid">
        {s.boards.map((b) => {
          const p = boardProgress(b)
          const myRole = s.boardRole(b.id)
          return (
            <div className="board-tile" key={b.id} style={{ ['--tile' as string]: colorHex(b.color) }}>
              <a className="tile-link" href={`#/board/${b.id}`}>
                <span className="tile-head">
                  <span className="board-dot lg" style={{ background: colorHex(b.color) }} aria-hidden />
                  <h2>{b.name}</h2>
                  {b.visibility === 'private' && <Lock size={13} className="muted" aria-label="Bảng riêng tư" />}
                </span>
                <p className="muted tile-desc">{b.desc || 'Chưa có mô tả'}</p>
                <span className="bar" aria-label={`${p.pct}% hoàn thành`}>
                  <i style={{ width: `${p.pct}%` }} />
                </span>
                <span className="muted small tile-foot">
                  {b.lists.length} danh sách · {p.total} việc
                  <span className="meta-item">
                    <Users size={12} /> {access(b)}
                  </span>
                </span>
                {myRole && <span className={`role-chip tile-role ${myRole === 'board_admin' ? 'admin' : ''}`}>{boardRoleLabel[myRole]}</span>}
              </a>
              {s.adminOn(b.id) && (
                <span className="tile-menu">
                  <Popover
                    trigger={({ toggle }) => (
                      <button className="icon-btn sm" onClick={toggle} aria-label={`Tùy chọn bảng ${b.name}`}>
                        <MoreHorizontal size={15} />
                      </button>
                    )}
                  >
                    {(close) => (
                      <div className="menu">
                        <button
                          onClick={() => {
                            s.setModal({ kind: 'boardSettings', boardId: b.id })
                            close()
                          }}
                        >
                          <Pencil size={14} /> Cài đặt bảng
                        </button>
                        <button
                          onClick={() => {
                            close()
                            s.archiveBoard(b.id)
                          }}
                        >
                          <Archive size={14} /> Lưu trữ bảng
                        </button>
                      </div>
                    )}
                  </Popover>
                </span>
              )}
            </div>
          )
        })}
      </div>

      {!s.boards.length && (
        <div className="empty-state">
          <h2>{s.ws.name} chưa có bảng nào</h2>
          <p className="muted">{canCreate ? 'Tạo bảng đầu tiên để bắt đầu giao việc cho team.' : 'Hãy nhờ Owner hoặc Admin thêm bạn vào bảng.'}</p>
          {canCreate && (
            <button className="btn primary" onClick={() => s.setModal('newBoard')}>
              <Plus size={15} /> Tạo bảng đầu tiên
            </button>
          )}
        </div>
      )}

      {s.archivedBoards.length > 0 && (
        <section className="panel archived-panel">
          <button className="section-toggle" onClick={() => setShowArchived((v) => !v)} aria-expanded={showArchived}>
            {showArchived ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
            Đã lưu trữ ({s.archivedBoards.length})
          </button>
          {showArchived &&
            s.archivedBoards.map((b) => (
              <div className="archived-row" key={b.id}>
                <span>
                  <span className="board-dot" style={{ background: colorHex(b.color) }} /> <b>{b.name}</b>
                  <small className="muted"> · lưu trữ {b.archivedAt ?? ''}</small>
                </span>
                {s.adminOn(b.id) && (
                  <span className="row-actions">
                    <button className="btn" onClick={() => s.restoreBoard(b.id)}>
                      <ArchiveRestore size={14} /> Khôi phục
                    </button>
                    <button
                      className="btn danger"
                      onClick={() => {
                        if (window.confirm(`Xóa vĩnh viễn bảng “${b.name}”? Không khôi phục được.`)) s.deleteBoard(b.id)
                      }}
                    >
                      <Trash2 size={14} /> Xóa vĩnh viễn
                    </button>
                  </span>
                )}
              </div>
            ))}
        </section>
      )}
    </div>
  )
}
