import { useState, type Ref } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { ChevronDown, ChevronRight, MoreHorizontal } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import type { Board, List } from '../../../types/domain'
import { Popover } from '../../../shared/ui'
import { AddCard } from './AddCard'
import { TaskCard } from './TaskCard'
import { matchCard, type BoardFilter } from './boardFilter'

type Props = { board: Board; list: List; filter: BoardFilter; admin: boolean }

export function Column({ board, list, filter, admin }: Props) {
  const s = useStore()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(list.title)
  const { setNodeRef, isOver } = useDroppable({ id: list.id })
  const isDoneList = list.id === board.doneList
  const cards = list.cards.filter((c) => !c.archived)
  const shown = cards.filter((c) => matchCard(filter, c, isDoneList))

  if (list.collapsed) {
    return (
      <button
        ref={setNodeRef as Ref<HTMLButtonElement>}
        className={`column-collapsed ${isOver ? 'over' : ''}`}
        onClick={() => s.toggleCollapse(board.id, list.id)}
        title="Mở rộng danh sách"
      >
        <ChevronRight size={14} />
        <span className="count">{cards.length}</span>
        <span className="vtitle">{list.title}</span>
      </button>
    )
  }

  const commitName = () => {
    if (name.trim() && name.trim() !== list.title) s.renameList(board.id, list.id, name)
    else setName(list.title)
    setEditing(false)
  }

  return (
    <section className={`column ${isDoneList ? 'done-list' : ''}`} aria-label={list.title}>
      <div className="column-head">
        <button className="icon-btn sm" onClick={() => s.toggleCollapse(board.id, list.id)} aria-label="Thu gọn danh sách" title="Thu gọn">
          <ChevronDown size={15} />
        </button>
        {editing ? (
          <input
            className="inline-input"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitName()
              if (e.key === 'Escape') {
                setName(list.title)
                setEditing(false)
              }
            }}
          />
        ) : (
          <h2 title={list.title}>{list.title}</h2>
        )}
        {isDoneList && <span className="done-badge">Done</span>}
        <span className="count">{shown.length === cards.length ? cards.length : `${shown.length}/${cards.length}`}</span>
        {admin && (
          <Popover
            trigger={({ toggle }) => (
              <button className="icon-btn sm" onClick={toggle} aria-label="Tùy chọn danh sách">
                <MoreHorizontal size={15} />
              </button>
            )}
          >
            {(close) => (
              <div className="menu">
                <button
                  onClick={() => {
                    setName(list.title)
                    setEditing(true)
                    close()
                  }}
                >
                  Đổi tên
                </button>
                <button
                  className="danger-text"
                  onClick={() => {
                    s.deleteList(board.id, list.id)
                    close()
                  }}
                >
                  Xóa danh sách
                </button>
              </div>
            )}
          </Popover>
        )}
      </div>

      <SortableContext items={shown.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className={`card-stack ${isOver ? 'over' : ''}`}>
          {shown.map((c) => (
            <TaskCard
              key={c.id}
              card={c}
              done={!!c.done || isDoneList}
              canTick={admin}
              onTick={() => s.toggleDone(board.id, c.id)}
              onOpen={() => s.showCard(board.id, c.id)}
            />
          ))}
        </div>
      </SortableContext>

      <AddCard boardId={board.id} listId={list.id} />
    </section>
  )
}
