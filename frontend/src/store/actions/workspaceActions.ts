import { uid } from '../../shared/lib/id'
import { LIMITS, isWsActive, roleIn, workspacesOf } from '../access'
import type { ActionCtx, WorkspaceActions } from '../types'

/** Giới hạn độ dài: tên 2–100 ký tự theo BA (SCR-WS-03 mục 2.3.3), mô tả tối đa 500 ký tự. */
export const WS_LIMITS = { nameMin: 2, name: 100, desc: 500 } as const

/** Câu lỗi tên workspace đúng theo BA. */
export const WS_NAME_ERROR = `Tên Workspace phải từ ${WS_LIMITS.nameMin}–${WS_LIMITS.name} ký tự`

const today = () => new Date().toISOString().slice(0, 10)

export function workspaceActions(ctx: ActionCtx): WorkspaceActions {
  const { data, setData, setUi, notify, warn, user, sync } = ctx
  const mine = workspacesOf(data, user)

  // Kiểm tra tên dùng chung cho tạo mới và sửa. exceptId bỏ qua chính workspace đang sửa.
  const checkName = (raw: string, exceptId?: string): string | null => {
    const n = raw.trim()
    if (n.length < WS_LIMITS.nameMin || n.length > WS_LIMITS.name) {
      warn(WS_NAME_ERROR)
      return null
    }
    if (mine.some((w) => w.id !== exceptId && w.name.toLowerCase() === n.toLowerCase())) {
      warn('Bạn đã có workspace trùng tên')
      return null
    }
    return n
  }

  return {
    setWs: (id) => {
      if (!mine.some((w) => w.id === id)) return
      setUi((u) => (u.ws === id ? u : { ...u, ws: id }))
    },

    // Người tạo thành Owner của workspace mới (CF1). Mỗi người sở hữu tối đa 5 workspace đang hoạt động.
    createWorkspace: (name, desc, color) => {
      const n = checkName(name)
      if (!n) return null
      const me = data.members.find((m) => m.name === user)
      const ownedCount = me ? Object.entries(me.roles).filter(([wsId, r]) => r === 'Owner' && isWsActive(data, wsId)).length : 0
      if (ownedCount >= LIMITS.workspacesPerUser) {
        warn(`Mỗi tài khoản sở hữu tối đa ${LIMITS.workspacesPerUser} workspace`)
        return null
      }
      const id = uid('ws')
      const description = desc.trim().slice(0, WS_LIMITS.desc)
      setData((d) => ({
        ...d,
        workspaces: [...d.workspaces, { id, name: n, desc: description, color, createdBy: user, status: 'active' }],
        members: d.members.map((m) => (m.name === user ? { ...m, roles: { ...m.roles, [id]: 'Owner' } } : m)),
      }))
      setUi((u) => ({ ...u, ws: id }))
      notify(`Đã tạo workspace “${n}”. Bạn là Owner.`)
      sync(
        (api) => api.createWorkspaceDoc(id, { name: n, description, color }),
        () =>
          setData((d) => ({
            ...d,
            workspaces: d.workspaces.filter((w) => w.id !== id),
            members: d.members.map((m) => {
              const { [id]: _drop, ...roles } = m.roles
              void _drop
              return { ...m, roles }
            }),
          })),
      )
      return id
    },

    // SCR-WS-03: Owner và Admin sửa tên, mô tả. Member chỉ xem.
    updateWorkspace: (id, patch) => {
      const ws = data.workspaces.find((w) => w.id === id)
      if (!ws || !isWsActive(data, id)) {
        warn('Workspace không còn tồn tại')
        return false
      }
      const r = roleIn(data, user, id)
      if (r !== 'Owner' && r !== 'Admin') {
        warn('Chỉ Owner hoặc Admin được sửa thông tin workspace')
        return false
      }
      const n = checkName(patch.name, id)
      if (!n) return false
      const desc = patch.desc.trim()
      if (desc.length > WS_LIMITS.desc) {
        warn(`Mô tả tối đa ${WS_LIMITS.desc} ký tự`)
        return false
      }
      if (n === ws.name && desc === ws.desc) return true

      setData((d) => ({ ...d, workspaces: d.workspaces.map((w) => (w.id === id ? { ...w, name: n, desc } : w)) }))
      notify('Đã lưu thông tin workspace')
      sync(
        (api) => api.updateWorkspaceDoc(id, { name: n, description: desc }),
        () => setData((d) => ({ ...d, workspaces: d.workspaces.map((w) => (w.id === id ? { ...w, name: ws.name, desc: ws.desc } : w)) })),
      )
      return true
    },

    // SCR-WS-03: chỉ Owner xóa, phải gõ lại đúng tên. Xóa mềm: workspace chuyển archived,
    // mọi bảng đang hoạt động bị lưu trữ, thành viên không vào được nữa. Dữ liệu vẫn còn để dọn bằng Cloud Function sau.
    deleteWorkspace: (id, confirmName) => {
      const ws = data.workspaces.find((w) => w.id === id)
      if (!ws || !isWsActive(data, id)) {
        warn('Workspace không còn tồn tại')
        return false
      }
      if (roleIn(data, user, id) !== 'Owner') {
        warn('Chỉ Owner được xóa workspace')
        return false
      }
      if (confirmName.trim() !== ws.name) {
        warn('Tên nhập lại không khớp tên workspace')
        return false
      }

      const day = today()
      const affected = data.boards.filter((b) => b.workspaceId === id && b.status === 'active').map((b) => b.id)
      setData((d) => ({
        ...d,
        workspaces: d.workspaces.map((w) => (w.id === id ? { ...w, status: 'archived', deletedAt: day } : w)),
        boards: d.boards.map((b) => (affected.includes(b.id) ? { ...b, status: 'archived', archivedAt: day } : b)),
      }))
      // Chuyển sang workspace khác còn lại. Không còn workspace nào thì Shell mở form tạo mới.
      const next = mine.find((w) => w.id !== id)
      setUi((u) => ({ ...u, ws: next?.id ?? '' }))
      notify(affected.length ? `Đã xóa workspace “${ws.name}” và lưu trữ ${affected.length} bảng` : `Đã xóa workspace “${ws.name}”`)
      sync(
        (api) => api.deleteWorkspaceDoc(id),
        () => {
          setData((d) => ({
            ...d,
            workspaces: d.workspaces.map((w) => (w.id === id ? { ...w, status: 'active', deletedAt: undefined } : w)),
            boards: d.boards.map((b) => (affected.includes(b.id) ? { ...b, status: 'active', archivedAt: undefined } : b)),
          }))
          setUi((u) => ({ ...u, ws: id }))
        },
      )
      return true
    },
  }
}
