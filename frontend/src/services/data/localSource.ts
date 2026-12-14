import { DATA_KEY, loadData, parseData, saveData } from '../../store/storage'
import { DataError, type DataSource, type MoveInput } from './DataSource'

/** Độ trễ giả lập khi ghi, để thấy được hiệu ứng hiển thị ngay rồi mới lưu xong. */
const FAKE_LATENCY_MS = 250

/** Đặt khóa này trong sessionStorage là '1' để lần kéo thả kế tiếp lỗi, dùng thử chức năng hoàn tác. */
export const FAIL_NEXT_MOVE_KEY = 'demo:failNextMove'

const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms))

/**
 * Nơi lưu của bản demo: localStorage của trình duyệt.
 * Nhiều tab cùng mở dùng chung dữ liệu, sự kiện storage đóng vai trò như onSnapshot của Firestore.
 * Mất mạng vẫn ghi được vì dữ liệu nằm trên máy, giống hàng đợi offline của Firestore.
 */
export const localSource: DataSource = {
  name: 'local',

  load: loadData,

  save: saveData,

  async moveCard(input: MoveInput) {
    // Kiểm tra version ngay lúc gọi, trước khi giao diện kịp lưu bản lạc quan.
    const stored = parseData(localStorage.getItem(DATA_KEY))
    const card = stored?.boards.find((b) => b.id === input.boardId)?.lists.flatMap((l) => l.cards).find((c) => c.id === input.cardId)
    const failOnPurpose = sessionStorage.getItem(FAIL_NEXT_MOVE_KEY) === '1'
    if (failOnPurpose) sessionStorage.removeItem(FAIL_NEXT_MOVE_KEY)

    await wait(FAKE_LATENCY_MS)

    if (failOnPurpose) throw new DataError('ERR_NETWORK', 'Không lưu được do lỗi mạng')
    if (!card) throw new DataError('ERR_NOT_FOUND', 'Công việc không còn tồn tại')
    if ((card.version ?? 0) !== input.expectedVersion) {
      throw new DataError('ERR_VERSION_MISMATCH', 'Dữ liệu đã thay đổi. Vui lòng thử lại.')
    }
    // Ghi thật do StoreProvider làm qua save() sau khi state đổi, nên ở đây chỉ cần xác nhận.
  },

  subscribe(onChange) {
    const handler = (e: StorageEvent) => {
      if (e.key !== DATA_KEY) return
      const next = parseData(e.newValue)
      if (next) onChange(next)
    }
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  },
}
