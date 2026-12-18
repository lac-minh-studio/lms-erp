import { useRef, useState } from 'react'
import { useStore } from '../../../store/StoreProvider'
import { BOARD_NAME_MAX } from '../../../store/actions/boardActions'
import type { Board } from '../../../types/domain'

// Đổi tên nhanh trên header: Board Admin bấm vào tên để sửa, Enter hoặc bấm ra ngoài để lưu, Esc để hủy.
export default function BoardTitle({ board }: { board: Board }) {
  const s = useStore()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(board.name)
  const cancelled = useRef(false)
  const canEdit = s.adminOn(board.id) && board.status === 'active'

  if (!canEdit) return <h1>{board.name}</h1>

  if (!editing) {
    return (
      <h1>
        <button
          className="title-btn"
          title="Bấm để đổi tên bảng"
          onClick={() => {
            setValue(board.name)
            cancelled.current = false
            setEditing(true)
          }}
        >
          {board.name}
        </button>
      </h1>
    )
  }

  const commit = () => {
    if (cancelled.current) return
    const n = value.trim()
    // Tên rỗng thì báo lỗi và giữ tên cũ.
    if (!n) s.notify('Vui lòng nhập tên Board', 'error')
    else if (n !== board.name) s.updateBoard(board.id, { name: n })
    setEditing(false)
  }

  return (
    <input
      className="title-input"
      aria-label="Tên bảng"
      autoFocus
      maxLength={BOARD_NAME_MAX}
      value={value}
      size={Math.max(value.length, 8)}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') {
          cancelled.current = true
          setEditing(false)
        }
      }}
    />
  )
}
