import type { Board, CardRow, Data, Workspace } from '../types/domain'
import { daysUntil } from '../shared/lib/date'
import { canSee, roleIn } from './access'

/** Mọi card còn hoạt động của các bảng, kèm bảng và list chứa nó. */
export const cardRows = (boards: Board[]): CardRow[] =>
  boards.flatMap((board) => board.lists.flatMap((list) => list.cards.filter((c) => !c.archived).map((card) => ({ board, list, card }))))

export const isDoneRow = (r: CardRow) => !!r.card.done || r.list.id === r.board.doneList

export function boardProgress(b: Board) {
  const rows = cardRows([b])
  const done = rows.filter(isDoneRow).length
  return { total: rows.length, done, pct: rows.length ? Math.round((done / rows.length) * 100) : 0 }
}

export type WorkspaceSummary = {
  ws: Workspace
  role: ReturnType<typeof roleIn>
  boards: Board[]
  members: number
  open: number
  overdue: number
  mine: number
  pct: number
  lastLog?: Data['logs'][number]
}

/** Số liệu của một workspace theo góc nhìn người đăng nhập, dùng cho trang tất cả workspace. */
export function summarizeWorkspace(d: Data, ws: Workspace, user: string): WorkspaceSummary {
  const boards = d.boards.filter((b) => b.workspaceId === ws.id && canSee(d, b, user))
  const rows = cardRows(boards)
  const openRows = rows.filter((r) => !isDoneRow(r))
  const done = rows.length - openRows.length
  const ids = new Set(boards.map((b) => b.id))
  return {
    ws,
    role: roleIn(d, user, ws.id),
    boards,
    members: d.members.filter((m) => m.roles[ws.id] && !m.pending).length,
    open: openRows.length,
    overdue: openRows.filter((r) => r.card.due && daysUntil(r.card.due) < 0).length,
    mine: openRows.filter((r) => r.card.assignee === user).length,
    pct: rows.length ? Math.round((done / rows.length) * 100) : 0,
    lastLog: d.logs.find((l) => ids.has(l.boardId)),
  }
}
