import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import { cardRows } from '../../../store/selectors'
import { Avatar } from '../../../shared/ui'
import type { CardRow } from '../../../types/domain'

/** Tìm công việc trong mọi workspace người dùng vào được. Chọn kết quả thì mở card và chuyển workspace. */
export default function SearchModal({ onClose }: { onClose: () => void }) {
  const s = useStore()
  const [q, setQ] = useState('')
  const wsName = (id: string) => s.data.workspaces.find((w) => w.id === id)?.name ?? ''

  const results = useMemo(() => {
    const k = q.trim().toLowerCase()
    if (!k) return []
    return cardRows(s.allBoards)
      .filter(({ card: c }) => `${c.title} ${c.desc} ${c.assignee} ${c.labels.join(' ')} ${c.comments.map((x) => x.text).join(' ')}`.toLowerCase().includes(k))
      .slice(0, 12)
  }, [q, s.allBoards])

  const pick = (r: CardRow) => {
    onClose()
    s.showCard(r.board.id, r.card.id)
  }

  return (
    <div className="backdrop top" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="search-modal" role="dialog" aria-modal="true" aria-label="Tìm kiếm">
        <div className="search-input">
          <Search size={16} />
          <input
            autoFocus
            value={q}
            placeholder="Tìm theo tên, mô tả, người phụ trách, nhãn, bình luận…"
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && results[0] && pick(results[0])}
          />
          <kbd>Esc</kbd>
        </div>
        <div className="search-results">
          {results.map((r) => (
            <button key={r.card.id} onClick={() => pick(r)}>
              <span>
                <b>{r.card.title}</b>
                <small className="muted">
                  {wsName(r.board.workspaceId)} · {r.board.name} · {r.list.title}
                </small>
              </span>
              <Avatar name={r.card.assignee} size={22} />
            </button>
          ))}
          {q.trim() && !results.length && <p className="empty">Không tìm thấy công việc phù hợp.</p>}
          {!q.trim() && <p className="empty">Gõ để tìm trong tất cả workspace và bảng bạn vào được.</p>}
        </div>
      </div>
    </div>
  )
}
