import { useState } from 'react'
import { ArrowRight, Users } from 'lucide-react'
import { AuthError, DEMO_PASSWORD } from '../../../services/auth'
import { Avatar } from '../../../shared/ui'
import { useAuth } from './AuthProvider'
import { AuthLayout } from './AuthLayout'
import { PasswordInput } from './PasswordInput'
import { validateLogin, type FieldErrors, type LoginForm } from './validation'

const demoAccounts = [
  { name: 'Minh Anh', email: 'minhanh@team.vn', note: 'Owner · Sản phẩm' },
  { name: 'Quang Huy', email: 'quanghuy@team.vn', note: 'Owner · Dự án khách hàng' },
  { name: 'Thanh Thu', email: 'thanhthu@team.vn', note: 'Member' },
  { name: 'Khánh Linh', email: 'khanhlinh@team.vn', note: 'Member, Viewer bảng Designer' },
]

/** SCR-AUTH-03: Đăng nhập bằng email và mật khẩu. */
export default function LoginPage() {
  const auth = useAuth()
  const [form, setForm] = useState<LoginForm>({ email: '', password: '' })
  const [errors, setErrors] = useState<FieldErrors<keyof LoginForm>>({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (k: keyof LoginForm) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined }))
    setFormError('')
  }

  const submit = async (f: LoginForm = form) => {
    const e = validateLogin(f)
    setErrors(e)
    if (Object.keys(e).length) return
    setBusy(true)
    try {
      await auth.login(f.email, f.password)
      // Shell tự chuyển trang khi trạng thái đăng nhập đổi.
    } catch (err) {
      setFormError(err instanceof AuthError ? err.message : 'Có lỗi xảy ra, hãy thử lại')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout>
      <div className="auth-tabs" role="tablist">
        <a role="tab" aria-selected className="active" href="#/auth/login">
          Đăng nhập
        </a>
        <a role="tab" aria-selected={false} href="#/auth/register">
          Đăng ký
        </a>
      </div>
      <h2>Chào mừng trở lại</h2>
      <p className="muted">Đăng nhập để vào các workspace của bạn.</p>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <label className="field" htmlFor="login-email">
          Email
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={form.email}
            placeholder="Nhập email"
            aria-invalid={!!errors.email}
            onChange={(e) => set('email')(e.target.value)}
          />
          {errors.email && <span className="field-error">{errors.email}</span>}
        </label>
        <label className="field" htmlFor="login-password">
          Mật khẩu
          <PasswordInput id="login-password" value={form.password} onChange={set('password')} autoComplete="current-password" placeholder="Nhập mật khẩu" invalid={!!errors.password} />
          {errors.password && <span className="field-error">{errors.password}</span>}
        </label>
        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}
        <button className="btn primary block" type="submit" disabled={busy}>
          {busy ? 'Đang đăng nhập…' : 'Đăng nhập'} {!busy && <ArrowRight size={15} />}
        </button>
      </form>
      <p className="auth-switch">
        Chưa có tài khoản? <a href="#/auth/register">Đăng ký</a>
      </p>

      {auth.mode === 'mock' && (
        <div className="auth-pick">
          <span className="auth-pick-head">
            <Users size={14} /> Tài khoản mẫu (chế độ mock)
          </span>
          {demoAccounts.map((a) => (
            <button
              key={a.email}
              type="button"
              className="pick-row"
              onClick={() => {
                const f = { email: a.email, password: DEMO_PASSWORD }
                setForm(f)
                void submit(f)
              }}
            >
              <Avatar name={a.name} size={30} />
              <span className="pick-main">
                <b>{a.name}</b>
                <small className="muted">
                  {a.email} · {a.note}
                </small>
              </span>
            </button>
          ))}
          <small className="muted">
            Mật khẩu chung: <code>{DEMO_PASSWORD}</code>. Khi có config Firebase, đặt VITE_AUTH_MODE=firebase để dùng Firebase Auth thật.
          </small>
        </div>
      )}
    </AuthLayout>
  )
}
