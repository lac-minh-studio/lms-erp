import { useState } from 'react'
import { Archive, Check, Eye, EyeOff, X } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import { colorHex } from '../../../shared/lib/colors'
import { CardDiscussion } from './CardDiscussion'
import { CardFields } from './CardFields'

/**
 * Ngăn chi tiết card. Dải đầu tô theo màu bảng và thân dùng nền card-surface
 * để tách hẳn khỏi nền xám của workspace phía sau.
 */
export default function CardDrawer() {
  const s = useStore()
  const o = s.openCard
  if (!o) return null
  const board = s.allBoards.find((b) => b.id === o.boardId)
  const list = board?.lists.find((l) => l.cards.some((c) => c.id === o.cardId))
  const card = list?.cards.find((c) => c.id === o.cardId)
  if (!board || !list || !card) return null
  return <Drawer key={card.id} boardId={board.id} cardId={card.id} />
}

function Drawer({ boardId, cardId }: { boardId: string; cardId: string }) {
  const s = useStore()
  const [editTitle, setEditTitle] = useState(false)
  const board = s.allBoards.find((b) => b.id === boardId)!
  const list = board.lists.find((l) => l.cards.some((c) => c.id === cardId))!
  const card = list.cards.find((c) => c.id === cardId)!

  const isAdmin = s.adminOn(board.id)
  const canEdit = isAdmin || card.assignee === s.user
  const isDone = !!card.done || list.id === board.doneList
  const wsName = s.data.workspaces.find((w) => w.id === board.workspaceId)?.name ?? ''

  return (
    <div className="backdrop right card-backdrop" onMouseDown={(e) => e.target === e.currentTarget && s.closeCard()}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={card.title} style={{ ['--board' as string]: colorHex(board.color) }}>
        <header className="drawer-head">
          <span className="crumb-inline">
            <span>{wsName}</span>
            <span>›</span>
            <a href={`#/board/${board.id}`} onClick={s.closeCard}>
              {board.name}
            </a>
            <span>›</span>
            <span>{list.title}</span>
          </span>
          <span className="spacer" />
          <button
            className={`btn tick-btn ${card.done ? 'on' : ''}`}
            onClick={() => s.toggleDone(board.id, card.id)}
            disabled={!isAdmin}
            title={isAdmin ? (card.done ? 'Bỏ đánh dấu hoàn thành' : 'Đánh dấu hoàn thành') : 'Chỉ Admin được xác nhận hoàn thành'}
            aria-pressed={!!card.done}
          >
            <Check size={14} strokeWidth={3} />
            {card.done ? 'Đã hoàn thành' : 'Hoàn thành'}
          </button>
          <button
            className="icon-btn"
            onClick={() => s.patchCard(board.id, card.id, { watching: !card.watching })}
            title={card.watching ? 'Bỏ theo dõi' : 'Theo dõi công việc'}
            aria-pressed={!!card.watching}
          >
            {card.watching ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
          <button className="icon-btn" onClick={() => s.archiveCard(board.id, card.id)} title="Lưu trữ" disabled={!canEdit}>
            <Archive size={16} />
          </button>
          <button className="icon-btn" onClick={s.closeCard} aria-label="Đóng">
            <X size={18} />
          </button>
        </header>

        <div className={`drawer-body ${isDone ? 'is-done' : ''}`}>
          {editTitle && canEdit ? (
            <input
              className="title-input"
              autoFocus
              value={card.title}
              onChange={(e) => s.patchCard(board.id, card.id, { title: e.target.value })}
              onBlur={() => setEditTitle(false)}
              onKeyDown={(e) => e.key === 'Enter' && setEditTitle(false)}
            />
          ) : (
            <h2 className={canEdit ? 'editable' : ''} onClick={() => canEdit && setEditTitle(true)} title={canEdit ? 'Bấm để sửa tên' : undefined}>
              {card.title}
            </h2>
          )}
          {card.done && (
            <p className="note done-note">
              <Check size={14} strokeWidth={3} /> {card.doneBy ?? 'Admin'} đã xác nhận hoàn thành{card.doneAt ? ` lúc ${card.doneAt}` : ''}.
            </p>
          )}
          {!canEdit && <p className="note">Chỉ Admin hoặc người phụ trách mới chỉnh sửa được công việc này. Bạn vẫn có thể bình luận.</p>}

          <CardFields board={board} card={card} canEdit={canEdit} isAdmin={isAdmin} />
          <CardDiscussion boardId={board.id} card={card} />
        </div>
      </aside>
    </div>
  )
}
