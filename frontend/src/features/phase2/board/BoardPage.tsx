import { useState } from 'react'
import { DndContext, PointerSensor, closestCorners, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { useStore } from '../../../store/StoreProvider'
import { ActivityPanel } from './ActivityPanel'
import { AddList } from './AddList'
import { ArchivedModal } from './ArchivedModal'
import { BoardToolbar } from './BoardToolbar'
import { Column } from './Column'
import { dragState, emptyFilter, type BoardFilter } from './boardFilter'

export default function BoardPage({ id }: { id: string }) {
  const s = useStore()
  const board = s.data.boards.find((b) => b.id === id)
  const [filter, setFilter] = useState<BoardFilter>(emptyFilter)
  const [archivedOpen, setArchivedOpen] = useState(false)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  if (!board) {
    return (
      <div className="page">
        <h1>Không tìm thấy bảng</h1>
        <p className="muted">
          Bảng này không tồn tại hoặc đã bị xóa. <a href="#/boards">Quay lại danh sách bảng</a>
        </p>
      </div>
    )
  }

  if (!s.canSee(board)) {
    return (
      <div className="page">
        <h1>Bạn không xem được bảng này</h1>
        <p className="muted">
          Bảng riêng tư hoặc thuộc workspace bạn chưa tham gia. Hãy nhờ Owner/Admin thêm bạn vào bảng. <a href="#/boards">Quay lại danh sách bảng</a>
        </p>
      </div>
    )
  }

  const admin = s.adminOn(board.id)
  const onDragEnd = (e: DragEndEvent) => {
    window.setTimeout(() => (dragState.active = false), 60)
    if (!e.over || e.active.id === e.over.id) return
    s.moveCard(board.id, String(e.active.id), String(e.over.id))
  }

  return (
    <div className="board-shell">
      <div className="board-main">
        <BoardToolbar board={board} filter={filter} setFilter={setFilter} onArchived={() => setArchivedOpen(true)} />
        <div className="board-scroll">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={() => (dragState.active = true)}
            onDragCancel={() => (dragState.active = false)}
            onDragEnd={onDragEnd}
          >
            <div className="columns">
              {board.lists.map((l) => (
                <Column key={l.id} board={board} list={l} filter={filter} admin={admin} />
              ))}
              {admin && <AddList boardId={board.id} />}
            </div>
          </DndContext>
        </div>
      </div>
      {s.ui.activity && <ActivityPanel boardId={board.id} />}
      {archivedOpen && <ArchivedModal board={board} onClose={() => setArchivedOpen(false)} />}
    </div>
  )
}
