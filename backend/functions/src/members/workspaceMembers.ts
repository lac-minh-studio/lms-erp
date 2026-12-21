import { FieldValue, db, now } from '../core/firebase'
import { callable } from '../core/callable'
import { requireUser } from '../core/context'
import { check, findUserByEmail, getActiveWorkspace, getWsRole } from '../core/access'
import { fail } from '../core/errors'
import { emitPermissionUpdate, writeAudit } from '../core/events'
import { col } from '../core/paths'
import { canChangeWorkspaceRole, canInviteWorkspace, canRemoveWorkspaceMember } from '../core/policy'
import { body, email, id, oneOf } from '../core/validate'

const WS_ROLES = ['admin', 'member'] as const

async function countAdmins(wsId: string) {
  const snap = await col.wsMembers(wsId).where('role', '==', 'admin').count().get()
  return snap.data().count
}

// SCR-WS-04: mời bằng email. Có tài khoản thì thêm ngay, chưa có thì tạo lời mời chờ đăng ký.
export const inviteWorkspaceMember = callable(async (req) => {
  const me = await requireUser(req)
  const d = body(req.data)
  const workspaceId = id(d.workspaceId, 'workspaceId')
  const role = oneOf(d.role ?? 'member', 'role', WS_ROLES)
  const inviteeEmail = email(d.email)

  await getActiveWorkspace(workspaceId)
  check(canInviteWorkspace(await getWsRole(workspaceId, me.uid), role, await countAdmins(workspaceId)))

  const user = await findUserByEmail(inviteeEmail)
  if (!user) {
    const pending = await col.wsInvites(workspaceId).where('email', '==', inviteeEmail).where('status', '==', 'pending').limit(1).get()
    if (!pending.empty) fail('ERR_ALREADY_MEMBER', 'Email này đã được mời, đang chờ đăng ký')
    await col.wsInvites(workspaceId).add({
      email: inviteeEmail,
      scope: 'workspace',
      workspaceId,
      boardId: null,
      role,
      status: 'pending',
      invitedBy: me.uid,
      createdAt: now(),
    })
    await writeAudit({ actorId: me.uid, action: 'member.invited', workspaceId, targetId: inviteeEmail, detail: { role } })
    return { status: 'pending' as const, email: inviteeEmail, role }
  }

  if (await getWsRole(workspaceId, user.uid)) fail('ERR_ALREADY_MEMBER', 'Người này đã là thành viên Workspace.')
  // Guest của bảng trong workspace này trở thành thành viên workspace, không còn là Guest.
  const guestBoards = await col.boards().where('workspaceId', '==', workspaceId).where('memberIds', 'array-contains', user.uid).get()
  const batch = db.batch()
  batch.set(col.wsMember(workspaceId, user.uid), { workspaceId, userId: user.uid, role, invitedBy: me.uid, joinedAt: now() })
  guestBoards.docs.forEach((b) => batch.update(col.boardMember(b.id, user.uid), { isGuest: false }))
  await batch.commit()

  await emitPermissionUpdate({ targetUserIds: [user.uid], workspaceId, action: 'MEMBER_ADDED', newRole: role })
  await writeAudit({ actorId: me.uid, action: 'member.added', workspaceId, targetId: user.uid, detail: { role } })
  return { status: 'added' as const, userId: user.uid, fullName: user.fullName, email: user.email, role }
})

// SCR-WS-04: đổi Member và Admin, chỉ Owner.
export const updateWorkspaceMemberRole = callable(async (req) => {
  const me = await requireUser(req)
  const d = body(req.data)
  const workspaceId = id(d.workspaceId, 'workspaceId')
  const userId = id(d.userId, 'userId')
  const role = oneOf(d.role, 'role', WS_ROLES)

  await getActiveWorkspace(workspaceId)
  const [actor, target, admins] = await Promise.all([getWsRole(workspaceId, me.uid), getWsRole(workspaceId, userId), countAdmins(workspaceId)])
  check(canChangeWorkspaceRole(actor, target, role, admins, userId === me.uid))
  if (target === role) return { userId, role }

  await col.wsMember(workspaceId, userId).update({ role })
  await emitPermissionUpdate({ targetUserIds: [userId], workspaceId, action: 'ROLE_CHANGED', newRole: role })
  await writeAudit({ actorId: me.uid, action: 'member.role_changed', workspaceId, targetId: userId, detail: { from: target, to: role } })
  return { userId, role }
})

// SCR-WS-04: gỡ khỏi workspace hoặc tự rời. Gỡ luôn khỏi mọi bảng của workspace để thu hồi quyền ngay.
export const removeWorkspaceMember = callable(async (req) => {
  const me = await requireUser(req)
  const d = body(req.data)
  const workspaceId = id(d.workspaceId, 'workspaceId')
  const userId = id(d.userId, 'userId')
  const self = userId === me.uid

  await getActiveWorkspace(workspaceId)
  const [actor, target] = await Promise.all([getWsRole(workspaceId, me.uid), getWsRole(workspaceId, userId)])
  check(canRemoveWorkspaceMember(actor, target, self))

  const boards = await col.boards().where('workspaceId', '==', workspaceId).where('memberIds', 'array-contains', userId).get()
  const batch = db.batch()
  batch.delete(col.wsMember(workspaceId, userId))
  boards.docs.forEach((b) => {
    batch.update(b.ref, {
      memberIds: FieldValue.arrayRemove(userId),
      [`memberRoles.${userId}`]: FieldValue.delete(),
      version: FieldValue.increment(1),
      updatedAt: now(),
    })
    batch.delete(col.boardMember(b.id, userId))
  })
  await batch.commit()

  await emitPermissionUpdate({ targetUserIds: [userId], workspaceId, action: 'ACCESS_REVOKED' })
  await writeAudit({ actorId: me.uid, action: self ? 'member.left' : 'member.removed', workspaceId, targetId: userId, detail: { boards: boards.size } })
  return { userId, removedFromBoards: boards.size }
})
