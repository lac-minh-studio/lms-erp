// Quy tắc kiểm tra dữ liệu theo BA: SCR-AUTH-01 mục 5.1.1.3 và SCR-AUTH-03 mục 5.1.3.3.

export type FieldErrors<K extends string> = Partial<Record<K, string>>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const STRONG = { upper: /[A-Z]/, lower: /[a-z]/, digit: /\d/, special: /[^A-Za-z0-9]/ }

export type RegisterForm = { fullName: string; email: string; password: string; confirm: string }

export function validateRegister(f: RegisterForm): FieldErrors<keyof RegisterForm> {
  const e: FieldErrors<keyof RegisterForm> = {}
  const name = f.fullName.trim()
  if (name.length < 2 || name.length > 100) e.fullName = 'Vui lòng nhập họ tên (2–100 ký tự)'
  if (!EMAIL.test(f.email.trim())) e.email = 'Email không hợp lệ'
  if (f.password.length < 8) e.password = 'Mật khẩu tối thiểu 8 ký tự'
  else if (!Object.values(STRONG).every((re) => re.test(f.password))) e.password = 'Mật khẩu phải có chữ hoa, chữ thường, số và ký tự đặc biệt'
  if (f.confirm !== f.password) e.confirm = 'Mật khẩu nhập lại không khớp'
  return e
}

export type LoginForm = { email: string; password: string }

export function validateLogin(f: LoginForm): FieldErrors<keyof LoginForm> {
  const e: FieldErrors<keyof LoginForm> = {}
  if (!EMAIL.test(f.email.trim())) e.email = 'Vui lòng nhập email hợp lệ'
  if (!f.password) e.password = 'Vui lòng nhập mật khẩu'
  return e
}

/** Mức độ mạnh của mật khẩu để hiện gợi ý ngay khi gõ. */
export const passwordChecks = (p: string) => [
  { ok: p.length >= 8, text: 'Tối thiểu 8 ký tự' },
  { ok: STRONG.upper.test(p) && STRONG.lower.test(p), text: 'Có chữ hoa và chữ thường' },
  { ok: STRONG.digit.test(p), text: 'Có ít nhất 1 số' },
  { ok: STRONG.special.test(p), text: 'Có ít nhất 1 ký tự đặc biệt' },
]
