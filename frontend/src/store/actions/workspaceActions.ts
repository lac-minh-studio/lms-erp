import { uid } from '../../shared/lib/id'
import { LIMITS, workspacesOf } from '../access'
import type { ActionCtx, WorkspaceActions } from '../types'

export function workspaceActions(ctx: ActionCtx): WorkspaceActions {
  const { data, setData, setUi, notify, warn, user } = ctx
  const mine = workspacesOf(data, user)

  return {
    setWs: (id) => {
      if (!mine.some((w) => w.id === id)) return
      setUi((u) => (u.ws === id ? u : { ...u, ws: id }))
    },

    // Người tạo thành Owner của workspace mới (CF1). Mỗi người sở hữu tối đa 5 workspace.
    createWorkspace: (name, desc, color) => {
      const n = name.trim()
      if (!n) {
        warn('Tên workspace không được để trống')
        return null
      }
      if (mine.some((w) => w.name.toLowerCase() === n.toLowerCase())) {
        warn('Bạn đã có workspace trùng tên')
        return null
      }
      const owned = data.members.find((m) => m.name === user)
      const ownedCount = owned ? Object.values(owned.roles).filter((r) => r === 'Owner').length : 0
      if (ownedCount >= LIMITS.workspacesPerUser) {
        warn(`Mỗi tài khoản sở hữu tối đa ${LIMITS.workspacesPerUser} workspace`)
        return null
      }
      const id = uid('ws')
      setData((d) => ({
        ...d,
        workspaces: [...d.workspaces, { id, name: n, desc: desc.trim(), color, createdBy: user }],
        members: d.members.map((m) => (m.name === user ? { ...m, roles: { ...m.roles, [id]: 'Owner' } } : m)),
      }))
      setUi((u) => ({ ...u, ws: id }))
      notify(`Đã tạo workspace “${n}”. Bạn là Owner.`)
      return id
    },
  }
}
