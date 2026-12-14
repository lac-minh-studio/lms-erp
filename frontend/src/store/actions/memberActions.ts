import type { Data, Member, WsRole } from '../../types/domain'
import { isEmail } from '../../shared/lib/id'
import { LIMITS, findMember, isWsAdmin, roleIn } from '../access'
import type { ActionCtx, MemberActions } from '../types'

/** Tên hiển thị tạm lấy từ phần trước @ của email. */
const nameFromEmail = (e: string) => e.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\p{L}/gu, (ch) => ch.toUpperCase())

// Thành viên workspace (SCR-WS-04). Phase 1 dùng 3 vai trò Owner, Admin, Member.
export function memberActions(ctx: ActionCtx): MemberActions {
  const { data, setData, notify, warn, user, activeWs } = ctx
  const ws = activeWs.id
  const myRole = roleIn(data, user, ws)
  const iAmAdmin = isWsAdmin(myRole)

  /** Admin không được hạ hoặc gỡ Admin khác và Owner. Chỉ Owner làm được (BA final CF2 bước 04). */
  const canManage = (target: Member) => {
    const r = target.roles[ws]
    if (r === 'Owner') return false
    if (r === 'Admin' && myRole !== 'Owner') return false
    return true
  }

  const adminsExceptOwner = (d: Data) => d.members.filter((m) => m.roles[ws] === 'Admin').length

  return {
    addMember: (email, role) => {
      const e = email.trim().toLowerCase()
      if (!isEmail(e)) {
        warn('Email chưa hợp lệ')
        return false
      }
      if (!iAmAdmin) {
        warn('Chỉ Owner hoặc Admin được mời thành viên')
        return false
      }
      const existing = data.members.find((m) => m.email.toLowerCase() === e)
      if (existing?.roles[ws]) {
        warn('Người này đã có trong workspace')
        return false
      }
      const finalRole: WsRole = role === 'Admin' ? 'Admin' : 'Member'
      if (finalRole === 'Admin' && adminsExceptOwner(data) >= LIMITS.adminsPerWorkspace) {
        warn(`Workspace đã đủ ${LIMITS.adminsPerWorkspace} Admin`)
        return false
      }
      const name = existing?.name ?? nameFromEmail(e)
      setData((d) => ({
        ...d,
        members: existing
          ? d.members.map((m) => (m.name === name ? { ...m, roles: { ...m.roles, [ws]: finalRole } } : m))
          : [...d.members, { name, email: e, pending: true, roles: { [ws]: finalRole } }],
      }))
      notify(existing ? `Đã thêm ${name} vào ${activeWs.name}` : 'Đã gửi lời mời tham gia workspace')
      return true
    },

    setMemberRole: (name, role) => {
      if (!iAmAdmin) return warn('Chỉ Owner hoặc Admin được đổi vai trò')
      const target = findMember(data, name)
      if (!target || !target.roles[ws]) return
      if (!canManage(target)) return warn('Admin không đổi được vai trò của Owner hoặc Admin khác')
      if (role === 'Owner') return warn('Chuyển Owner làm ở phần cài đặt workspace')
      if (role === 'Admin' && target.roles[ws] !== 'Admin' && adminsExceptOwner(data) >= LIMITS.adminsPerWorkspace)
        return warn(`Workspace đã đủ ${LIMITS.adminsPerWorkspace} Admin`)
      setData((d) => ({ ...d, members: d.members.map((m) => (m.name === name ? { ...m, roles: { ...m.roles, [ws]: role } } : m)) }))
    },

    // Chỉ gỡ khỏi workspace đang mở, kèm vai trò trên các bảng của workspace đó. Quyền ở workspace khác giữ nguyên.
    removeMember: (name) => {
      if (!iAmAdmin) return warn('Chỉ Owner hoặc Admin được gỡ thành viên')
      if (name === user) return warn('Bạn không thể tự gỡ mình')
      const target = findMember(data, name)
      if (!target) return
      if (!canManage(target)) return warn('Admin không gỡ được Owner hoặc Admin khác')
      setData((d) => ({
        ...d,
        members: d.members.map((m) => {
          if (m.name !== name) return m
          const { [ws]: _gone, ...roles } = m.roles
          void _gone
          return { ...m, roles }
        }),
        boards: d.boards.map((b) => {
          if (b.workspaceId !== ws || !b.memberRoles[name]) return b
          const { [name]: _r, ...rest } = b.memberRoles
          void _r
          return { ...b, memberRoles: rest }
        }),
      }))
      notify(`Đã gỡ ${name} khỏi ${activeWs.name}`)
    },
  }
}
