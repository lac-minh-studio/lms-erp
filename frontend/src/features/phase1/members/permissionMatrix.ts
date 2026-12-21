// Ma trận RBAC theo BA mục 3 (RBAC-02 → RBAC-25). Thứ tự cột khớp tiêu đề bảng.
export type PermRow = { action: string; allow: boolean[]; note?: string }

// Cột: Owner, Admin, Member, Single-Board Guest.
export const workspacePermissions: PermRow[] = [
  { action: 'Xem workspace và danh sách thành viên', allow: [true, true, true, false] },
  { action: 'Sửa tên, mô tả workspace', allow: [true, true, false, false] },
  { action: 'Mời, gỡ Member', allow: [true, true, false, false] },
  { action: 'Mời Admin, đổi vai trò, gỡ Admin', allow: [true, false, false, false], note: 'Tối đa 5 Admin mỗi workspace' },
  { action: 'Xóa workspace', allow: [true, false, false, false] },
  { action: 'Tạo bảng', allow: [true, true, true, false], note: 'Người tạo là Board Admin của bảng đó' },
  { action: 'Thấy bảng riêng tư chưa được thêm vào', allow: [true, true, false, false], note: 'Owner/Admin là Board Admin trên mọi bảng' },
]

// Cột: Board Admin, Board Member, Board Viewer, Người xem Public.
export const boardPermissions: PermRow[] = [
  { action: 'Xem bảng, list, card', allow: [true, true, true, true], note: 'Bảng public: ai có link cũng xem, chỉ đọc' },
  { action: 'Tạo, sửa list và card (Phase 2)', allow: [true, true, false, false] },
  { action: 'Sửa tên, màu, chế độ hiển thị', allow: [true, false, false, false] },
  { action: 'Thêm, gỡ thành viên, đổi vai trò, mời khách', allow: [true, false, false, false], note: 'Khách chỉ là Board Member hoặc Viewer. Tối đa 5 Board Admin' },
  { action: 'Gỡ Owner/Admin workspace khỏi bảng', allow: [false, false, false, false] },
  { action: 'Tự rời bảng', allow: [true, true, true, false] },
  { action: 'Lưu trữ, khôi phục, xóa vĩnh viễn bảng', allow: [true, false, false, false] },
]
