import { useState } from 'react'
import { ArchiveRestore, ArrowLeft, Archive, Trash2 } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import { boardProgress } from '../../../store/selectors'
import { colorHex } from '../../../shared/lib/colors'
import { formatDay } from '../../../shared/lib/date'
import type { Board } from '../../../types/domain'
import DeleteBoardModal from './DeleteBoardModal'

// SCR-BD-05: bảng đã lưu trữ của workspace đang mở.
export default function ArchivedBoardsPage() {
  const s = useStore()
  const [deleting, setDeleting] = useState<Board | null>(null)
  // BA: Board Viewer không vào màn này.
  const rows = s.archivedBoards.filter((b) => s.boardRole(b.id) !== 'viewer')

  return (
    <div className="page archived-page">
      <div className="page-head">
        <div>
          <a className="back-link" href="#/boards">
            <ArrowLeft size={14} /> Tất cả bảng
          </a>
          <h1>Bảng đã lưu trữ</h1>
          <p className="muted">Các bảng đã được lưu trữ trong {s.ws.name}. Board Admin có thể khôi phục hoặc xóa vĩnh viễn.</p>
        </div>
      </div>

      {rows.length ? (
        <ul className="panel archived-list">
          {rows.map((b) => {
            const p = boardProgress(b)
            const admin = s.adminOn(b.id)
            return (
              <li className="archived-item" key={b.id}>
                <span className="archived-icon" style={{ background: colorHex(b.color) }} aria-hidden>
                  <Archive size={14} />
                </span>
                <span className="archived-info">
                  <a href={`#/board/${b.id}`}>{b.name}</a>
                  <small className="muted">
                    Lưu trữ {b.archivedAt ? formatDay(b.archivedAt) : ''} · {b.lists.length} danh sách · {p.total} việc
                  </small>
                </span>
                {admin ? (
                  <span className="row-actions">
                    <button className="btn success" onClick={() => s.restoreBoard(b.id)}>
                      <ArchiveRestore size={14} /> Khôi phục
                    </button>
                    <button className="btn danger" onClick={() => setDeleting(b)}>
                      <Trash2 size={14} /> Xóa vĩnh viễn
                    </button>
                  </span>
                ) : (
                  <span className="muted small">Chỉ Board Admin khôi phục được</span>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="empty-state">
          <h2>Không có bảng nào đã lưu trữ</h2>
          <p className="muted">Bảng được lưu trữ sẽ nằm ở đây để khôi phục hoặc xóa vĩnh viễn.</p>
        </div>
      )}

      {deleting && <DeleteBoardModal board={deleting} onClose={() => setDeleting(null)} />}
    </div>
  )
}
