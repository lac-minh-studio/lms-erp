import type { ReactNode } from 'react'
import { X } from 'lucide-react'

type Props = { title: string; sub?: string; onClose: () => void; children: ReactNode }

export function Modal({ title, sub, onClose, children }: Props) {
  return (
    <div className="backdrop center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <div>
            <h3>{title}</h3>
            {sub && <p>{sub}</p>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Đóng">
            <X size={17} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
