import { logger } from 'firebase-functions'
import { db, now, afterMs } from './firebase'
import { LIMITS } from './limits'
import { col } from './paths'
import type { BoardRole, PermissionAction, WsRole } from './types'

// PERMISSION_UPDATED (RBAC-10): client nghe để tải lại quyền và đóng màn không còn quyền ngay.
export async function emitPermissionUpdate(input: {
  targetUserIds: string[]
  workspaceId: string
  boardId?: string | null
  action: PermissionAction
  newRole?: WsRole | BoardRole | null
}) {
  const ids = [...new Set(input.targetUserIds)]
  try {
    for (let i = 0; i < ids.length; i += LIMITS.batchSize) {
      const batch = db.batch()
      ids.slice(i, i + LIMITS.batchSize).forEach((targetUserId) =>
        batch.set(col.permissionUpdates().doc(), {
          eventType: 'PERMISSION_UPDATED',
          targetUserId,
          workspaceId: input.workspaceId,
          boardId: input.boardId ?? null,
          action: input.action,
          newRole: input.newRole ?? null,
          createdAt: now(),
          expireAt: afterMs(LIMITS.permissionUpdateDays * 86_400_000),
        }),
      )
      await batch.commit()
    }
  } catch (err) {
    // Quyền đã ghi xong, event lỗi chỉ làm giao diện chậm cập nhật.
    logger.error('emitPermissionUpdate lỗi', err)
  }
}

export function writeAudit(input: { actorId: string; action: string; workspaceId: string; targetId: string; detail?: Record<string, unknown> }) {
  return col.auditLogs().add({ ...input, detail: input.detail ?? {}, createdAt: now() })
}
