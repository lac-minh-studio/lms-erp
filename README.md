# Trello Clone · Phase 1

Phase 1 theo thẻ của mentor Lương Thanh Huy: đăng ký, đăng nhập email, phân quyền 2 cấp, danh sách bảng và tạo, sửa, lưu trữ bảng. Giao diện dùng lại toàn bộ bản demo Vite đã duyệt ngày 3/12, tách tính năng theo phase.

## Chạy

Cần Node.js 20 trở lên và pnpm.

```sh
pnpm install
cp .env.example .env.local
pnpm dev
```

Mặc định chạy chế độ mock: tài khoản và dữ liệu lưu trong trình duyệt, không cần Firebase. Tài khoản mẫu hiện ở trang đăng nhập, mật khẩu chung `Demo@1234`.

## Khi có config Firebase

1. Điền các biến `VITE_FIREBASE_*` trong `.env.local` theo config mentor gửi.
2. Đặt `VITE_AUTH_MODE=firebase`.
3. Deploy Rules: `firebase deploy --only firestore --config firebase/firebase.json --project <project-id>`.
4. Đăng ký một tài khoản, kiểm tra trên Firestore Console có document `users/{uid}`.

Chạy thử trên Emulator thay vì project thật (cần Java 21 và Firebase CLI): `pnpm emulators`, đặt `VITE_FIREBASE_EMULATOR=true` và `VITE_AUTH_MODE=firebase`.

## Cấu trúc

```
.env.example              Biến môi trường mẫu
docs/schema.md            Schema 4 collection, đối chiếu checklist của mentor
firebase/                 firebase.json, Security Rules, index cho Phase 1
src/
├── app/
│   ├── phases.ts         Bật tắt tính năng theo phase (VITE_PHASE)
│   ├── router.ts         Route theo hash, gồm /auth/login và /auth/register
│   └── layout/           Shell (Route Guard), Sidebar, Topbar, WorkspaceSwitcher
├── features/
│   ├── phase1/           Đang bàn giao
│   │   ├── auth/         SCR-AUTH-01 Đăng ký, SCR-AUTH-03 Đăng nhập, AuthProvider, kiểm tra dữ liệu
│   │   ├── workspaces/   Danh sách workspace, tạo workspace
│   │   ├── dashboard/    Tổng quan workspace
│   │   ├── members/      Thành viên, mời, ma trận quyền 2 cấp
│   │   ├── boards/       SCR-BD-01 danh sách, SCR-BD-02 tạo, cài đặt bảng, khung SCR-BD-03
│   │   └── account/      Menu tài khoản, đăng xuất
│   └── phase2/           Đã có code, đang ẩn
│       ├── board/        Kanban: cột, card, kéo thả
│       ├── card/         Ngăn chi tiết card
│       ├── notifications/
│       └── search/
├── services/
│   ├── firebase.ts       Khởi tạo Firebase SDK từ biến môi trường, nối Emulator
│   ├── auth/             mockAuth và firebaseAuth cùng một hợp đồng AuthService
│   └── data/             Lớp dữ liệu (localStorage, chờ nối Firestore)
├── store/                Trạng thái, quyền (access.ts), action theo nhóm
├── types/
│   ├── firestore.ts      Kiểu document 4 collection theo BA
│   └── domain.ts         Kiểu dữ liệu giao diện
└── shared/, styles/
```

## Phạm vi Phase 1

| Hạng mục | Trạng thái |
|---|---|
| SCR-AUTH-01 Đăng ký: họ tên 2–100 ký tự, email, mật khẩu 8 ký tự có hoa, thường, số, ký tự đặc biệt, nhập lại khớp | Xong |
| Tự tạo `users/{uid}` khi đăng ký | Xong (chế độ firebase) |
| SCR-AUTH-03 Đăng nhập email, báo "Email hoặc mật khẩu không đúng" không phân biệt ô sai | Xong |
| Giữ đăng nhập khi tải lại trang, đăng xuất | Xong |
| Route Guard: chưa đăng nhập thì về `/auth/login`, đăng nhập xong quay lại trang định vào | Xong |
| Người mới chưa có workspace: mở form tạo workspace (SCR-WS-01) | Xong |
| Phân quyền Workspace: Owner, Admin, Member | Xong |
| Phân quyền Board: Board Admin, Board Member, Board Viewer | Xong |
| Bảng: danh sách, tạo, sửa, lưu trữ, khôi phục, xóa 2 bước | Xong |
| SCR-BD-03: khung rỗng | Xong |
| Đọc ghi workspace, bảng trên Firestore | Chờ config |

Phase 2 (đang ẩn): Google, OTP, quên mật khẩu, Kanban đầy đủ, card, thông báo, tìm kiếm. Mở bằng `VITE_PHASE=2`.
