import { useState } from 'react'
import { useStore } from '../../../store/StoreProvider'
import type { Card } from '../../../types/domain'
import { Avatar } from '../../../shared/ui'

/** Làm nổi bật @tên trong bình luận. */
function renderText(text: string) {
  return text.split(/(@\p{L}+(?:\s\p{L}+)?)/gu).map((part, i) =>
    part.startsWith('@') ? (
      <b key={i} className="mention">
        {part}
      </b>
    ) : (
      <span key={i}>{part}</span>
    ),
  )
}

/** Tab bình luận và nhật ký hoạt động của card. */
export function CardDiscussion({ boardId, card }: { boardId: string; card: Card }) {
  const s = useStore()
  const [tab, setTab] = useState<'comments' | 'activity'>('comments')
  const [comment, setComment] = useState('')
  const logs = s.data.logs.filter((l) => l.cardId === card.id)

  const send = () => {
    if (!comment.trim()) return
    s.addComment(boardId, card.id, comment)
    setComment('')
  }

  return (
    <section>
      <div className="tabs">
        <button className={tab === 'comments' ? 'active' : ''} onClick={() => setTab('comments')}>
          Bình luận ({card.comments.length})
        </button>
        <button className={tab === 'activity' ? 'active' : ''} onClick={() => setTab('activity')}>
          Hoạt động ({logs.length})
        </button>
      </div>

      {tab === 'comments' ? (
        <>
          <div className="comment-box">
            <Avatar name={s.user} size={26} />
            <div>
              <textarea
                rows={2}
                value={comment}
                placeholder="Viết bình luận… dùng @Tên để nhắc thành viên"
                onChange={(e) => setComment(e.target.value)}
                onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === 'Enter' && send()}
              />
              <div className="comment-actions">
                <span className="muted small">Ctrl/⌘ + Enter để gửi</span>
                <button className="btn primary" disabled={!comment.trim()} onClick={send}>
                  Gửi
                </button>
              </div>
            </div>
          </div>
          {[...card.comments].reverse().map((c, i) => (
            <div className="log-row comment" key={i}>
              <Avatar name={c.by} size={26} />
              <p>
                <b>{c.by}</b> <small className="inline">{c.time}</small>
                <span className="comment-text">{renderText(c.text)}</span>
              </p>
            </div>
          ))}
        </>
      ) : (
        <>
          {logs.map((l) => (
            <div className="log-row" key={l.id}>
              <Avatar name={l.by} size={26} />
              <p>
                <b>{l.by}</b> {l.text}
                <small>{l.time}</small>
              </p>
            </div>
          ))}
          {!logs.length && <p className="empty">Chưa có hoạt động nào được ghi cho công việc này.</p>}
        </>
      )}
    </section>
  )
}
