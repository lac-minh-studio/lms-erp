import { useEffect, useRef, useState } from 'react'
import { Plus, X } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'

export function AddCard({ boardId, listId }: { boardId: string; listId: string }) {
  const s = useStore()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (open) ref.current?.focus()
  }, [open])

  const cancel = () => {
    setOpen(false)
    setTitle('')
  }
  const submit = () => {
    if (!title.trim()) return
    s.createCard(boardId, listId, title)
    setTitle('')
    ref.current?.focus()
  }

  if (!open)
    return (
      <button className="add-btn" onClick={() => setOpen(true)}>
        <Plus size={15} /> Thêm công việc
      </button>
    )

  return (
    <div className="composer">
      <textarea
        ref={ref}
        rows={2}
        value={title}
        placeholder="Nhập tên công việc, Enter để thêm"
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            submit()
          }
          if (e.key === 'Escape') {
            e.stopPropagation()
            cancel()
          }
        }}
      />
      <div className="composer-actions">
        <button className="btn primary" onClick={submit} disabled={!title.trim()}>
          Thêm
        </button>
        <button className="icon-btn" onClick={cancel} aria-label="Hủy">
          <X size={16} />
        </button>
      </div>
    </div>
  )
}
