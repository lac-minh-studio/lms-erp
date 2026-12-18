# Trello Clone · Phase 1

Phase 1 theo thẻ của mentor Lương Thanh Huy: đăng ký, đăng nhập email, phân quyền 2 cấp, danh sách bảng và tạo, sửa, lưu trữ bảng.

## Cấu trúc repo

| Thư mục | Nội dung | Hướng dẫn |
|---|---|---|
| `frontend/` | Ứng dụng web Vite + React + TypeScript, deploy Vercel | [frontend/README.md](frontend/README.md) |
| `backend/` | Firebase: Security Rules, index Firestore, cấu hình Emulator | [backend/README.md](backend/README.md) |
| `docs/` | Schema 4 collection, đối chiếu checklist | [docs/schema.md](docs/schema.md) |

Frontend gọi Firebase SDK trực tiếp (Auth, Firestore). Backend Phase 1 chưa có Cloud Functions: quyền được chặn bằng Security Rules trong `backend/firestore.rules`.

## Chạy nhanh

```sh
cd frontend
pnpm install
cp .env.example .env.local
pnpm dev
```

Mặc định chạy chế độ mock, không cần Firebase. Tài khoản mẫu hiện ở trang đăng nhập, mật khẩu chung `Demo@1234`.

## Khi có config Firebase

1. Điền `VITE_FIREBASE_*` trong `frontend/.env.local`, đặt `VITE_AUTH_MODE=firebase`.
2. Deploy Rules và index: `cd backend && pnpm deploy:rules --project <project-id>`.
3. Đăng ký một tài khoản, kiểm tra Firestore Console có `users/{uid}`.

## Phạm vi Phase 1

| Hạng mục | Trạng thái |
|---|---|
| Đăng ký SCR-AUTH-01, đăng nhập SCR-AUTH-03, đăng xuất, giữ phiên, Route Guard | Xong |
| Tự tạo `users/{uid}` khi đăng ký | Xong (chế độ firebase, chờ config để chạy thật) |
| Phân quyền Workspace (Owner, Admin, Member) và Board (Board Admin, Board Member, Board Viewer) | Xong |
| Bảng: danh sách, tạo, sửa, lưu trữ, khôi phục, xóa 2 bước; khung SCR-BD-03 | Xong |
| Bảng đã lưu trữ SCR-BD-05: đổi tên nhanh trên header, lưu trữ, khôi phục, xóa vĩnh viễn có xác nhận | Xong |
| Cài đặt workspace SCR-WS-03: sửa tên, mô tả; xóa có xác nhận, lưu trữ bảng trực thuộc | Xong |
| Security Rules cho 4 collection | Đã viết, chờ chạy thử trên Emulator hoặc project thật |
| Đọc ghi workspace, bảng trên Firestore | Đã viết hàm, chờ config để chạy thật |
