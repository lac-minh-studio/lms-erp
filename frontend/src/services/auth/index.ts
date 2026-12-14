import type { AuthService, AuthUser } from './AuthService'
import { mockAuth } from './mockAuth'

export { AuthError, type AuthService, type AuthUser, type RegisterInput } from './AuthService'
export { DEMO_PASSWORD } from './mockAuth'

/**
 * Bản Firebase chỉ tải khi VITE_AUTH_MODE=firebase. Chế độ mock không phải tải Firebase SDK,
 * trang mở nhanh hơn khoảng 300 KB.
 */
function lazyFirebaseAuth(): AuthService {
  const load = () => import('./firebaseAuth').then((m) => m.firebaseAuth)
  return {
    mode: 'firebase',
    onChange(cb: (u: AuthUser | null) => void) {
      let stop: (() => void) | null = null
      let cancelled = false
      void load().then((svc) => {
        if (!cancelled) stop = svc.onChange(cb)
      })
      return () => {
        cancelled = true
        stop?.()
      }
    },
    register: (input) => load().then((svc) => svc.register(input)),
    login: (email, password) => load().then((svc) => svc.login(email, password)),
    logout: () => load().then((svc) => svc.logout()),
  }
}

/** Chọn lớp đăng nhập theo .env.local. Mặc định mock để chạy được khi chưa có config Firebase. */
export const authService: AuthService = import.meta.env.VITE_AUTH_MODE === 'firebase' ? lazyFirebaseAuth() : mockAuth
