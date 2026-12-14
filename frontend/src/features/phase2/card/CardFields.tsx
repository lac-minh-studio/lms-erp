import { useState, type KeyboardEvent } from 'react'
import { FileText, Plus, X } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import type { Board, Card, Priority } from '../../../types/domain'
import { Avatar } from '../../../shared/ui'

type Props = { board: Board; card: Card; canEdit: boolean; isAdmin: boolean }

const onEnter = (fn: () => void) => (e: KeyboardEvent) => {
  if (e.key === 'Enter') {
    e.preventDefault()
    fn()
  }
}

/** Thuộc tính, mô tả, checklist và tệp của card. */
export function CardFields({ board, card, canEdit, isAdmin }: Props) {
  const s = useStore()
  const [checkText, setCheckText] = useState('')
  const [fileText, setFileText] = useState('')
  const [labelText, setLabelText] = useState('')
  const patch = (p: Partial<Card>, log?: string) => s.patchCard(board.id, card.id, p, log)
  const done = card.checklist.filter((x) => x.done).length
  const pct = card.checklist.length ? Math.round((done / card.checklist.length) * 100) : 0
  // Chỉ giao việc cho người đang xem được bảng, không giao cho người đã mời mà chưa nhận.
  const assignable = s.members.filter((m) => !m.pending && s.canSee(board, m.name))

  const addCheck = () => {
    if (!checkText.trim()) return
    patch({ checklist: [...card.checklist, { text: checkText.trim(), done: false }] })
    setCheckText('')
  }
  const addFile = () => {
    if (!fileText.trim()) return
    patch({ files: [...card.files, fileText.trim()] })
    setFileText('')
  }
  const addLabel = () => {
    const t = labelText.trim()
    if (!t || card.labels.includes(t)) return setLabelText('')
    patch({ labels: [...card.labels, t] })
    setLabelText('')
  }

  return (
    <>
      <div className="props">
        <label>
          <span>Người phụ trách</span>
          {isAdmin ? (
            <select value={card.assignee} onChange={(e) => patch({ assignee: e.target.value }, `đã giao “${card.title}” cho ${e.target.value}`)}>
              {assignable.map((m) => (
                <option key={m.name}>{m.name}</option>
              ))}
            </select>
          ) : (
            <span className="static">
              <Avatar name={card.assignee} size={20} /> {card.assignee}
            </span>
          )}
        </label>
        <label>
          <span>Deadline</span>
          <input type="date" value={card.due} disabled={!canEdit} onChange={(e) => patch({ due: e.target.value })} />
        </label>
        <label>
          <span>Ưu tiên</span>
          <select value={card.priority} disabled={!canEdit} onChange={(e) => patch({ priority: e.target.value as Priority })}>
            <option>Cao</option>
            <option>Vừa</option>
            <option>Thấp</option>
          </select>
        </label>
        <div className="prop-labels">
          <span>Nhãn</span>
          <div className="tags">
            {card.labels.map((l) => (
              <span className="tag removable" key={l}>
                {l}
                {canEdit && (
                  <button onClick={() => patch({ labels: card.labels.filter((x) => x !== l) })} aria-label={`Xóa nhãn ${l}`}>
                    <X size={11} />
                  </button>
                )}
              </span>
            ))}
            {canEdit && (
              <input className="tag-input" placeholder="+ Nhãn" value={labelText} onChange={(e) => setLabelText(e.target.value)} onKeyDown={onEnter(addLabel)} onBlur={addLabel} />
            )}
          </div>
        </div>
      </div>

      <section>
        <h3>Mô tả</h3>
        <textarea rows={3} value={card.desc} disabled={!canEdit} placeholder="Thêm mô tả, mục tiêu và tiêu chí hoàn thành…" onChange={(e) => patch({ desc: e.target.value })} />
      </section>

      <section>
        <div className="section-row">
          <h3>Checklist</h3>
          {card.checklist.length > 0 && (
            <span className="muted small">
              {done}/{card.checklist.length}
            </span>
          )}
        </div>
        {card.checklist.length > 0 && (
          <span className="bar" aria-label={`${pct}% checklist`}>
            <i style={{ width: `${pct}%` }} />
          </span>
        )}
        {card.checklist.map((item, i) => (
          <label className="check-row" key={i}>
            <input
              type="checkbox"
              checked={item.done}
              disabled={!canEdit}
              onChange={() => patch({ checklist: card.checklist.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) })}
            />
            <span className={item.done ? 'checked' : ''}>{item.text}</span>
            {canEdit && (
              <button type="button" onClick={() => patch({ checklist: card.checklist.filter((_, j) => j !== i) })} aria-label="Xóa mục">
                <X size={13} />
              </button>
            )}
          </label>
        ))}
        {canEdit && (
          <div className="add-inline">
            <Plus size={14} />
            <input placeholder="Thêm mục, Enter để lưu" value={checkText} onChange={(e) => setCheckText(e.target.value)} onKeyDown={onEnter(addCheck)} />
          </div>
        )}
      </section>

      <section>
        <h3>Tệp đính kèm</h3>
        {card.files.map((f, i) => (
          <div className="file-row" key={i}>
            <FileText size={15} />
            <span>{f}</span>
            {canEdit && (
              <button onClick={() => patch({ files: card.files.filter((_, j) => j !== i) })} aria-label="Xóa tệp">
                <X size={13} />
              </button>
            )}
          </div>
        ))}
        {canEdit && (
          <div className="add-inline">
            <Plus size={14} />
            <input placeholder="Tên tệp hoặc link (PR, ảnh, video)…" value={fileText} onChange={(e) => setFileText(e.target.value)} onKeyDown={onEnter(addFile)} />
          </div>
        )}
        <p className="muted small">Bản demo chỉ lưu tên tệp. Bản Firebase tải tệp lên Cloud Storage, tối đa 25 MB mỗi tệp và 20 tệp mỗi card.</p>
      </section>
    </>
  )
}
