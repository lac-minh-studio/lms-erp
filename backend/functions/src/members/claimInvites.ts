import { FieldValue, db, now } from '../core/firebase'
import { callable } from '../core/callable'
import { requireUser } from '../core/context'
import { getWsRole } from '../core/access'
import { emitPermissionUpdate } from '../core/events'
import { col } from '../core/paths'
import type { BoardDoc, BoardRole, InviteDoc, WsRole } from '../core/types'

// Gọi sau khi đăng nhập: nhận mọi lời mời đang chờ theo email của tài khoản.
export const claimInvites = callable(async (req) => {
  const me = await requireUser(req)
  const pending = await db.collectionGroup('invites').where('email', '==', me.email).where('status', '==', 'pending').get()
  let joined = 0

  for (const doc of pending.docs) {
    const inv = doc.data() as InviteDoc
    const ws = await col.workspace(inv.workspaceId).get()
    if (!ws.exists || ws.get('status') !== 'active') {
      await doc.ref.update({ status: 'accepted', acceptedAt: now(), note: 'workspace không còn hoạt động' })
      continue
    }

    if (inv.scope === 'workspace') {
      if (!(await getWsRole(inv.workspaceId, me.uid))) {
        await col.wsMember(inv.workspaceId, me.uid).set({ workspaceId: inv.workspaceId, userId: me.uid, role: inv.role as WsRole, invitedBy: inv.invitedBy, joinedAt: now() })
        joined++
      }
    } else if (inv.boardId) {
      const boardId = inv.boardId
      const isGuest = !(await getWsRole(inv.workspaceId, me.uid))
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(col.board(boardId))
        const b = snap.data() as BoardDoc | undefined
        if (!b || b.status !== 'active' || b.memberRoles[me.uid]) return
        const role: BoardRole = isGuest && inv.role === 'board_admin' ? 'board_member' : (inv.role as BoardRole)
        tx.update(col.board(boardId), { memberIds: FieldValue.arrayUnion(me.uid), [`memberRoles.${me.uid}`]: role, version: FieldValue.increment(1), updatedAt: now() })
        tx.set(col.boardMember(boardId, me.uid), {
          boardId,
          workspaceId: inv.workspaceId,
          userId: me.uid,
          role,
          isGuest,
          fullName: me.user.fullName,
          email: me.email,
          addedBy: inv.invitedBy,
          joinedAt: now(),
        })
      })
      joined++
    }
    await doc.ref.update({ status: 'accepted', acceptedAt: now(), acceptedBy: me.uid })
    await emitPermissionUpdate({ targetUserIds: [me.uid], workspaceId: inv.workspaceId, boardId: inv.boardId, action: 'MEMBER_ADDED', newRole: inv.role })
  }
  return { joined }
})
