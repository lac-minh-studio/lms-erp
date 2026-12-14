import type { BoardRole } from '../../types/domain'
import { uid } from '../../shared/lib/id'
import { LIMITS, boardAdminCount, boardRoleLabel, roleIn } from '../access'
import { makeBoard } from '../seed'
import type { ActionCtx, BoardActions } from '../types'
import { editBoard, withLog } from './helpers'

// Bảng (SCR-BD-01, SCR-BD-02, SCR-BD-04). Phase 1: danh sách, tạo, sửa, lưu trữ, khôi phục, xóa 2 bước.
export function boardActions(ctx: ActionCtx): BoardActions {
  const { data, setData, notify, warn, user, activeWs, adminOn } = ctx
  const find = (id: string) => data.boards.find((b) => b.id === id)

  return {
    // Member trở lên tạo được bảng. Người tạo là Board Admin của bảng.
    createBoard: (input) => {
      const n = input.name.trim()
      if (!n) return null
      const r = roleIn(data, user, activeWs.id)
      if (!r || r === 'Guest') {
        warn('Bạn không có quyền tạo bảng trong workspace này')
        return null
      }
      const id = uid('b')
      const board = makeBoard(id, { ...input, name: n, desc: input.desc.trim(), memberRoles: { [user]: 'board_admin' }, workspaceId: activeWs.id })
      setData((d) => withLog({ ...d, boards: [...d.boards, board] }, `đã tạo bảng “${n}” trong ${activeWs.name}`, id))
      return id
    },

    updateBoard: (boardId, patch) => {
      if (!adminOn(boardId)) return warn('Chỉ Board Admin được chỉnh sửa bảng')
      const b0 = find(boardId)
      if (!b0) return
      if (b0.status === 'archived') return warn('Bảng đã lưu trữ, hãy khôi phục trước khi sửa')
      const next = { ...patch }
      if (next.name !== undefined) {
        const n = next.name.trim()
        if (!n) return warn('Tên bảng không được để trống')
        next.name = n
      }
      if (next.memberRoles) {
        const admins = Object.values(next.memberRoles).filter((r) => r === 'board_admin').length
        if (admins > LIMITS.boardAdminsPerBoard) return warn(`Mỗi bảng tối đa ${LIMITS.boardAdminsPerBoard} Board Admin`)
      }
      const vis = next.visibility ?? b0.visibility
      setData((d) => {
        let out = editBoard(d, boardId, (b) => ({ ...b, ...next }))
        if (b0.visibility !== vis) out = withLog(out, vis === 'private' ? 'đã chuyển bảng sang riêng tư' : 'đã mở bảng cho cả workspace', boardId)
        return out
      })
      notify('Đã lưu cài đặt bảng')
    },

    // Gán vai trò trên bảng. role = null là gỡ khỏi danh sách được thêm trực tiếp.
    setBoardRole: (boardId, name, role: BoardRole | null) => {
      if (!adminOn(boardId)) return warn('Chỉ Board Admin được đổi vai trò trên bảng')
      const b = find(boardId)
      if (!b) return
      if (role === 'board_admin' && b.memberRoles[name] !== 'board_admin' && boardAdminCount(b) >= LIMITS.boardAdminsPerBoard) {
        return warn(`Mỗi bảng tối đa ${LIMITS.boardAdminsPerBoard} Board Admin`)
      }
      setData((d) =>
        withLog(
          editBoard(d, boardId, (x) => {
            const { [name]: _old, ...rest } = x.memberRoles
            void _old
            return { ...x, memberRoles: role ? { ...rest, [name]: role } : rest }
          }),
          role ? `đã đặt ${name} làm ${boardRoleLabel[role]}` : `đã gỡ ${name} khỏi bảng`,
          boardId,
        ),
      )
    },

    // Lưu trữ: bảng chỉ còn xem, ẩn khỏi sidebar và danh sách chính.
    archiveBoard: (boardId) => {
      if (!adminOn(boardId)) return warn('Chỉ Board Admin được lưu trữ bảng')
      const b = find(boardId)
      if (!b || b.status === 'archived') return
      setData((d) => withLog(editBoard(d, boardId, (x) => ({ ...x, status: 'archived', archivedAt: new Date().toISOString().slice(0, 10) })), `đã lưu trữ bảng “${b.name}”`, boardId))
      notify(`Đã lưu trữ “${b.name}”. Khôi phục ở mục Đã lưu trữ.`)
    },

    restoreBoard: (boardId) => {
      if (!adminOn(boardId)) return warn('Chỉ Board Admin được khôi phục bảng')
      const b = find(boardId)
      if (!b || b.status === 'active') return
      setData((d) => withLog(editBoard(d, boardId, (x) => ({ ...x, status: 'active', archivedAt: undefined })), `đã khôi phục bảng “${b.name}”`, boardId))
      notify(`Đã khôi phục “${b.name}”`)
    },

    // Xóa 2 bước theo M5: chỉ xóa vĩnh viễn được bảng đã lưu trữ.
    deleteBoard: (boardId) => {
      if (!adminOn(boardId)) return warn('Chỉ Board Admin được xóa bảng')
      const b = find(boardId)
      if (!b) return
      if (b.status !== 'archived') return warn('Hãy lưu trữ bảng trước khi xóa vĩnh viễn')
      setData((d) => ({ ...d, boards: d.boards.filter((x) => x.id !== boardId), logs: d.logs.filter((l) => l.boardId !== boardId) }))
      notify(`Đã xóa vĩnh viễn bảng “${b.name}”`)
    },
  }
}
