import type { Data } from '../../types/domain'
import { DataError, type DataSource } from './DataSource'

/** Bản sao dữ liệu Firestore trên máy, để mở app hiện ngay trong lúc chờ tải lại. Tách khóa với dữ liệu mẫu. */
const CACHE_KEY = 'trello-phase1-firestore-cache'

const empty = (): Data => ({ workspaces: [], boards: [], members: [], logs: [], user: '' })

/**
 * Chế độ VITE_DATA_SOURCE=firestore.
 * Ghi: từng action gọi hàm ở services/firestore qua ctx.sync (Phase 1: workspace, bảng).
 * Đọc: StoreProvider gọi loadRemoteData sau khi đăng nhập rồi thay dữ liệu trên máy.
 * Kéo thả card thuộc Phase 2, chưa nối.
 */
export const firestoreSource: DataSource = {
  name: 'firestore',
  load: () => {
    try {
      const raw = localStorage.getItem(CACHE_KEY)
      return raw ? (JSON.parse(raw) as Data) : empty()
    } catch {
      return empty()
    }
  },
  save: (data) => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data))
    } catch {
      // Trình duyệt chặn lưu trữ thì bỏ qua, dữ liệu vẫn còn trong phiên.
    }
  },
  moveCard: async () => {
    throw new DataError('ERR_NOT_CONNECTED', 'Kéo thả card trên Firestore làm ở Phase 2')
  },
  subscribe: () => () => {},
}
