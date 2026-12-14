import { AlarmClock, Bell } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import { Avatar, Popover } from '../../../shared/ui'
import { useNotifications } from './useNotifications'

/** Chuông thông báo. Bảng thông báo dùng nền riêng (lớp notif-panel) để tách khỏi nền workspace. */
export default function NotificationBell() {
  const s = useStore()
  const { items, unread } = useNotifications()

  return (
    <Popover
      trigger={({ toggle }) => (
        <button className="icon-btn bell" onClick={toggle} aria-label={`Thông báo, ${unread} chưa đọc`}>
          <Bell size={17} />
          {unread > 0 && <i className="badge">{unread}</i>}
        </button>
      )}
    >
      {(close) => (
        <div className="notif-panel" role="dialog" aria-label="Thông báo">
          <div className="notif-head">
            <b>Thông báo</b>
            <span className="notif-count">{unread ? `${unread} chưa đọc` : 'Đã đọc hết'}</span>
            {unread > 0 && (
              <button className="notif-read-all" onClick={() => s.markSeen(items.map((i) => i.id))}>
                Đánh dấu đã đọc
              </button>
            )}
          </div>
          <div className="notif-body">
            {items.map((i) => (
              <button
                key={i.id}
                className={`notif-row ${s.ui.seen.includes(i.id) ? '' : 'unread'} kind-${i.kind}`}
                onClick={() => {
                  s.markSeen([i.id])
                  close()
                  if (i.cardId) s.showCard(i.boardId, i.cardId)
                  else location.hash = `#/board/${i.boardId}`
                }}
              >
                {i.who ? (
                  <Avatar name={i.who} size={26} />
                ) : (
                  <span className="notif-icon" aria-hidden>
                    <AlarmClock size={14} />
                  </span>
                )}
                <span className="notif-text">
                  {i.who && <b>{i.who} </b>}
                  {i.text}
                  <small>
                    {i.time ? `${i.time} · ` : ''}
                    {i.where}
                  </small>
                </span>
              </button>
            ))}
            {!items.length && <p className="empty">Chưa có thông báo mới.</p>}
          </div>
        </div>
      )}
    </Popover>
  )
}
