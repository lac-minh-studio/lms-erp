import type { Data } from '../../types/domain'

/** Thông tin một lần kéo thả gửi xuống nơi lưu. */
export type MoveInput = {
  boardId: string
  cardId: string
  fromListId: string
  toListId: string
  /** Vị trí mới trong list đích, tính từ 0. */
  toIndex: number
  /** version của card lúc bắt đầu kéo. Nơi lưu đã có version khác thì từ chối. */
  expectedVersion: number
}

/** Lỗi ghi có mã theo bảng ERR_* của BA, để UI chọn câu thông báo. */
export class DataError extends Error {
  constructor(
    public code: 'ERR_VERSION_MISMATCH' | 'ERR_NOT_FOUND' | 'ERR_NETWORK' | 'ERR_NOT_CONNECTED',
    message: string,
  ) {
    super(message)
  }
}

/**
 * Hợp đồng giữa giao diện và nơi lưu dữ liệu.
 * Bản demo dùng localSource (localStorage). Khi nối Firestore chỉ cần viết firestoreSource theo đúng hợp đồng này,
 * StoreProvider và các action không phải sửa.
 */
export interface DataSource {
  readonly name: 'local' | 'firestore'
  /** Dữ liệu ban đầu khi mở app. */
  load(): Data
  /** Lưu thay đổi thường (tạo card, sửa tên...). Firestore sẽ thay bằng ghi từng document. */
  save(data: Data): void
  /** Ghi một lần kéo thả. Promise bị reject thì UI hoàn tác về vị trí cũ. */
  moveCard(input: MoveInput): Promise<void>
  /** Nghe thay đổi từ nơi khác (tab khác, máy khác). Trả hàm hủy nghe. */
  subscribe(onChange: (data: Data) => void): () => void
}
