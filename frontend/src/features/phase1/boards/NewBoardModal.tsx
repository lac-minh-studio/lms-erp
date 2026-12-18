import { useState } from 'react'
import { useStore } from '../../../store/StoreProvider'
import type { Template, Visibility } from '../../../types/domain'
import { Modal } from '../../../shared/ui'
import { go } from '../../../app/router'
import { ColorPicker, VisibilityField } from './BoardFields'

export default function NewBoardModal() {
  const s = useStore()
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [tpl, setTpl] = useState<Template>('basic')
  const [color, setColor] = useState('slate')
  const [visibility, setVisibility] = useState<Visibility>('workspace')

  const submit = () => {
    const id = s.createBoard({ name, desc, template: tpl, color, visibility })
    if (id) {
      s.setModal(null)
      go(`#/board/${id}`)
    }
  }

  return (
    <Modal title={`Tạo bảng trong ${s.ws.name}`} sub="Bạn là Board Admin của bảng mới. Có thể thêm hoặc đổi tên danh sách sau." onClose={() => s.setModal(null)}>
      <label className="field">
        Tên bảng
        <input autoFocus maxLength={100} value={name} placeholder="Ví dụ: QA Team" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
      </label>
      <label className="field">
        Mô tả (không bắt buộc)
        <input value={desc} onChange={(e) => setDesc(e.target.value)} />
      </label>
      <label className="field">
        Mẫu danh sách
        <select value={tpl} onChange={(e) => setTpl(e.target.value as Template)}>
          <option value="basic">Cơ bản: Cần làm, Đang làm, Chờ duyệt, Hoàn thành</option>
          <option value="dev">Developer: 12 danh sách theo quy trình của team</option>
        </select>
      </label>
      <ColorPicker label="Màu nền" value={color} onPick={setColor} />
      <VisibilityField value={visibility} onChange={setVisibility} />
      <div className="modal-actions">
        <button className="btn" onClick={() => s.setModal(null)}>
          Hủy
        </button>
        <button className="btn primary" disabled={!name.trim()} onClick={submit}>
          Tạo bảng
        </button>
      </div>
    </Modal>
  )
}
