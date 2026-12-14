import { useState } from 'react'
import { ArrowRight, Check, Circle } from 'lucide-react'
import { AuthError } from '../../../services/auth'
import { useAuth } from './AuthProvider'
import { AuthLayout } from './AuthLayout'
import { PasswordInput } from './PasswordInput'
import { passwordChecks, validateRegister, type FieldErrors, type RegisterForm } from './validation'

/** SCR-AUTH-01: Đăng ký tài khoản bằng email. Đăng ký xong được đăng nhập luôn và tạo hồ sơ users/{uid}. */
export default function RegisterPage() {
  const auth = useAuth()
  const [form, setForm] = useState<RegisterForm>({ fullName: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState<FieldErrors<keyof RegisterForm>>({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (k: keyof RegisterForm) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined }))
    setFormError('')
  }

  const submit = async () => {
    const e = validateRegister(form)
    setErrors(e)
    if (Object.keys(e).length) return
    setBusy(true)
    try {
      await auth.register({ fullName: form.fullName, email: form.email, password: form.password })
    } catch (err) {
      if (err instanceof AuthError && err.code === 'EMAIL_EXISTS') setErrors({ email: err.message })
      else setFormError(err instanceof AuthError ? err.message : 'Có lỗi xảy ra, hãy thử lại')
    } finally {
      setBusy(false)
    }
  }

  const field = (k: 'fullName' | 'email', label: string, type: string, placeholder: string, autoComplete: string) => (
    <label className="field" htmlFor={`reg-${k}`}>
      {label}
      <input
        id={`reg-${k}`}
        type={type}
        value={form[k]}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={!!errors[k]}
        onChange={(e) => set(k)(e.target.value)}
      />
      {errors[k] && <span className="field-error">{errors[k]}</span>}
    </label>
  )

  return (
    <AuthLayout>
      <div className="auth-tabs" role="tablist">
        <a role="tab" aria-selected={false} href="#/auth/login">
          Đăng nhập
        </a>
        <a role="tab" aria-selected className="active" href="#/auth/register">
          Đăng ký
        </a>
      </div>
      <h2>Tạo tài khoản mới</h2>
      <p className="muted">Đăng ký bằng email để tham gia workspace của team.</p>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        {field('fullName', 'Họ và tên', 'text', 'Nhập họ và tên', 'name')}
        {field('email', 'Email', 'email', 'Nhập email', 'email')}
        <label className="field" htmlFor="reg-password">
          Mật khẩu
          <PasswordInput id="reg-password" value={form.password} onChange={set('password')} autoComplete="new-password" placeholder="Tối thiểu 8 ký tự" invalid={!!errors.password} />
          {errors.password && <span className="field-error">{errors.password}</span>}
          {form.password && (
            <ul className="pw-checks" aria-label="Yêu cầu mật khẩu">
              {passwordChecks(form.password).map((c) => (
                <li key={c.text} className={c.ok ? 'ok' : ''}>
                  {c.ok ? <Check size={12} /> : <Circle size={10} />} {c.text}
                </li>
              ))}
            </ul>
          )}
        </label>
        <label className="field" htmlFor="reg-confirm">
          Nhập lại mật khẩu
          <PasswordInput id="reg-confirm" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" placeholder="Nhập lại mật khẩu" invalid={!!errors.confirm} />
          {errors.confirm && <span className="field-error">{errors.confirm}</span>}
        </label>
        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}
        <button className="btn primary block" type="submit" disabled={busy}>
          {busy ? 'Đang tạo tài khoản…' : 'Đăng ký'} {!busy && <ArrowRight size={15} />}
        </button>
      </form>
      <p className="auth-switch">
        Đã có tài khoản? <a href="#/auth/login">Đăng nhập</a>
      </p>
    </AuthLayout>
  )
}
