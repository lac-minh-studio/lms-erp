import { useStore } from '../../../store/StoreProvider'
import type { Board } from '../../../types/domain'
import { Modal } from '../../../shared/ui'

export function ArchivedModal({ board, onClose }: { board: Board; onClose: () => void }) {
  const s = useStore()
  const archived = board.lists.flatMap((l) => l.cards.filter((c) => c.archived).map((c) => ({ c, l })))

  return (
    <Modal title="Đã lưu trữ" sub="Khôi phục để đưa công việc về lại danh sách cũ." onClose={onClose}>
      {archived.map(({ c, l }) => (
        <div className="archived-row" key={c.id}>
          <span>
            <b>{c.title}</b>
            <small className="muted">{l.title}</small>
          </span>
          <button className="btn" onClick={() => s.restoreCard(board.id, c.id)}>
            Khôi phục
          </button>
        </div>
      ))}
      {!archived.length && <p className="empty">Chưa có công việc nào được lưu trữ.</p>}
    </Modal>
  )
}
