import type { Board, Card } from '../../types/domain'
import { DataError, dataSource } from '../../services/data'
import { nowText } from '../../shared/lib/date'
import { uid } from '../../shared/lib/id'
import type { ActionCtx, CardActions } from '../types'
import { editBoard, editCard, findCard, withLog } from './helpers'

// Bình luận có các từ này mới được tính là đã báo hoàn thành kèm evidence.
const DONE_COMMENT = /hoàn thành|evidence|xong|đã sửa/i

/** Gỡ card khỏi vị trí hiện tại rồi đặt bản gốc về list và vị trí cũ. */
function undoMove(b: Board, original: Card, listId: string, index: number): Board {
  const lists = b.lists.map((l) => ({ ...l, cards: l.cards.filter((c) => c.id !== original.id) }))
  const home = lists.find((l) => l.id === listId)
  if (home) home.cards.splice(Math.min(index, home.cards.length), 0, original)
  return { ...b, lists }
}

export function cardActions(ctx: ActionCtx): CardActions {
  const { data, setData, notify, user, adminOn, setOpenCard } = ctx
  const canEdit = (boardId: string, c: Card) => adminOn(boardId) || c.assignee === user

  return {
    patchCard: (boardId, cardId, patch, logText) =>
      setData((d) => {
        const next = editBoard(d, boardId, (b) => editCard(b, cardId, (c) => ({ ...c, ...patch })))
        return logText ? withLog(next, logText, boardId, cardId) : next
      }),

    createCard: (boardId, listId, title) => {
      const t = title.trim()
      if (!t) return
      const c: Card = { id: uid('c'), title: t, desc: '', assignee: user, due: '', labels: [], comments: [], files: [], checklist: [], priority: 'Vừa' }
      setData((d) =>
        withLog(
          editBoard(d, boardId, (b) => ({ ...b, lists: b.lists.map((l) => (l.id === listId ? { ...l, cards: [...l.cards, c] } : l)) })),
          `đã tạo công việc “${t}”`,
          boardId,
          c.id,
        ),
      )
    },

    moveCard: (boardId, activeId, overId) => {
      const board = data.boards.find((b) => b.id === boardId)
      if (!board) return
      const from = board.lists.find((l) => l.cards.some((c) => c.id === activeId))
      const to = board.lists.find((l) => l.id === overId) ?? board.lists.find((l) => l.cards.some((c) => c.id === overId))
      if (!from || !to) return
      const card = from.cards.find((c) => c.id === activeId)!

      // Member chỉ kéo việc của mình và phải theo luật chuyển list của bảng.
      if (!adminOn(boardId)) {
        if (card.assignee !== user) return notify('Bạn chỉ có thể di chuyển công việc được giao cho mình')
        if (from.id !== to.id) {
          if (board.rules && !(board.rules[from.id] ?? []).includes(to.id)) return notify('Chuyển danh sách này cần Admin duyệt')
          if (!board.rules && to.id === board.doneList) return notify('Chỉ Admin được chuyển công việc sang Hoàn thành')
          if (from.id === board.evidenceFrom && !card.comments.some((x) => DONE_COMMENT.test(x.text)))
            return notify('Hãy bình luận hoàn thành kèm evidence trước khi gửi review')
        }
      }

      // Tính bảng mới từ dữ liệu hiện tại để biết chính xác vị trí thả trước khi ghi.
      const lists = board.lists.map((l) => ({ ...l, cards: [...l.cards] }))
      const fl = lists.find((l) => l.id === from.id)!
      const tl = lists.find((l) => l.id === to.id)!
      const fromIndex = fl.cards.findIndex((c) => c.id === activeId)
      const [item] = fl.cards.splice(fromIndex, 1)
      // Thả vào vùng trống của list thì overIndex là -1, khi đó thêm vào cuối.
      const overIndex = tl.cards.findIndex((c) => c.id === overId)
      const toIndex = overIndex < 0 ? tl.cards.length : overIndex
      const expectedVersion = item.version ?? 0
      // Kéo ra khỏi Done thì bỏ dấu xác nhận hoàn thành.
      const leftDone = from.id === board.doneList && to.id !== board.doneList
      const movedCard = { ...item, ...(leftDone ? { done: false, doneBy: undefined, doneAt: undefined } : {}), version: expectedVersion + 1 }
      tl.cards.splice(toIndex, 0, movedCard)

      // Hiển thị ngay (Optimistic UI), chưa chờ nơi lưu xác nhận.
      setData((d) => editBoard(d, boardId, (b) => ({ ...b, lists: b.lists.map((l) => lists.find((x) => x.id === l.id) ?? l) })))

      dataSource
        .moveCard({ boardId, cardId: activeId, fromListId: from.id, toListId: to.id, toIndex, expectedVersion })
        .then(() => {
          // Chỉ ghi nhật ký khi đã lưu thành công.
          if (from.id !== to.id) setData((d) => withLog(d, `đã chuyển “${card.title}” sang ${to.title}`, boardId, card.id))
        })
        .catch((err: unknown) => {
          // Lưu lỗi thì đưa card về đúng list và vị trí cũ, giữ nguyên các thay đổi khác trên bảng.
          setData((d) => editBoard(d, boardId, (b) => undoMove(b, item, from.id, fromIndex)))
          const mismatch = err instanceof DataError && err.code === 'ERR_VERSION_MISMATCH'
          notify(mismatch ? 'Dữ liệu đã thay đổi. Vui lòng thử lại.' : 'Không lưu được, đã đưa công việc về chỗ cũ')
        })
    },

    archiveCard: (boardId, cardId) => {
      const hit = findCard(data, boardId, cardId)
      if (!hit) return
      if (!canEdit(boardId, hit.card)) return notify('Chỉ Admin hoặc người phụ trách được lưu trữ công việc')
      setData((d) => withLog(editBoard(d, boardId, (b) => editCard(b, cardId, (x) => ({ ...x, archived: true }))), `đã lưu trữ “${hit.card.title}”`, boardId, cardId))
      setOpenCard(null)
      notify('Đã lưu trữ công việc')
    },

    restoreCard: (boardId, cardId) => {
      const hit = findCard(data, boardId, cardId)
      if (!hit) return
      if (!canEdit(boardId, hit.card)) return notify('Chỉ Admin hoặc người phụ trách được khôi phục')
      setData((d) => withLog(editBoard(d, boardId, (b) => editCard(b, cardId, (x) => ({ ...x, archived: false }))), `đã khôi phục “${hit.card.title}”`, boardId, cardId))
    },

    addComment: (boardId, cardId, text) => {
      const t = text.trim()
      const hit = findCard(data, boardId, cardId)
      if (!t || !hit) return
      setData((d) =>
        withLog(
          editBoard(d, boardId, (b) => editCard(b, cardId, (x) => ({ ...x, comments: [...x.comments, { by: user, text: t, time: nowText() }] }))),
          `đã bình luận trong “${hit.card.title}”`,
          boardId,
          cardId,
        ),
      )
    },

    toggleDone: (boardId, cardId) => {
      const hit = findCard(data, boardId, cardId)
      if (!hit) return
      if (!adminOn(boardId)) return notify('Chỉ Admin được xác nhận công việc đã hoàn thành')
      const { board, list, card } = hit
      const on = !card.done
      const doneTitle = board.lists.find((l) => l.id === board.doneList)?.title ?? 'Done'

      setData((d) => {
        const next = editBoard(d, boardId, (b) => {
          const lists = b.lists.map((l) => ({ ...l, cards: [...l.cards] }))
          const fl = lists.find((l) => l.id === list.id)!
          const i = fl.cards.findIndex((c) => c.id === cardId)
          const updated: Card = { ...fl.cards[i], done: on, doneBy: on ? user : undefined, doneAt: on ? nowText() : undefined }
          const dl = lists.find((l) => l.id === b.doneList)
          // Tick hoàn thành thì đưa card sang list Done, giống luật isDoneList của BA.
          if (on && dl && list.id !== b.doneList) {
            fl.cards.splice(i, 1)
            dl.cards.unshift(updated)
          } else {
            fl.cards[i] = updated
          }
          return { ...b, lists }
        })
        return withLog(next, on ? `đã xác nhận hoàn thành “${card.title}”` : `đã bỏ xác nhận hoàn thành “${card.title}”`, boardId, cardId)
      })
      notify(on ? (list.id === board.doneList ? 'Đã xác nhận hoàn thành' : `Đã hoàn thành và chuyển sang ${doneTitle}`) : 'Đã bỏ đánh dấu hoàn thành')
    },
  }
}
