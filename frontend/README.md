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
| `VITE_DATA_SOURCE` | `local` (mặc định), `firestore` | Nơi lưu workspace và bảng |
| `VITE_PHASE` | `1` (mặc định), `2` | Phase 1 ẩn Kanban, card, thông báo, tìm kiếm |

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
│   │   ├── boards/       SCR-BD-01, SCR-BD-02, cài đặt bảng, khung SCR-BD-03
│   │   └── account/      Menu tài khoản, đăng xuất
│   └── phase2/           Đã có code, đang ẩn: board (Kanban), card, notifications, search, auth (Google)
├── services/
│   ├── firebase.ts       Khởi tạo Firebase SDK từ biến môi trường, nối Emulator
│   ├── auth/             mockAuth và firebaseAuth cùng hợp đồng AuthService
│   └── data/             Lớp dữ liệu (localStorage, chờ nối Firestore)
├── store/                Trạng thái, quyền (access.ts), action theo nhóm
├── types/                firestore.ts (4 collection theo BA), domain.ts (giao diện)
└── shared/, styles/
```
