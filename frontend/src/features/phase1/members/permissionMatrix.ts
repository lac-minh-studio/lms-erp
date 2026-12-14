// Ma trận quyền Phase 1 theo BA final (RBAC): 2 cấp Workspace và Board. Thứ tự cột khớp với tiêu đề bảng.
export type PermRow = { action: string; allow: [boolean, boolean, boolean]; note?: string }

/** Cột: Owner, Admin, Member. */
export const workspacePermissions: PermRow[] = [
  { action: 'Xem workspace và danh sách thành viên', allow: [true, true, true] },
  { action: 'Tạo bảng', allow: [true, true, true], note: 'Người tạo là Board Admin của bảng đó' },
  { action: 'Mời thành viên, đổi Member thành Admin', allow: [true, true, false], note: 'Tối đa 5 Admin mỗi workspace' },
  { action: 'Hạ hoặc gỡ Admin', allow: [true, false, false], note: 'Admin không đụng được Owner và Admin khác' },
  { action: 'Quyền Board Admin trên mọi bảng, kể cả riêng tư', allow: [true, true, false] },
]

/** Cột: Board Admin, Board Member, Board Viewer. */
export const boardPermissions: PermRow[] = [
  { action: 'Xem bảng', allow: [true, true, true], note: 'Bảng riêng tư: chỉ người được thêm và Owner/Admin workspace' },
  { action: 'Tạo, sửa list và card (Phase 2)', allow: [true, true, false] },
  { action: 'Sửa tên, mô tả, màu, chế độ hiển thị của bảng', allow: [true, false, false] },
  { action: 'Gán vai trò trên bảng', allow: [true, false, false], note: 'Tối đa 5 Board Admin được gán riêng' },
  { action: 'Lưu trữ, khôi phục, xóa vĩnh viễn bảng', allow: [true, false, false], note: 'Xóa 2 bước: lưu trữ trước rồi mới xóa' },
]
