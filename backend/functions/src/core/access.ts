import { fail } from './errors'
import { col } from './paths'
import { effectiveBoardRole } from './policy'
import type { Denied } from './policy'
import type { BoardDoc, BoardRole, WorkspaceDoc, WsRole } from './types'

export function check(denied: Denied | null) {
  if (denied) fail(denied.code, denied.message)
}

export async function getWsRole(wsId: string, uid: string): Promise<WsRole | null> {
  const m = await col.wsMember(wsId, uid).get()
  return m.exists ? (m.get('role') as WsRole) : null
}

export async function getActiveWorkspace(wsId: string) {
  const snap = await col.workspace(wsId).get()
  if (!snap.exists) fail('ERR_NOT_FOUND', 'Không tìm thấy workspace')
  const ws = { id: snap.id, ...(snap.data() as WorkspaceDoc) }
  if (ws.status !== 'active') fail('ERR_WORKSPACE_SUSPENDED', 'Workspace không còn hoạt động')
  return ws
}

export async function getBoardContext(boardId: string, uid: string) {
  const snap = await col.board(boardId).get()
  if (!snap.exists) fail('ERR_NOT_FOUND', 'Không tìm thấy bảng')
  const board = { id: snap.id, ...(snap.data() as BoardDoc) }
  await getActiveWorkspace(board.workspaceId)
  if (board.status !== 'active') fail('ERR_BOARD_ARCHIVED', 'Bảng đã lưu trữ, chỉ xem được')
  const wsRole = await getWsRole(board.workspaceId, uid)
  const role: BoardRole | null = effectiveBoardRole(wsRole, board.memberRoles[uid] ?? null, board.visibility)
  return { board, wsRole, role }
}

export async function findUserByEmail(email: string) {
  const snap = await col.users().where('email', '==', email).limit(1).get()
  if (snap.empty) return null
  const d = snap.docs[0]
  return { uid: d.id, email: d.get('email') as string, fullName: d.get('fullName') as string }
}
