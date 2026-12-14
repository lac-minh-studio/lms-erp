import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'

export function AddList({ boardId }: { boardId: string }) {
  const s = useStore()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')

  if (!open)
    return (
      <button className="add-list" onClick={() => setOpen(true)}>
        <Plus size={15} /> Thêm danh sách
      </button>
    )

  const cancel = () => {
    setOpen(false)
    setTitle('')
  }
  const submit = () => {
    if (!title.trim()) return
    s.createList(boardId, title)
    cancel()
  }

  return (
    <div className="column add-list-form">
      <input
        className="inline-input"
        autoFocus
        value={title}
        placeholder="Tên danh sách"
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit()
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
