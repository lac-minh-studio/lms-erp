import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Check, CheckCheck, Flag, GripVertical, MessageCircle, Paperclip } from 'lucide-react'
import type { Card } from '../../../types/domain'
import { Avatar, DueChip } from '../../../shared/ui'
import { dragState } from './boardFilter'

type Props = { card: Card; done: boolean; canTick: boolean; onTick: () => void; onOpen: () => void }

export function TaskCard({ card, done, canTick, onTick, onOpen }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: card.id })
  const checked = card.checklist.filter((x) => x.done).length

  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.45 : 1 }}
      className={`task-card ${done ? 'is-done' : ''}`}
      {...attributes}
      {...listeners}
      onClick={() => !dragState.active && onOpen()}
      onKeyDown={(e) => e.key === 'Enter' && onOpen()}
    >
      {card.labels.length > 0 && (
        <div className="tags">
          {card.labels.map((l) => (
            <span className="tag" key={l}>
              {l}
            </span>
          ))}
        </div>
      )}
      <div className="card-title">
        <button
          type="button"
          className={`tick ${card.done ? 'on' : ''}`}
          disabled={!canTick}
          title={canTick ? (card.done ? 'Bỏ đánh dấu hoàn thành' : 'Đánh dấu hoàn thành') : 'Chỉ Admin xác nhận hoàn thành'}
          aria-label={card.done ? 'Bỏ đánh dấu hoàn thành' : 'Đánh dấu hoàn thành'}
          aria-pressed={!!card.done}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            onTick()
          }}
        >
          <Check size={11} strokeWidth={3} />
        </button>
        <h3>{card.title}</h3>
      </div>
      <div className="meta">
        <DueChip due={card.due} />
        {card.priority === 'Cao' && (
          <span className="meta-item" title="Ưu tiên cao">
            <Flag size={12} />
          </span>
        )}
        {card.checklist.length > 0 && (
          <span className="meta-item" title="Checklist">
            <CheckCheck size={13} />
            {checked}/{card.checklist.length}
          </span>
        )}
        {card.comments.length > 0 && (
          <span className="meta-item" title="Bình luận">
            <MessageCircle size={13} />
            {card.comments.length}
          </span>
        )}
        {card.files.length > 0 && (
          <span className="meta-item" title="Tệp đính kèm">
            <Paperclip size={13} />
            {card.files.length}
          </span>
        )}
        <span className="spacer" />
        <Avatar name={card.assignee} size={22} />
      </div>
      <GripVertical className="grip" size={14} aria-hidden />
    </article>
  )
}
