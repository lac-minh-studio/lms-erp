import type { Board, Data, Member, Workspace, WsRole } from '../../types/domain'
import type { BoardDoc, WithId, WsRoleDoc } from '../../types/firestore'
import { makeBoard } from '../../store/seed'
import { listBoardMembers, listBoards, listActiveBoards, listMyBoards } from './boards'
import { listMyWorkspaces, listWorkspaceMembers } from './workspaces'

const roleFromDoc: Record<WsRoleDoc, WsRole> = { owner: 'Owner', admin: 'Admin', member: 'Member' }

// Tải workspace, thành viên, bảng (kể cả bảng là khách) và đổi memberRoles từ uid sang tên.
export async function loadRemoteData(): Promise<Omit<Data, 'user' | 'logs'>> {
  const memberships = await listMyWorkspaces()
  const members = new Map<string, Member>()
  const workspaces: Workspace[] = []
  const docs = new Map<string, WithId<BoardDoc>>()

  const addPerson = (uid: string, fullName: string, email: string) => {
    if (!members.has(uid)) members.set(uid, { uid, name: fullName || email, email: email.toLowerCase(), roles: {} })
    return members.get(uid)!
  }

  for (const { workspace, role } of memberships) {
    workspaces.push({ id: workspace.id, name: workspace.name, desc: workspace.description ?? '', color: workspace.color ?? 'slate', createdBy: workspace.createdBy, status: 'active' })
    for (const m of await listWorkspaceMembers(workspace.id)) {
      const person = addPerson(m.userId, m.fullName, m.email)
      person.roles = { ...person.roles, [workspace.id]: roleFromDoc[m.role] }
    }
    const wsAdmin = role === 'owner' || role === 'admin'
    const [active, archived] = await Promise.all([listActiveBoards(workspace.id, wsAdmin), listBoards(workspace.id, wsAdmin, 'archived')])
    ;[...active, ...archived].forEach((b) => docs.set(b.id, b))
  }
  ;(await listMyBoards()).filter((b) => b.status === 'active').forEach((b) => docs.set(b.id, b))

  // Tên của Guest và người được thêm lấy từ boards/{id}/members.
  for (const b of docs.values()) {
    if (Object.keys(b.memberRoles ?? {}).some((uid) => !members.has(uid))) {
      for (const m of await listBoardMembers(b.id).catch(() => [])) addPerson(m.userId, m.fullName, m.email)
    }
  }

  const nameOf = (uid: string) => members.get(uid)?.name
  return { workspaces, boards: [...docs.values()].map((b) => toBoard(b, nameOf)), members: [...members.values()] }
}

function toBoard(b: WithId<BoardDoc>, nameOf: (uid: string) => string | undefined): Board {
  const memberRoles: Board['memberRoles'] = {}
  Object.entries(b.memberRoles ?? {}).forEach(([uid, role]) => {
    const name = nameOf(uid)
    if (name) memberRoles[name] = role
  })
  const board = makeBoard(b.id, {
    workspaceId: b.workspaceId,
    name: b.name,
    desc: b.description ?? '',
    color: b.color,
    visibility: b.visibility,
    template: 'basic',
    memberRoles,
  })
  return b.status === 'archived' ? { ...board, status: 'archived', archivedAt: b.archivedAt?.toDate().toISOString().slice(0, 10) } : board
}
