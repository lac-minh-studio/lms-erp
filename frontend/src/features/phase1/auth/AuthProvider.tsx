import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { authService, type AuthUser, type RegisterInput } from '../../../services/auth'

type AuthState = {
  /** null: chưa đăng nhập. */
  user: AuthUser | null
  /** false trong lúc SDK đang khôi phục phiên sau khi tải lại trang. Chưa sẵn sàng thì chưa chặn route. */
  ready: boolean
  mode: 'mock' | 'firebase'
  register: (input: RegisterInput) => Promise<AuthUser>
  login: (email: string, password: string) => Promise<AuthUser>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function useAuth() {
  const a = useContext(AuthContext)
  if (!a) throw new Error('useAuth phải nằm trong AuthProvider')
  return a
}

/** Giữ trạng thái đăng nhập cho cả app. Lớp đăng nhập thật nằm ở services/auth. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(
    () =>
      authService.onChange((u) => {
        setUser(u)
        setReady(true)
      }),
    [],
  )

  const value: AuthState = {
    user,
    ready,
    mode: authService.mode,
    register: (input) => authService.register(input),
    login: (email, password) => authService.login(email, password),
    logout: () => authService.logout(),
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
