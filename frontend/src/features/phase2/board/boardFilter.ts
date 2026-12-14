import type { Card } from '../../../types/domain'
import { daysUntil } from '../../../shared/lib/date'

export type BoardFilter = { assignee: string; due: '' | 'overdue' | 'week'; hideDone: boolean }

export const emptyFilter: BoardFilter = { assignee: '', due: '', hideDone: false }

export const isFiltering = (f: BoardFilter) => !!(f.assignee || f.due || f.hideDone)

export function matchCard(f: BoardFilter, c: Card, inDoneList: boolean) {
  if (f.hideDone && (c.done || inDoneList)) return false
  if (f.assignee && c.assignee !== f.assignee) return false
  if (f.due === 'overdue') return !!c.due && daysUntil(c.due) < 0
  if (f.due === 'week') return !!c.due && daysUntil(c.due) >= 0 && daysUntil(c.due) <= 7
  return true
}

/** Chặn sự kiện click mở card ngay sau khi vừa thả một lần kéo. */
export const dragState = { active: false }
