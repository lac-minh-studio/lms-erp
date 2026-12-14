import { clearAll } from '../storage'
import type { ActionCtx, SessionActions } from '../types'

// Đăng nhập, đăng ký, đăng xuất do features/phase1/auth (AuthProvider) xử lý. Ở đây chỉ còn đặt lại dữ liệu mẫu.
export function sessionActions(_ctx: ActionCtx): SessionActions {
  void _ctx
  return {
    reset: () => {
      clearAll()
      location.reload()
    },
  }
}
