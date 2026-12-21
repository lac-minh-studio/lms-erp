import { FieldValue, db, now } from '../core/firebase'
import { callable } from '../core/callable'
import { requireUser } from '../core/context'
import { check, findUserByEmail, getBoardContext, getWsRole } from '../core/access'
import { fail } from '../core/errors'
import { emitPermissionUpdate, writeAudit } from '../core/events'
import { col } from '../core/paths'
import { canChangeBoardRole, canInviteBoard, canRemoveBoardMember, countBoardAdmins } from '../core/policy'
import type { BoardDoc } from '../core/types'
import { body, email, id, oneOf } from '../core/validate'

const BOARD_ROLES = ['board_admin', 'board_member', 'viewer'] as const

// SCR-BD-04: Board Admin thêm người vào bảng. Người ngoài workspace thành Single-Board Guest.
export const inviteBoardMember = callable(async (req) => {
  const me = await requireUser(req)
  const d = body(req.data)
  const boardId = id(d.boardId, 'boardId')
  const role = oneOf(d.role ?? 'board_member', 'role', BOARD_ROLES)
  const inviteeEmail = email(d.email)
  const { board, role: actor } = await getBoardContext(boardId, me.uid)

  const user = await findUserByEmail(inviteeEmail)
  if (!user) {
    // Chưa có tài khoản: chờ đăng ký, khi đó là Guest nên không nhận board_admin.
    check(canInviteBoard(actor, null, false, role, countBoardAdmins(board.memberRoles)))
    const pending = await col.boardInvites(boardId).where('email', '==', inviteeEmail).where('status', '==', 'pending').limit(1).get()
    if (!pending.empty) fail('ERR_ALREADY_MEMBER', 'Email này đã được mời, đang chờ đăng ký')
    await col.boardInvites(boardId).add({
      email: inviteeEmail,
      scope: 'board',
      workspaceId: board.workspaceId,
      boardId,
      role,
      status: 'pending',
      invitedBy: me.uid,
      createdAt: now(),
    })
    await writeAudit({ actorId: me.uid, action: 'board_member.invited', workspaceId: board.workspaceId, targetId: inviteeEmail, detail: { boardId, role } })
    return { status: 'pending' as const, email: inviteeEmail, role }
  }

  const targetWsRole = await getWsRole(board.workspaceId, user.uid)
  const isGuest = !targetWsRole
  await db.runTransaction(async (tx) => {
    const b = (await tx.get(col.board(boardId))).data() as BoardDoc
    check(canInviteBoard(actor, targetWsRole, !!b.memberRoles[user.uid], role, countBoardAdmins(b.memberRoles)))
    tx.update(col.board(boardId), {
      memberIds: FieldValue.arrayUnion(user.uid),
      [`memberRoles.${user.uid}`]: role,
      version: FieldValue.increment(1),
      updatedAt: now(),
    })
    tx.set(col.boardMember(boardId, user.uid), {
      boardId,
      workspaceId: board.workspaceId,
      userId: user.uid,
      role,
      isGuest,
      fullName: user.fullName,
      email: user.email,
      addedBy: me.uid,
      joinedAt: now(),
    })
  })

  await emitPermissionUpdate({ targetUserIds: [user.uid], workspaceId: board.workspaceId, boardId, action: 'MEMBER_ADDED', newRole: role })
  await writeAudit({ actorId: me.uid, action: 'board_member.added', workspaceId: board.workspaceId, targetId: user.uid, detail: { boardId, role, isGuest } })
  return { status: 'added' as const, userId: user.uid, fullName: user.fullName, email: user.email, role, isGuest }
})

// SCR-BD-04: đổi vai trò trên bảng. Không đụng Owner/Admin workspace (RBAC-09).
export const updateBoardMemberRole = callable(async (req) => {
  const me = await requireUser(req)
  const d = body(req.data)
  const boardId = id(d.boardId, 'boardId')
  const userId = id(d.userId, 'userId')
  const role = oneOf(d.role, 'role', BOARD_ROLES)
  const { board, role: actor } = await getBoardContext(boardId, me.uid)
  const targetWsRole = await getWsRole(board.workspaceId, userId)

  await db.runTransaction(async (tx) => {
    const b = (await tx.get(col.board(boardId))).data() as BoardDoc
    check(canChangeBoardRole(actor, targetWsRole, b.memberRoles[userId] ?? null, role, countBoardAdmins(b.memberRoles)))
    tx.update(col.board(boardId), { [`memberRoles.${userId}`]: role, version: FieldValue.increment(1), updatedAt: now() })
    tx.update(col.boardMember(boardId, userId), { role })
  })

  await emitPermissionUpdate({ targetUserIds: [userId], workspaceId: board.workspaceId, boardId, action: 'ROLE_CHANGED', newRole: role })
  await writeAudit({ actorId: me.uid, action: 'board_member.role_changed', workspaceId: board.workspaceId, targetId: userId, detail: { boardId, role } })
  return { userId, role }
})

// SCR-BD-04: gỡ khỏi bảng hoặc tự rời. Rules đọc memberRoles nên quyền mất ngay sau khi ghi.
export const removeBoardMember = callable(async (req) => {
  const me = await requireUser(req)
  const d = body(req.data)
  const boardId = id(d.boardId, 'boardId')
  const userId = id(d.userId, 'userId')
  const self = userId === me.uid
  const { board, role: actor } = await getBoardContext(boardId, me.uid)
  const targetWsRole = await getWsRole(board.workspaceId, userId)
  check(canRemoveBoardMember(actor, targetWsRole, board.memberRoles[userId] ?? null, self))

  const batch = db.batch()
  batch.update(col.board(boardId), {
    memberIds: FieldValue.arrayRemove(userId),
    [`memberRoles.${userId}`]: FieldValue.delete(),
    version: FieldValue.increment(1),
    updatedAt: now(),
  })
  batch.delete(col.boardMember(boardId, userId))
  await batch.commit()

  await emitPermissionUpdate({ targetUserIds: [userId], workspaceId: board.workspaceId, boardId, action: 'ACCESS_REVOKED' })
  await writeAudit({ actorId: me.uid, action: self ? 'board_member.left' : 'board_member.removed', workspaceId: board.workspaceId, targetId: userId, detail: { boardId } })
  return { userId }
})
