import { LogOut, RotateCcw } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import { roleLabel } from '../../../store/access'
import { Avatar, Popover } from '../../../shared/ui'
import { useAuth } from '../auth/AuthProvider'

/** Menu tài khoản: thông tin người đăng nhập, đăng xuất. */
export default function AccountMenu() {
  const s = useStore()
  const auth = useAuth()

  return (
    <Popover
      trigger={({ toggle }) => (
        <button className="me-btn" onClick={toggle} aria-label="Tài khoản">
          <Avatar name={s.user} size={28} />
        </button>
      )}
    >
      {(close) => (
        <div className="menu account">
          <div className="menu-title">
            <span>
              <b>{s.user}</b>
              <small className="muted">{auth.user?.email}</small>
              {s.hasWorkspace && (
                <small className="muted">
                  {roleLabel[s.role]} tại {s.ws.name}
                </small>
              )}
            </span>
          </div>
          <hr />
          <button
            onClick={() => {
              close()
              void auth.logout()
            }}
          >
            <LogOut size={14} /> Đăng xuất
          </button>
          {auth.mode === 'mock' && (
            <button
              onClick={() => {
                close()
                if (window.confirm('Đặt lại toàn bộ dữ liệu mẫu? Workspace và bảng tạo trên trình duyệt này sẽ mất.')) s.reset()
              }}
            >
              <RotateCcw size={14} /> Đặt lại dữ liệu mẫu
            </button>
          )}
        </div>
      )}
    </Popover>
  )
}
