# Frontend · Trello Clone Phase 1

Vite + React 18 + TypeScript. Giao diện dùng lại bản demo đã duyệt ngày 3/12, tách tính năng theo phase.

## Lệnh

```sh
pnpm install
cp .env.example .env.local
pnpm dev          # chạy local
pnpm typecheck    # kiểm tra kiểu
pnpm build        # bản production vào dist/
```

## Biến môi trường

Xem `.env.example`. Ba biến chính:

| Biến | Giá trị | Ý nghĩa |
|---|---|---|
| `VITE_AUTH_MODE` | `mock` (mặc định), `firebase` | mock lưu tài khoản trong trình duyệt. firebase dùng Firebase Auth, SDK chỉ tải ở chế độ này |
| `VITE_DATA_SOURCE` | `local` (mặc định), `firestore` | Nơi lưu workspace và bảng. `firestore` cần `VITE_AUTH_MODE=firebase` |
| `VITE_PHASE` | `1` (mặc định), `2` | Phase 1 ẩn Kanban, card, thông báo, tìm kiếm |

## Ghi Firestore

Action trong `store/actions` đổi giao diện trước, rồi gọi `ctx.sync(...)` để ghi lên Firestore. Ghi lỗi thì hoàn tác và hiện toast đỏ. Chế độ `local` bỏ qua bước ghi. Sau khi đăng nhập ở chế độ `firestore`, app đọc lại workspace, thành viên, bảng bằng `loadRemoteData`.

| Thao tác | Hàm Firestore |
|---|---|
| Tạo workspace | `createWorkspaceDoc`: workspace + members/{uid} role owner, cùng batch |
| Sửa tên, mô tả (SCR-WS-03) | `updateWorkspaceDoc` |
| Xóa workspace (SCR-WS-03) | `deleteWorkspaceDoc`: lưu trữ mọi bảng đang hoạt động, rồi workspace `status: archived` |
| Tạo bảng (SCR-BD-02) | `createBoardDoc`: người tạo là `board_admin`, nằm trong `memberIds` |
| Sửa, lưu trữ, khôi phục, xóa bảng | `updateBoardDoc`, `setBoardStatusDoc`, `deleteBoardDoc` |
| Danh sách bảng (SCR-BD-01) | `listActiveBoards`: lọc `status == 'active'` |
| Mời, đổi vai trò, gỡ thành viên workspace và bảng | Gọi Cloud Functions qua `services/firestore/members.ts`, xong thì tải lại dữ liệu |
| Quyền bị đổi ở máy khác | `watchPermissionUpdates` nghe `permissionUpdates` rồi tải lại ngay |

Tài khoản mẫu ở chế độ mock: `haphuong@khachhang-a.vn` là Single-Board Guest của bảng Website Khách hàng A (bảng Public). Nếu trình duyệt còn dữ liệu cũ, bấm "Đặt lại dữ liệu mẫu" trong menu tài khoản để nạp lại.

## Deploy Vercel

Import repo, Root Directory là `frontend`, Framework Vite, Build `pnpm build`, Output `dist`. Biến môi trường đặt ở Settings > Environment Variables. App dùng hash route nên không cần rewrite.

## Cấu trúc

```
src/
├── app/
│   ├── phases.ts         Bật tắt tính năng theo VITE_PHASE
│   ├── router.ts         Route theo hash, gồm /auth/login, /auth/register
│   └── layout/           Shell (Route Guard), Sidebar, Topbar, WorkspaceSwitcher
├── features/
│   ├── phase1/           Đang bàn giao
│   │   ├── auth/         SCR-AUTH-01, SCR-AUTH-03, AuthProvider, kiểm tra dữ liệu
│   │   ├── workspaces/   Danh sách, tạo workspace
│   │   ├── dashboard/    Tổng quan workspace
│   │   ├── members/      Thành viên, mời, ma trận quyền 2 cấp
│   │   ├── boards/       SCR-BD-01, 02, khung 03, cài đặt bảng, SCR-BD-05 bảng đã lưu trữ
│   │   ├── settings/     SCR-WS-03 cài đặt workspace, xóa workspace có xác nhận
│   │   └── account/      Menu tài khoản, đăng xuất
│   └── phase2/           Đã có code, đang ẩn: board (Kanban), card, notifications, search, auth (Google)
├── services/
│   ├── firebase.ts       Khởi tạo Firebase SDK từ biến môi trường, nối Emulator
│   ├── auth/             mockAuth và firebaseAuth cùng hợp đồng AuthService
│   ├── firestore/        Đọc ghi Firestore: workspaces.ts, boards.ts, load.ts (chỉ tải ở chế độ firestore)
│   ├── remote.ts         Bật tắt chế độ firestore, đổi mã lỗi thành câu tiếng Việt
│   └── data/             Nơi lưu trên máy: dữ liệu mẫu (local) hoặc bản sao Firestore (firestore)
├── store/                Trạng thái, quyền (access.ts), action theo nhóm
├── types/                firestore.ts (4 collection theo BA), domain.ts (giao diện)
└── shared/, styles/
```
