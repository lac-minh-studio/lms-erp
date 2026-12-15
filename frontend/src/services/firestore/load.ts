import type { Board, Data, Member, Workspace, WsRole } from '../../types/domain'
import type { BoardDoc, WithId, WsRoleDoc } from '../../types/firestore'
import { makeBoard } from '../../store/seed'
import { listBoards, listActiveBoards } from './boards'
import { listMyWorkspaces, listWorkspaceMembers } from './workspaces'

const roleFromDoc: Record<WsRoleDoc, WsRole> = { owner: 'Owner', admin: 'Admin', member: 'Member' }

/**
 * Đọc dữ liệu Phase 1 của người đăng nhập từ Firestore và đổi sang kiểu giao diện.
 * Giao diện định danh thành viên bằng tên hiển thị, nên memberRoles theo uid được đổi sang tên.
 */
export async function loadRemoteData(): Promise<Omit<Data, 'user' | 'logs'>> {
  const memberships = await listMyWorkspaces()
  const members = new Map<string, Member>()
  const nameOf = new Map<string, string>()
  const workspaces: Workspace[] = []
  const boards: Board[] = []

  for (const { workspace, role } of memberships) {
    workspaces.push({ id: workspace.id, name: workspace.name, desc: workspace.description ?? '', color: workspace.color ?? 'slate', createdBy: workspace.createdBy, status: 'active' })

    for (const m of await listWorkspaceMembers(workspace.id)) {
      nameOf.set(m.userId, m.fullName)
      const prev = members.get(m.userId) ?? { name: m.fullName, email: m.email.toLowerCase(), roles: {} }
      members.set(m.userId, { ...prev, roles: { ...prev.roles, [workspace.id]: roleFromDoc[m.role] } })
    }

    const wsAdmin = role === 'owner' || role === 'admin'
    const [active, archived] = await Promise.all([listActiveBoards(workspace.id, wsAdmin), listBoards(workspace.id, wsAdmin, 'archived')])
    ;[...active, ...archived].forEach((b) => boards.push(toBoard(b, nameOf)))
  }

  return { workspaces, boards, members: [...members.values()] }
}

function toBoard(b: WithId<BoardDoc>, nameOf: Map<string, string>): Board {
  const memberRoles: Board['memberRoles'] = {}
  Object.entries(b.memberRoles ?? {}).forEach(([uid, role]) => {
    const name = nameOf.get(uid)
    if (name) memberRoles[name] = role
  })
  const board = makeBoard(b.id, {
    workspaceId: b.workspaceId,
    name: b.name,
    desc: b.description ?? '',
    color: b.color,
    visibility: b.visibility === 'private' ? 'private' : 'workspace',
    template: 'basic',
    memberRoles,
  })
  return b.status === 'archived'
    ? { ...board, status: 'archived', archivedAt: b.archivedAt?.toDate().toISOString().slice(0, 10) }
    : board
}
