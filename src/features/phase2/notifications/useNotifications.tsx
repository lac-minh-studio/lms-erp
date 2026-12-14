import { useMemo, type ReactNode } from 'react'
import { useStore } from '../../../store/StoreProvider'
import { cardRows, isDoneRow } from '../../../store/selectors'
import { daysUntil } from '../../../shared/lib/date'

export type NotificationItem = {
  id: string
  text: ReactNode
  /** Tên bảng và workspace, để biết thông báo đến từ đâu khi có nhiều workspace. */
  where: string
  time?: string
  who?: string
  kind: 'due' | 'activity'
  boardId: string
  cardId?: string
}

/**
 * Thông báo gồm việc sắp hạn của tôi và hoạt động của người khác trên việc tôi phụ trách.
 * Owner/Admin thấy mọi hoạt động trong workspace mình quản lý.
 * Lấy từ mọi workspace, không chỉ workspace đang mở.
 */
export function useNotifications() {
  const s = useStore()
  const wsName = (wsId: string) => s.data.workspaces.find((w) => w.id === wsId)?.name ?? ''

  const items = useMemo(() => {
    const out: NotificationItem[] = []
    cardRows(s.allBoards).forEach((r) => {
      const { board, card } = r
      if (isDoneRow(r) || card.assignee !== s.user || !card.due) return
      const n = daysUntil(card.due)
      if (n > 1) return
      out.push({
        id: `due-${card.id}-${card.due}`,
        kind: 'due',
        text: (
          <>
            “{card.title}” {n < 0 ? 'đã quá hạn' : n === 0 ? 'đến hạn hôm nay' : 'đến hạn ngày mai'}
          </>
        ),
        where: `${board.name} · ${wsName(board.workspaceId)}`,
        boardId: board.id,
        cardId: card.id,
      })
    })
    s.data.logs.forEach((l) => {
      if (l.by === s.user) return
      const board = s.allBoards.find((b) => b.id === l.boardId)
      if (!board) return
      const admin = s.adminOn(board.id)
      const card = board.lists.flatMap((x) => x.cards).find((c) => c.id === l.cardId)
      if (!admin && (!card || card.assignee !== s.user)) return
      out.push({
        id: l.id,
        kind: 'activity',
        who: l.by,
        text: l.text,
        time: l.time,
        where: `${board.name} · ${wsName(board.workspaceId)}`,
        boardId: board.id,
        cardId: card ? card.id : undefined,
      })
    })
    return out.slice(0, 10)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.data, s.user])

  const unread = items.filter((i) => !s.ui.seen.includes(i.id)).length
  return { items, unread }
}
