import { firebase } from '../firebase'

/** uid của người đang đăng nhập Firebase. Chưa đăng nhập thì ném lỗi cùng mã với Firebase. */
export function currentUid(): string {
  const user = firebase().auth.currentUser
  if (!user) throw Object.assign(new Error('Chưa đăng nhập'), { code: 'unauthenticated' })
  return user.uid
}

/** Firestore cho tối đa 500 thao tác mỗi batch, chia nhỏ để còn chỗ cho document workspace. */
export const BATCH_LIMIT = 450

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}
