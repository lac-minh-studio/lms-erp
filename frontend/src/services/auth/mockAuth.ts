import { AuthError, type AuthService, type AuthUser } from './AuthService'

// Đăng nhập giả lập: tài khoản và phiên lưu trong localStorage. Chỉ dùng khi chưa có config Firebase.
const ACCOUNTS_KEY = 'trello-phase1-accounts'
const SESSION_KEY = 'trello-phase1-session'

/** Mật khẩu chung của tài khoản mẫu, hiện ở trang đăng nhập khi chạy chế độ mock. */
export const DEMO_PASSWORD = 'Demo@1234'

type Account = AuthUser & { passwordHash: string }

async function hash(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Tài khoản mẫu khớp với thành viên trong dữ liệu mẫu (store/seed.ts). */
const seedAccounts: Omit<Account, 'passwordHash'>[] = [
  { uid: 'u-minhanh', email: 'minhanh@team.vn', fullName: 'Minh Anh' },
  { uid: 'u-quanghuy', email: 'quanghuy@team.vn', fullName: 'Quang Huy' },
  { uid: 'u-thanhthu', email: 'thanhthu@team.vn', fullName: 'Thanh Thu' },
  { uid: 'u-giabao', email: 'giabao@team.vn', fullName: 'Gia Bảo' },
  { uid: 'u-khanhlinh', email: 'khanhlinh@team.vn', fullName: 'Khánh Linh' },
  { uid: 'u-haphuong', email: 'haphuong@khachhang-a.vn', fullName: 'Hà Phương' },
]

async function accounts(): Promise<Account[]> {
  try {
    const saved = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || 'null') as Account[] | null
    if (Array.isArray(saved)) {
      // Bổ sung tài khoản mẫu mới thêm sau (ví dụ khách Hà Phương) cho trình duyệt đã lưu danh sách cũ.
      const missing = seedAccounts.filter((a) => !saved.some((x) => x.email === a.email))
      if (!missing.length) return saved
      const h = await hash(DEMO_PASSWORD)
      const list = [...saved, ...missing.map((a) => ({ ...a, passwordHash: h }))]
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list))
      return list
    }
  } catch {
    // Hỏng thì tạo lại từ tài khoản mẫu.
  }
  const h = await hash(DEMO_PASSWORD)
  const list = seedAccounts.map((a) => ({ ...a, passwordHash: h }))
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list))
  return list
}

const toUser = ({ uid, email, fullName }: Account): AuthUser => ({ uid, email, fullName })

const listeners = new Set<(u: AuthUser | null) => void>()

async function current(): Promise<AuthUser | null> {
  const uid = localStorage.getItem(SESSION_KEY)
  const acc = uid ? (await accounts()).find((a) => a.uid === uid) : undefined
  return acc ? toUser(acc) : null
}

const emit = async () => {
  const u = await current()
  listeners.forEach((cb) => cb(u))
}

export const mockAuth: AuthService = {
  mode: 'mock',

  onChange(cb) {
    listeners.add(cb)
    void current().then(cb)
    return () => listeners.delete(cb)
  },

  async register({ fullName, email, password }) {
    const list = await accounts()
    const e = email.trim().toLowerCase()
    if (list.some((a) => a.email === e)) throw new AuthError('EMAIL_EXISTS', 'Email đã được đăng ký. Vui lòng đăng nhập.')
    const acc: Account = { uid: `u-${Date.now().toString(36)}`, email: e, fullName: fullName.trim(), passwordHash: await hash(password) }
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...list, acc]))
    localStorage.setItem(SESSION_KEY, acc.uid)
    await emit()
    return toUser(acc)
  },

  async login(email, password) {
    const e = email.trim().toLowerCase()
    const acc = (await accounts()).find((a) => a.email === e)
    // Không nói rõ sai email hay sai mật khẩu (BA SCR-AUTH-03, bảo mật).
    if (!acc || acc.passwordHash !== (await hash(password))) throw new AuthError('INVALID_CREDENTIAL', 'Email hoặc mật khẩu không đúng')
    localStorage.setItem(SESSION_KEY, acc.uid)
    await emit()
    return toUser(acc)
  },

  async logout() {
    localStorage.removeItem(SESSION_KEY)
    await emit()
  },
}
