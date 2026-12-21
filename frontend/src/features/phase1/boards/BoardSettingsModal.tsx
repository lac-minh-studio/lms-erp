import { useState } from 'react'
import { useStore } from '../../../store/StoreProvider'
import type { Visibility } from '../../../types/domain'
import { Modal } from '../../../shared/ui'
import { ColorPicker, VisibilityField } from './BoardFields'

// SCR-BD-04: sửa tên, mô tả, màu và chế độ hiển thị. Thành viên quản lý ở BoardMembersModal.
export default function BoardSettingsModal({ boardId }: { boardId: string }) {
  const s = useStore()
  const board = s.data.boards.find((b) => b.id === boardId)
  const [name, setName] = useState(board?.name ?? '')
  const [desc, setDesc] = useState(board?.desc ?? '')
  const [color, setColor] = useState(board?.color ?? 'slate')
  const [visibility, setVisibility] = useState<Visibility>(board?.visibility ?? 'workspace')
  if (!board) return null

  const submit = () => {
    s.updateBoard(board.id, { name, desc, color, visibility })
    s.setModal(null)
  }

  return (
    <Modal title="Cài đặt bảng" sub="Đổi tên, màu nền và chế độ hiển thị của bảng." onClose={() => s.setModal(null)}>
      <label className="field">
        Tên bảng
        <input autoFocus maxLength={100} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
      </label>
      <label className="field">
        Mô tả
        <input value={desc} onChange={(e) => setDesc(e.target.value)} />
      </label>
      <ColorPicker label="Màu nền" value={color} onPick={setColor} />
      <VisibilityField value={visibility} onChange={setVisibility} />

      <p className="muted small">
        Thêm người, đổi vai trò và mời khách làm ở nút <b>Thành viên</b> trên đầu bảng.
      </p>

      <div className="modal-actions">
        <button className="btn" onClick={() => s.setModal(null)}>
          Hủy
        </button>
        <button className="btn primary" disabled={!name.trim()} onClick={submit}>
          Lưu thay đổi
        </button>
      </div>
    </Modal>
  )
}
