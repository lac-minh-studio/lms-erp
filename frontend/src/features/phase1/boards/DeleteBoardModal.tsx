import { useStore } from '../../../store/StoreProvider'
import { boardProgress } from '../../../store/selectors'
import { Modal } from '../../../shared/ui'
import type { Board } from '../../../types/domain'

// Bước 2 của xóa 2 bước (M5): xác nhận trước khi xóa vĩnh viễn bảng đã lưu trữ.
export default function DeleteBoardModal({ board, onClose }: { board: Board; onClose: () => void }) {
  const s = useStore()
  const p = boardProgress(board)

  return (
    <Modal title={`Xóa vĩnh viễn “${board.name}”?`} sub="Thao tác này không thể hoàn tác." onClose={onClose}>
      <ul className="consequences">
        <li>
          Bảng cùng {board.lists.length} danh sách và {p.total} việc bị xóa hẳn.
        </li>
        <li>Thành viên của bảng không còn xem được nội dung.</li>
      </ul>
      <div className="modal-actions">
        <button className="btn" onClick={onClose}>
          Hủy
        </button>
        <button
          className="btn danger-solid"
          autoFocus
          onClick={() => {
            s.deleteBoard(board.id)
            onClose()
          }}
        >
          Xóa vĩnh viễn
        </button>
      </div>
    </Modal>
  )
}
