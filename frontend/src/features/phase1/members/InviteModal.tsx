import { useState } from 'react'
import { useStore } from '../../../store/StoreProvider'
import { Modal } from '../../../shared/ui'

// Mời vào workspace bằng email. Vai trò trên từng bảng chỉnh ở nút Thành viên của bảng.
export default function InviteModal() {
  const s = useStore()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'Admin' | 'Member'>('Member')

  const submit = () => {
    if (s.addMember(email, role)) s.setModal(null)
  }

  return (
    <Modal title={`Mời vào ${s.ws.name}`} sub="Người đã có tài khoản được thêm ngay, chưa có thì chờ đăng ký bằng email này. Chỉ Owner mời được Admin." onClose={() => s.setModal(null)}>
      <label className="field">
        Email
        <input autoFocus type="email" value={email} placeholder="ten@gmail.com" onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
      </label>
      <label className="field">
        Vai trò trong workspace
        <select value={role} onChange={(e) => setRole(e.target.value as 'Admin' | 'Member')}>
          <option value="Member">Member · tạo bảng, vào các bảng chung</option>
          {s.role === 'Owner' && <option value="Admin">Admin · quản lý thành viên, Board Admin mọi bảng</option>}
        </select>
      </label>
      <div className="modal-actions">
        <button className="btn" onClick={() => s.setModal(null)}>
          Hủy
        </button>
        <button className="btn primary" disabled={!email.trim()} onClick={submit}>
          Gửi lời mời
        </button>
      </div>
    </Modal>
  )
}
