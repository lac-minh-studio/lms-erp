import { firestoreSource } from './firestoreSource'
import { localSource } from './localSource'

export { DataError, type DataSource, type MoveInput } from './DataSource'
export { FAIL_NEXT_MOVE_KEY } from './localSource'

/** Chọn nơi lưu theo biến môi trường. Mặc định là localStorage cho bản demo. */
export const dataSource = import.meta.env.VITE_DATA_SOURCE === 'firestore' ? firestoreSource : localSource
