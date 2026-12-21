import { HttpsError, onCall, type CallableRequest } from 'firebase-functions/v2/https'
import { logger } from 'firebase-functions'

// Bật khi mentor đã đăng ký App Check. Để false trên Emulator.
const ENFORCE_APP_CHECK = process.env.ENFORCE_APP_CHECK === 'true'

// Lỗi nghiệp vụ trả nguyên cho client, lỗi khác chỉ ghi log.
export function callable<Res>(handler: (req: CallableRequest) => Promise<Res>) {
  return onCall({ enforceAppCheck: ENFORCE_APP_CHECK }, async (req) => {
    try {
      return await handler(req)
    } catch (err) {
      if (err instanceof HttpsError) throw err
      logger.error('Callable lỗi không mong đợi', err)
      throw new HttpsError('internal', 'Có lỗi phía máy chủ, hãy thử lại sau')
    }
  })
}
