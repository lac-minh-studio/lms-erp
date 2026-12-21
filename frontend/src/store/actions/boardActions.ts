import type { BoardRole } from '../../types/domain'
import { isEmail, uid } from '../../shared/lib/id'
import { LIMITS, boardAdminCount, boardRoleLabel, isWsAdmin, roleIn } from '../access'
import { nameFromEmail } from './memberActions'
import { makeBoard } from '../seed'
import type { ActionCtx, BoardActions } from '../types'
import { editBoard, withLog } from './helpers'

// BA SCR-BD-01/02/04: tên Board 1–100 ký tự.
export const BOARD_NAME_MAX = 100

// Bảng: SCR-BD-01, 02, 04, 05.
export function boardActions(ctx: ActionCtx): BoardActions {
  const { data, setData, notify, warn, user, activeWs, adminOn, sync } = ctx
  const find = (id: string) => data.boards.find((b) => b.id === id)

  return {
    // Member trở lên tạo được bảng. Người tạo là Board Admin của bảng.
    createBoard: (input) => {
      const n = input.name.trim()
      if (!n || n.length > BOARD_NAME_MAX) {
        warn('Vui lòng nhập tên Board (tối đa 100 ký tự)')
        return null
      }
      const r = roleIn(data, user, activeWs.id)
      if (!r || r === 'Guest') {
        warn('Bạn không có quyền tạo bảng trong workspace này')
        return null
      }
      const id = uid('b')
      const board = makeBoard(id, { ...input, name: n, desc: input.desc.trim(), memberRoles: { [user]: 'board_admin' }, workspaceId: activeWs.id })
      setData((d) => withLog({ ...d, boards: [...d.boards, board] }, `đã tạo bảng “${n}” trong ${activeWs.name}`, id))
      sync(
        (api) => api.createBoardDoc(id, { workspaceId: board.workspaceId, name: n, description: board.desc, color: board.color, visibility: board.visibility }),
        () => setData((d) => ({ ...d, boards: d.boards.filter((b) => b.id !== id) })),
      )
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
        if (!n || n.length > BOARD_NAME_MAX) return warn('Vui lòng nhập tên Board (tối đa 100 ký tự)')
        next.name = n
      }
      if (next.memberRoles) {
        const admins = Object.values(next.memberRoles).filter((r) => r === 'board_admin').length
        if (admins > LIMITS.boardAdminsPerBoard) return warn(`Mỗi bảng tối đa ${LIMITS.boardAdminsPerBoard} Board Admin`)
      }
      const vis = next.visibility ?? b0.visibility
      setData((d) => {
        let out = editBoard(d, boardId, (b) => ({ ...b, ...next }))
        if (next.name && next.name !== b0.name) out = withLog(out, `đã đổi tên bảng thành “${next.name}”`, boardId)
        if (b0.visibility !== vis) out = withLog(out, vis === 'private' ? 'đã chuyển bảng sang riêng tư' : vis === 'public' ? 'đã mở bảng public, chỉ đọc với người ngoài' : 'đã mở bảng cho cả workspace', boardId)
        return out
      })
      const onlyName = Object.keys(next).length === 1 && next.name !== undefined
      notify(onlyName ? `Đã đổi tên bảng thành “${next.name}”` : 'Đã lưu cài đặt bảng')
      // Vai trò trên bảng chưa ghi Firestore vì Firestore lưu theo uid.
      const { memberRoles: _roles, desc, ...info } = next
      void _roles
      if (Object.keys(info).length || desc !== undefined) {
        sync(
          (api) => api.updateBoardDoc(boardId, { ...info, ...(desc !== undefined ? { description: desc } : {}) }),
          () => setData((d) => editBoard(d, boardId, () => b0)),
        )
      }
    },

    // Gán vai trò trên bảng. role = null là gỡ khỏi danh sách được thêm trực tiếp.
    // SCR-BD-04: thêm người vào bảng. Người ngoài workspace thành Single-Board Guest (tối đa Board Member).
    addBoardMember: (boardId, email, role) => {
      const b = find(boardId)
      if (!b) return false
      if (!adminOn(boardId)) {
        warn('Chỉ Board Admin được thêm thành viên')
        return false
      }
      const e = email.trim().toLowerCase()
      if (!isEmail(e)) {
        warn('Email không hợp lệ')
        return false
      }
      const person = data.members.find((m) => m.email.toLowerCase() === e)
      const wsRole = person ? roleIn(data, person.name, b.workspaceId) : null
      if (isWsAdmin(wsRole)) {
        warn('Owner/Admin workspace đã là Board Admin của mọi bảng')
        return false
      }
      if (person && b.memberRoles[person.name]) {
        warn('Người này đã ở trong bảng')
        return false
      }
      if (!wsRole && role === 'board_admin') {
        warn('Single-Board Guest chỉ là Board Member hoặc Board Viewer')
        return false
      }
      if (role === 'board_admin' && boardAdminCount(b) >= LIMITS.boardAdminsPerBoard) {
        warn('Bảng đã đạt giới hạn 5 Board Admin')
        return false
      }
      const before = data
      const name = person?.name ?? nameFromEmail(e)
      setData((d) =>
        withLog(
          {
            ...editBoard(d, boardId, (x) => ({ ...x, memberRoles: { ...x.memberRoles, [name]: role } })),
            members: person ? d.members : [...d.members, { name, email: e, pending: true, roles: {} }],
          },
          `đã thêm ${name} vào bảng với vai trò ${boardRoleLabel[role]}${wsRole ? '' : ' (khách)'}`,
          boardId,
        ),
      )
      notify(person ? `Đã thêm ${name}${wsRole ? '' : ' làm khách của bảng'}` : `Đã mời ${e}, chờ người này đăng ký`)
      sync(
        (api) => api.inviteBoardMemberFn({ boardId, email: e, role }),
        () => setData(() => before),
        { reload: true },
      )
      return true
    },

    // SCR-BD-04: đổi vai trò trên bảng. Không đổi Owner/Admin workspace, Guest không lên Board Admin.
    setBoardRole: (boardId, name, role: BoardRole) => {
      const b = find(boardId)
      if (!b) return
      if (!adminOn(boardId)) return warn('Chỉ Board Admin được đổi vai trò trên bảng')
      const wsRole = roleIn(data, name, b.workspaceId)
      if (isWsAdmin(wsRole)) return warn('Không đổi được vai trò của Owner/Admin workspace trên bảng')
      const current = b.memberRoles[name]
      if (!current) return warn('Người này chưa ở trong bảng')
      if (!wsRole && role === 'board_admin') return warn('Single-Board Guest chỉ là Board Member hoặc Board Viewer')
      if (role === current) return
      if (role === 'board_admin' && boardAdminCount(b) >= LIMITS.boardAdminsPerBoard) return warn('Bảng đã đạt giới hạn 5 Board Admin')
      const put = (r: BoardRole) => setData((d) => editBoard(d, boardId, (x) => ({ ...x, memberRoles: { ...x.memberRoles, [name]: r } })))
      put(role)
      setData((d) => withLog(d, `đã đặt ${name} làm ${boardRoleLabel[role]}`, boardId))
      notify(`${name} giờ là ${boardRoleLabel[role]} trên bảng`)
      const uid = data.members.find((m) => m.name === name)?.uid
      sync((api) => (uid ? api.updateBoardMemberRoleFn({ boardId, userId: uid, role }) : Promise.resolve()), () => put(current))
    },

    // SCR-BD-04: gỡ khỏi bảng hoặc tự rời bảng. Không gỡ được Owner/Admin workspace (RBAC-09).
    removeBoardMember: (boardId, name) => {
      const b = find(boardId)
      if (!b) return
      const self = name === user
      if (!self && !adminOn(boardId)) return warn('Chỉ Board Admin được gỡ thành viên')
      if (isWsAdmin(roleIn(data, name, b.workspaceId))) return warn('Không thể gỡ Owner/Admin workspace khỏi bảng')
      if (!b.memberRoles[name]) return warn('Người này chưa ở trong bảng')
      const before = data
      setData((d) =>
        withLog(
          editBoard(d, boardId, (x) => {
            const { [name]: _old, ...rest } = x.memberRoles
            void _old
            return { ...x, memberRoles: rest }
          }),
          self ? 'đã rời bảng' : `đã gỡ ${name} khỏi bảng`,
          boardId,
        ),
      )
      notify(self ? `Bạn đã rời bảng “${b.name}”` : `Đã gỡ ${name} khỏi bảng`)
      const uid = data.members.find((m) => m.name === name)?.uid
      sync((api) => (uid ? api.removeBoardMemberFn({ boardId, userId: uid }) : Promise.resolve()), () => setData(() => before))
    },

    // SCR-BD-05: đóng bảng, bảng chỉ còn hiện ở trang Bảng đã lưu trữ.
    archiveBoard: (boardId) => {
      if (!adminOn(boardId)) return warn('Chỉ Board Admin được lưu trữ bảng')
      const b = find(boardId)
      if (!b || b.status === 'archived') return
      setData((d) => withLog(editBoard(d, boardId, (x) => ({ ...x, status: 'archived', archivedAt: new Date().toISOString().slice(0, 10) })), `đã lưu trữ bảng “${b.name}”`, boardId))
      notify(`Đã lưu trữ “${b.name}”. Khôi phục ở trang Bảng đã lưu trữ.`)
      sync(
        (api) => api.setBoardStatusDoc(boardId, 'archived'),
        () => setData((d) => editBoard(d, boardId, (x) => ({ ...x, status: 'active', archivedAt: undefined }))),
      )
    },

    restoreBoard: (boardId) => {
      if (!adminOn(boardId)) return warn('Chỉ Board Admin được khôi phục bảng')
      const b = find(boardId)
      if (!b || b.status === 'active') return
      setData((d) => withLog(editBoard(d, boardId, (x) => ({ ...x, status: 'active', archivedAt: undefined })), `đã khôi phục bảng “${b.name}”`, boardId))
      notify(`Đã khôi phục “${b.name}”`)
      sync(
        (api) => api.setBoardStatusDoc(boardId, 'active'),
        () => setData((d) => editBoard(d, boardId, (x) => ({ ...x, status: 'archived', archivedAt: b.archivedAt }))),
      )
    },

    // Xóa 2 bước theo M5: chỉ xóa vĩnh viễn được bảng đã lưu trữ.
    deleteBoard: (boardId) => {
      if (!adminOn(boardId)) return warn('Chỉ Board Admin được xóa bảng')
      const b = find(boardId)
      if (!b) return
      if (b.status !== 'archived') return warn('Hãy lưu trữ bảng trước khi xóa vĩnh viễn')
      setData((d) => ({ ...d, boards: d.boards.filter((x) => x.id !== boardId), logs: d.logs.filter((l) => l.boardId !== boardId) }))
      notify(`Đã xóa vĩnh viễn bảng “${b.name}”`)
      sync(
        (api) => api.deleteBoardDoc(boardId),
        () => setData((d) => ({ ...d, boards: [...d.boards, b] })),
      )
    },
  }
}
