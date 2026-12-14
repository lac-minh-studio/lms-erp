/** Người đăng nhập, tối thiểu đủ để định danh thành viên (uid) và hiển thị tên. */
export type AuthUser = { uid: string; email: string; fullName: string }

export type RegisterInput = { fullName: string; email: string; password: string }

/** Lỗi đăng nhập, đăng ký có mã để chọn câu thông báo tiếng Việt theo BA. */
export class AuthError extends Error {
  constructor(
    public code: 'EMAIL_EXISTS' | 'INVALID_CREDENTIAL' | 'USER_DISABLED' | 'WEAK_PASSWORD' | 'NETWORK' | 'UNKNOWN',
    message: string,
  ) {
    super(message)
  }
}

/**
 * Hợp đồng chung cho lớp đăng nhập. Có 2 bản:
 * mockAuth lưu tài khoản trong localStorage để chạy ngay khi chưa có config,
 * firebaseAuth dùng Firebase Auth thật (hoặc Emulator).
 */
export interface AuthService {
  readonly mode: 'mock' | 'firebase'
  /** Nghe thay đổi đăng nhập. Gọi ngay một lần với trạng thái hiện tại, kể cả sau khi tải lại trang. */
  onChange(cb: (user: AuthUser | null) => void): () => void
  register(input: RegisterInput): Promise<AuthUser>
  login(email: string, password: string): Promise<AuthUser>
  logout(): Promise<void>
}
