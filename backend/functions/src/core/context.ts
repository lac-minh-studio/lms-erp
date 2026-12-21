import type { CallableRequest } from 'firebase-functions/v2/https'
import { fail } from './errors'
import { col } from './paths'
import type { UserDoc } from './types'

export type Caller = { uid: string; email: string; user: UserDoc }

// Mọi callable gọi hàm này trước: phải đăng nhập, có hồ sơ users và chưa bị khóa.
export async function requireUser(req: CallableRequest): Promise<Caller> {
  if (!req.auth) fail('ERR_UNAUTHENTICATED', 'Bạn cần đăng nhập')
  const snap = await col.user(req.auth.uid).get()
  if (!snap.exists) fail('ERR_UNAUTHENTICATED', 'Chưa có hồ sơ người dùng, hãy đăng nhập lại')
  const user = snap.data() as UserDoc
  if (user.status === 'locked') fail('ERR_ACCOUNT_LOCKED', 'Tài khoản đã bị khóa')
  return { uid: req.auth.uid, email: (req.auth.token.email ?? user.email).toLowerCase(), user }
}
