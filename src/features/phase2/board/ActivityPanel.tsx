import { X } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import { Avatar } from '../../../shared/ui'

export function ActivityPanel({ boardId }: { boardId: string }) {
  const s = useStore()
  const logs = s.data.logs.filter((l) => l.boardId === boardId).slice(0, 40)

  return (
    <aside className="activity" aria-label="Hoạt động">
      <div className="activity-head">
        <b>Hoạt động</b>
        <button className="icon-btn" onClick={s.toggleActivity} aria-label="Ẩn hoạt động">
          <X size={16} />
        </button>
      </div>
      <div className="activity-list">
        {logs.map((l) => (
          <div className="log-row" key={l.id}>
            <Avatar name={l.by} size={24} />
            <p>
              <b>{l.by}</b> {l.text}
              <small>{l.time}</small>
            </p>
          </div>
        ))}
        {!logs.length && <p className="empty">Chưa có hoạt động trong bảng này.</p>}
      </div>
    </aside>
  )
}
