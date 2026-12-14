import { uid } from '../../shared/lib/id'
import type { ActionCtx, ListActions } from '../types'
import { editBoard, withLog } from './helpers'

export function listActions(ctx: ActionCtx): ListActions {
  const { data, setData, notify, adminOn } = ctx

  return {
    createList: (boardId, title) => {
      const t = title.trim()
      if (!t) return
      if (!adminOn(boardId)) return notify('Chỉ Admin được tạo danh sách')
      setData((d) => withLog(editBoard(d, boardId, (b) => ({ ...b, lists: [...b.lists, { id: uid('l'), title: t, cards: [] }] })), `đã tạo danh sách “${t}”`, boardId))
    },

    renameList: (boardId, listId, title) => {
      const t = title.trim()
      if (!t || !adminOn(boardId)) return
      setData((d) => editBoard(d, boardId, (b) => ({ ...b, lists: b.lists.map((l) => (l.id === listId ? { ...l, title: t } : l)) })))
    },

    deleteList: (boardId, listId) => {
      if (!adminOn(boardId)) return notify('Chỉ Admin được xóa danh sách')
      const l = data.boards.find((b) => b.id === boardId)?.lists.find((x) => x.id === listId)
      if (!l) return
      if (l.cards.length) return notify('Chỉ xóa được danh sách không còn công việc')
      setData((d) => withLog(editBoard(d, boardId, (b) => ({ ...b, lists: b.lists.filter((x) => x.id !== listId) })), `đã xóa danh sách “${l.title}”`, boardId))
    },

    toggleCollapse: (boardId, listId) =>
      setData((d) => editBoard(d, boardId, (b) => ({ ...b, lists: b.lists.map((l) => (l.id === listId ? { ...l, collapsed: !l.collapsed } : l)) }))),

    collapseEmpty: (boardId, collapse) =>
      setData((d) =>
        editBoard(d, boardId, (b) => ({
          ...b,
          lists: b.lists.map((l) => ({ ...l, collapsed: collapse ? l.cards.filter((c) => !c.archived).length === 0 : false })),
        })),
      ),
  }
}
