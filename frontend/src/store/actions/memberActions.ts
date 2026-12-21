import type { Member, WsRole } from '../../types/domain'
import { isEmail } from '../../shared/lib/id'
import { LIMITS, findMember, isWsAdmin, roleIn } from '../access'
import type { ActionCtx, MemberActions } from '../types'

// Tên tạm lấy từ phần trước @ của email, dùng cho người chưa có tài khoản.
export const nameFromEmail = (e: string) => e.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\p{L}/gu, (ch) => ch.toUpperCase())

const toDocRole = (r: WsRole) => (r === 'Admin' ? 'admin' : 'member') as 'admin' | 'member'

// SCR-WS-04 theo BA: Owner mời, đổi vai trò, gỡ. Admin mời và gỡ Member. Member chỉ xem.
export function memberActions(ctx: ActionCtx): MemberActions {
  const { data, setData, notify, warn, user, activeWs, sync } = ctx
  const ws = activeWs.id
  const myRole = roleIn(data, user, ws)
  const admins = () => data.members.filter((m) => m.roles[ws] === 'Admin').length

  const dropFromWorkspace = (name: string) =>
    setData((d) => ({
      ...d,
      members: d.members.map((m) => {
        if (m.name !== name) return m
        const { [ws]: _gone, ...roles } = m.roles
        void _gone
        return { ...m, roles }
      }),
      // Gỡ luôn vai trò trên các bảng của workspace này để thu hồi quyền ngay.
      boards: d.boards.map((b) => {
        if (b.workspaceId !== ws || !b.memberRoles[name]) return b
        const { [name]: _r, ...rest } = b.memberRoles
        void _r
        return { ...b, memberRoles: rest }
      }),
    }))

  return {
    addMember: (email, role) => {
      const e = email.trim().toLowerCase()
      if (!isEmail(e)) {
        warn('Email không hợp lệ')
        return false
      }
      if (!isWsAdmin(myRole)) {
        warn('Chỉ Owner hoặc Admin được mời thành viên')
        return false
      }
      const finalRole: WsRole = role === 'Admin' ? 'Admin' : 'Member'
      if (finalRole === 'Admin' && myRole !== 'Owner') {
        warn('Chỉ Owner được mời người làm Admin')
        return false
      }
      if (finalRole === 'Admin' && admins() >= LIMITS.adminsPerWorkspace) {
        warn('Workspace đã đạt giới hạn 5 Admin.')
        return false
      }
      const existing = data.members.find((m) => m.email.toLowerCase() === e)
      if (existing?.roles[ws]) {
        warn('Người này đã là thành viên Workspace.')
        return false
      }
      const before = data.members
      const name = existing?.name ?? nameFromEmail(e)
      setData((d) => ({
        ...d,
        members: existing
          ? d.members.map((m) => (m.name === name ? { ...m, pending: m.pending, roles: { ...m.roles, [ws]: finalRole } } : m))
          : [...d.members, { name, email: e, pending: true, roles: { [ws]: finalRole } }],
      }))
      notify(existing ? `Đã thêm ${name} vào ${activeWs.name}` : `Đã mời ${e}, chờ người này đăng ký`)
      sync(
        (api) => api.inviteWorkspaceMemberFn({ workspaceId: ws, email: e, role: toDocRole(finalRole) }),
        () => setData((d) => ({ ...d, members: before })),
        { reload: true },
      )
      return true
    },

    setMemberRole: (name, role) => {
      const target = findMember(data, name)
      const current = target?.roles[ws]
      if (!target || !current) return
      if (current === 'Owner') return warn('Không thể thay đổi vai trò Owner')
      if (name === user) return warn('Không tự đổi vai trò của mình')
      if (myRole !== 'Owner') return warn('Bạn không có quyền thay đổi vai trò này')
      if (role !== 'Admin' && role !== 'Member') return
      if (role === current) return
      if (role === 'Admin' && admins() >= LIMITS.adminsPerWorkspace) return warn('Workspace đã đạt giới hạn 5 Admin.')
      const setRole = (r: WsRole) => setData((d) => ({ ...d, members: d.members.map((m) => (m.name === name ? { ...m, roles: { ...m.roles, [ws]: r } } : m)) }))
      setRole(role)
      notify(`${name} giờ là ${role}`)
      sync(
        (api) => (target.uid ? api.updateWorkspaceMemberRoleFn({ workspaceId: ws, userId: target.uid, role: toDocRole(role) }) : Promise.resolve()),
        () => setRole(current),
      )
    },

    removeMember: (name) => {
      const target: Member | undefined = findMember(data, name)
      const r = target?.roles[ws]
      if (!target || !r) return
      if (r === 'Owner') return warn('Không thể xóa Owner. Chuyển quyền Owner trước.')
      const self = name === user
      if (!self && myRole !== 'Owner' && !(myRole === 'Admin' && r === 'Member')) {
        return warn(myRole === 'Admin' ? 'Admin không thể xóa Admin khác. Liên hệ Owner.' : 'Bạn không có quyền xóa thành viên này')
      }
      const before = data
      dropFromWorkspace(name)
      notify(self ? `Bạn đã rời ${activeWs.name}` : `Đã gỡ ${name} khỏi ${activeWs.name}`)
      sync(
        (api) => (target.uid ? api.removeWorkspaceMemberFn({ workspaceId: ws, userId: target.uid }) : Promise.resolve()),
        () => setData(() => before),
      )
    },
  }
}
