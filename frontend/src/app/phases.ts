// Bật tắt tính năng theo phase bàn giao. Code Phase 2 vẫn giữ trong features/phase2, chỉ ẩn khỏi giao diện.
// Đổi VITE_PHASE=2 trong .env.local để mở lại toàn bộ.

const current = Number(import.meta.env.VITE_PHASE ?? '1') || 1

export const phase = {
  current,
  /** SCR-BD-03 đầy đủ: cột, card, kéo thả. Phase 1 chỉ dựng khung rỗng. */
  boardDetail: current >= 2,
  /** Ngăn chi tiết card (SCR-CD-01). */
  cards: current >= 2,
  /** Chuông thông báo (SCR-NTF-01). */
  notifications: current >= 2,
  /** Tìm kiếm ⌘K. */
  search: current >= 2,
  /** Đăng nhập Google, quên mật khẩu, OTP (SCR-AUTH-02, 04, 05, 06). */
  extraAuth: current >= 2,
} as const
