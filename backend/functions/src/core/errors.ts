import { HttpsError, type FunctionsErrorCode } from 'firebase-functions/v2/https'

// Mã lỗi nghiệp vụ theo BA. Client đọc details.errCode để hiện câu tiếng Việt.
export type ErrCode =
  | 'ERR_UNAUTHENTICATED'
  | 'ERR_ACCOUNT_LOCKED'
  | 'ERR_INVALID_INPUT'
  | 'ERR_FORBIDDEN'
  | 'ERR_NOT_FOUND'
  | 'ERR_ALREADY_MEMBER'
  | 'ERR_ADMIN_LIMIT'
  | 'ERR_BOARD_ADMIN_LIMIT'
  | 'ERR_WORKSPACE_SUSPENDED'
  | 'ERR_BOARD_ARCHIVED'

const status: Record<ErrCode, FunctionsErrorCode> = {
  ERR_UNAUTHENTICATED: 'unauthenticated',
  ERR_ACCOUNT_LOCKED: 'permission-denied',
  ERR_INVALID_INPUT: 'invalid-argument',
  ERR_FORBIDDEN: 'permission-denied',
  ERR_NOT_FOUND: 'not-found',
  ERR_ALREADY_MEMBER: 'already-exists',
  ERR_ADMIN_LIMIT: 'resource-exhausted',
  ERR_BOARD_ADMIN_LIMIT: 'resource-exhausted',
  ERR_WORKSPACE_SUSPENDED: 'failed-precondition',
  ERR_BOARD_ARCHIVED: 'failed-precondition',
}

export function fail(code: ErrCode, message: string): never {
  throw new HttpsError(status[code], message, { errCode: code })
}
