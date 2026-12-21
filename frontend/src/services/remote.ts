import type * as Api from './firestore'

/** Bộ hàm đọc ghi Firestore. Chỉ tải khi bật chế độ firestore nên bản mock không kéo theo Firebase SDK. */
export type RemoteApi = typeof Api

/** Bật khi VITE_DATA_SOURCE=firestore. Cần VITE_AUTH_MODE=firebase vì Rules chặn người chưa đăng nhập. */
export const remoteOn = import.meta.env.VITE_DATA_SOURCE === 'firestore'

export const loadRemote = (): Promise<RemoteApi> => import('./firestore')

/** Đổi mã lỗi của Firebase thành câu tiếng Việt cho toast. */
export function remoteMessage(err: unknown): string {
  const code = typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : ''
  // Cloud Functions trả sẵn câu tiếng Việt theo BA.
  const message = err instanceof Error ? err.message : ''
  if (code.startsWith('functions/') && message && code !== 'functions/internal') return message
  if (code.endsWith('permission-denied')) return 'Bạn không có quyền thực hiện thao tác này'
  if (code.endsWith('unavailable') || code.endsWith('network-request-failed')) return 'Mất kết nối máy chủ, thay đổi chưa được lưu'
  if (code.endsWith('not-found')) return 'Dữ liệu không còn tồn tại'
  if (code.endsWith('unauthenticated')) return 'Phiên đăng nhập đã hết, vui lòng đăng nhập lại'
  return 'Không lưu được lên máy chủ, đã hoàn tác thay đổi'
}
