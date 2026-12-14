import { DataError, type DataSource } from './DataSource'

/**
 * Phần nối Firestore, để Thu tự viết sau khi mentor trả lời về project.
 * Chạy local trước bằng Emulator với projectId demo-trello-clone.
 *
 * Việc cần làm:
 * 1. pnpm add firebase, tạo src/services/firebase.ts: initializeApp, getAuth, getFirestore, getFunctions('asia-southeast1'),
 *    nối Emulator khi VITE_FIREBASE_EMULATOR=true, bật persistentLocalCache để chạy offline.
 * 2. load: trả dữ liệu rỗng ban đầu, dữ liệu thật đến qua subscribe.
 * 3. subscribe: onSnapshot cho workspaces của tôi, boards, lists, cards; gộp lại thành Data rồi gọi onChange.
 *    Truy vấn boards phải khớp Rules: workspaceId kèm visibility, hoặc memberIds array-contains uid.
 * 4. moveCard: runTransaction đọc card, so version với expectedVersion, lệch thì ném DataError ERR_VERSION_MISMATCH.
 *    Khớp thì update listId, position (Lexorank), version + 1, updatedBy = uid, lastEnteredListAt, isCompleted.
 * 5. save: bỏ dần, thay bằng hàm ghi riêng cho từng thao tác (tạo card, sửa card...) hoặc gọi callable v1-*.
 *
 * Tham khảo trello-clone-firebase/README.md, mục "Client ghi thẳng Firestore".
 */
const notConnected = () => new DataError('ERR_NOT_CONNECTED', 'Chưa nối Firestore')

export const firestoreSource: DataSource = {
  name: 'firestore',
  load: () => {
    throw notConnected()
  },
  save: () => {
    throw notConnected()
  },
  moveCard: async () => {
    throw notConnected()
  },
  subscribe: () => {
    throw notConnected()
  },
}
