import { useState } from 'react'
import { useStore } from '../../../store/StoreProvider'
import { Modal } from '../../../shared/ui'
import { go } from '../../../app/router'

/** Bước xác nhận xóa: phải gõ lại đúng tên workspace thì nút xóa mới bật. */
export default function DeleteWorkspaceModal({ boardCount, onClose }: { boardCount: number; onClose: () => void }) {
  const s = useStore()
  const ws = s.ws
  const [typed, setTyped] = useState('')
  const matches = typed.trim() === ws.name

  const confirm = () => {
    if (!matches) return
    if (s.deleteWorkspace(ws.id, typed)) {
      onClose()
      go('#/workspaces')
    }
  }

  return (
    <Modal title={`Xóa workspace “${ws.name}”?`} sub="Thao tác này không hoàn tác được từ giao diện." onClose={onClose}>
      <ul className="consequences">
        <li>Mọi thành viên mất quyền truy cập workspace.</li>
        <li>{boardCount ? `${boardCount} bảng đang hoạt động sẽ bị lưu trữ cùng workspace.` : 'Workspace chưa có bảng đang hoạt động.'}</li>
        <li>Lời mời và link mời của workspace hết hiệu lực.</li>
      </ul>
      <label className="field" htmlFor="confirm-ws-name">
        Nhập <b className="confirm-name">{ws.name}</b> để xác nhận
        <input
          id="confirm-ws-name"
          autoFocus
          autoComplete="off"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && confirm()}
        />
      </label>
      <div className="modal-actions">
        <button className="btn" onClick={onClose}>
          Hủy
        </button>
        <button className="btn danger-solid" disabled={!matches} onClick={confirm}>
          Xóa workspace
        </button>
      </div>
    </Modal>
  )
}
