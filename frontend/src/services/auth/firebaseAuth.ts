import { FirebaseError } from 'firebase/app'
import { createUserWithEmailAndPassword, onAuthStateChanged, signInWithEmailAndPassword, signOut, updateProfile, type User } from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { firebase } from '../firebase'
import { COLLECTIONS, type UserDoc } from '../../types/firestore'
import { AuthError, type AuthService, type AuthUser } from './AuthService'

// Đăng nhập bằng Firebase Auth. Phiên được SDK giữ trong trình duyệt (mặc định local persistence),
// nên tải lại trang vẫn còn đăng nhập.

/** Đổi mã lỗi Firebase sang câu thông báo của BA (SCR-AUTH-01, SCR-AUTH-03). */
function toAuthError(err: unknown): AuthError {
  const code = err instanceof FirebaseError ? err.code : ''
  if (code === 'auth/email-already-in-use') return new AuthError('EMAIL_EXISTS', 'Email đã được đăng ký. Vui lòng đăng nhập.')
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found')
    return new AuthError('INVALID_CREDENTIAL', 'Email hoặc mật khẩu không đúng')
  if (code === 'auth/user-disabled') return new AuthError('USER_DISABLED', 'Tài khoản của bạn đã bị khóa. Liên hệ quản trị viên.')
  if (code === 'auth/weak-password') return new AuthError('WEAK_PASSWORD', 'Mật khẩu chưa đủ mạnh')
  if (code === 'auth/network-request-failed') return new AuthError('NETWORK', 'Không kết nối được máy chủ, hãy kiểm tra mạng')
  return new AuthError('UNKNOWN', 'Có lỗi xảy ra, hãy thử lại')
}

/** Lấy tên hiển thị: ưu tiên hồ sơ users/{uid}, thiếu thì dùng displayName của Auth. */
async function toAuthUser(u: User): Promise<AuthUser> {
  let fullName = u.displayName ?? ''
  try {
    const snap = await getDoc(doc(firebase().db, COLLECTIONS.users, u.uid))
    if (snap.exists()) fullName = (snap.data() as UserDoc).fullName || fullName
  } catch {
    // Chưa đọc được hồ sơ (mạng, Rules) thì vẫn cho đăng nhập bằng thông tin của Auth.
  }
  return { uid: u.uid, email: u.email ?? '', fullName: fullName || (u.email ?? '').split('@')[0] }
}

// Trong lúc đăng ký, Auth báo đã đăng nhập trước khi kịp lưu họ tên. Tạm hoãn báo để app nhận đúng họ tên.
let registering = false
const listeners = new Set<(u: AuthUser | null) => void>()
const emit = (u: AuthUser | null) => listeners.forEach((cb) => cb(u))

export const firebaseAuth: AuthService = {
  mode: 'firebase',

  onChange(cb) {
    listeners.add(cb)
    const stop = onAuthStateChanged(firebase().auth, (u) => {
      if (registering) return
      if (!u) return cb(null)
      void toAuthUser(u).then(cb)
    })
    return () => {
      listeners.delete(cb)
      stop()
    }
  },

  async register({ fullName, email, password }) {
    const { auth, db } = firebase()
    registering = true
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
      await updateProfile(cred.user, { displayName: fullName.trim() })
      // Tự tạo hồ sơ users/{uid}. Rules chỉ cho chính chủ tạo, với status active và emailVerified false.
      const profile: Omit<UserDoc, 'createdAt'> & { createdAt: ReturnType<typeof serverTimestamp> } = {
        email: email.trim().toLowerCase(),
        fullName: fullName.trim(),
        providerId: 'password',
        emailVerified: false,
        avatarUrl: null,
        status: 'active',
        createdAt: serverTimestamp(),
      }
      await setDoc(doc(db, COLLECTIONS.users, cred.user.uid), profile)
      const user = { uid: cred.user.uid, email: profile.email, fullName: profile.fullName }
      registering = false
      emit(user)
      return user
    } catch (err) {
      registering = false
      // Tạo được tài khoản nhưng lỗi khi lưu hồ sơ: vẫn báo trạng thái đăng nhập hiện tại cho app.
      const u = auth.currentUser
      emit(u ? await toAuthUser(u) : null)
      throw toAuthError(err)
    }
  },

  async login(email, password) {
    try {
      const cred = await signInWithEmailAndPassword(firebase().auth, email.trim(), password)
      return toAuthUser(cred.user)
    } catch (err) {
      throw toAuthError(err)
    }
  },

  async logout() {
    await signOut(firebase().auth)
  },
}
