import { useState } from 'react'
import { useStore } from '../../../store/StoreProvider'
import { Modal } from '../../../shared/ui'
import { ColorPicker } from '../boards/BoardFields'
import { go } from '../../../app/router'

export default function NewWorkspaceModal() {
  const s = useStore()
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [color, setColor] = useState('plum')

  const submit = () => {
    if (s.createWorkspace(name, desc, color)) {
      s.setModal(null)
      go('#/')
    }
  }

  return (
    <Modal title="Tạo workspace" sub="Workspace mới bắt đầu trống. Bạn là Owner, tạo bảng và mời thành viên sau." onClose={() => s.setModal(null)}>
      <label className="field">
        Tên workspace
        <input autoFocus value={name} placeholder="Ví dụ: Marketing" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
      </label>
      <label className="field">
        Mô tả (không bắt buộc)
        <input value={desc} onChange={(e) => setDesc(e.target.value)} />
      </label>
      <ColorPicker value={color} onPick={setColor} />
      <div className="modal-actions">
        <button className="btn" onClick={() => s.setModal(null)}>
          Hủy
        </button>
        <button className="btn primary" disabled={!name.trim()} onClick={submit}>
          Tạo workspace
        </button>
      </div>
    </Modal>
  )
}
