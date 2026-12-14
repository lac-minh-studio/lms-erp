import type { Board, Card, Data } from '../../types/domain'
import { nowText } from '../../shared/lib/date'
import { uid } from '../../shared/lib/id'

/** Ghi một dòng nhật ký, giữ tối đa 100 dòng mới nhất. */
export const withLog = (d: Data, text: string, boardId: string, cardId?: string): Data => ({
  ...d,
  logs: [{ id: uid('l'), text, by: d.user, time: nowText(), boardId, cardId }, ...d.logs].slice(0, 100),
})

export const editBoard = (d: Data, boardId: string, fn: (b: Board) => Board): Data => ({
  ...d,
  boards: d.boards.map((b) => (b.id === boardId ? fn(b) : b)),
})

export const editCard = (b: Board, cardId: string, fn: (c: Card) => Card): Board => ({
  ...b,
  lists: b.lists.map((l) => ({ ...l, cards: l.cards.map((c) => (c.id === cardId ? fn(c) : c)) })),
})

export function findCard(d: Data, boardId: string, cardId: string) {
  const board = d.boards.find((b) => b.id === boardId)
  for (const list of board?.lists ?? []) {
    const card = list.cards.find((c) => c.id === cardId)
    if (card) return { board: board!, list, card }
  }
  return undefined
}
