import type { ReactNode } from 'react'
import { LayoutGrid, Lock, ShieldCheck } from 'lucide-react'

const perks = [
  { icon: LayoutGrid, text: 'Nhiều workspace, mỗi team một bảng riêng' },
  { icon: ShieldCheck, text: 'Phân quyền 2 cấp: Workspace (Owner, Admin, Member) và Board (Admin, Member, Viewer)' },
  { icon: Lock, text: 'Bảng riêng tư chỉ người được thêm và Owner/Admin mới thấy' },
]

/** Khung chung của trang đăng nhập và đăng ký: cột giới thiệu bên trái, form bên phải. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth">
      <aside className="auth-brand">
        <span className="brand">
          <span className="brand-mark">
            <LayoutGrid size={16} />
          </span>
          <span>
            <b>Northstar Studio</b>
            <small>Trello Clone nội bộ</small>
          </span>
        </span>
        <div className="auth-pitch">
          <h1>Quản lý công việc của team trong một chỗ</h1>
          <p>Tạo workspace, mời thành viên, chia bảng theo team và phân quyền rõ ràng.</p>
          <ul>
            {perks.map((p) => (
              <li key={p.text}>
                <p.icon size={15} />
                {p.text}
              </li>
            ))}
          </ul>
        </div>
        <small className="auth-foot">Phase 1 · Lý Thanh Thu</small>
      </aside>
      <main className="auth-main">
        <div className="auth-card">{children}</div>
      </main>
    </div>
  )
}
