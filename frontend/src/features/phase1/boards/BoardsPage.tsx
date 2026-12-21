import { Archive, Globe, Lock, MoreHorizontal, Pencil, Plus, Users } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import { boardRoleLabel } from '../../../store/access'
import { boardProgress } from '../../../store/selectors'
import { colorHex } from '../../../shared/lib/colors'
import { Popover } from '../../../shared/ui'
import type { Board } from '../../../types/domain'

// SCR-BD-01: bảng đang hoạt động của workspace. Bảng đã lưu trữ ở SCR-BD-05.
export default function BoardsPage() {
  const s = useStore()
  const canCreate = s.role !== 'Guest'

  const access = (b: Board) => {
    const direct = Object.keys(b.memberRoles).length
    return b.visibility === 'private' ? `${direct} người được thêm` : b.visibility === 'public' ? 'Public · chỉ đọc với người ngoài' : 'Cả workspace'
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Bảng trong {s.ws.name}</h1>
          <p className="muted">Mỗi team một bảng riêng. Bảng đã lưu trữ chuyển sang trang riêng.</p>
        </div>
        <span className="head-actions">
          <a className="btn" href="#/boards/archived">
            <Archive size={14} /> Đã lưu trữ ({s.archivedBoards.length})
          </a>
          {canCreate && (
            <button className="btn primary" onClick={() => s.setModal('newBoard')}>
              <Plus size={15} /> Tạo bảng
            </button>
          )}
        </span>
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
                  {b.visibility === 'public' && <Globe size={13} className="muted" aria-label="Bảng public" />}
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

    </div>
  )
}
