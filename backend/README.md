# Backend · Trello Clone Phase 1

Security Rules và Cloud Functions cho RBAC 2 cấp: Workspace (Owner, Admin, Member) và Board (Board Admin, Board Member, Board Viewer, Single-Board Guest), cộng bảng Public chỉ đọc.

## File

| File | Nội dung |
|---|---|
| `firebase.json` | Rules, index, Functions và Emulator (Auth 9099, Firestore 8080, Functions 5001, UI 4000) |
| `firestore.rules` | Ma trận RBAC. Mời, đổi vai trò, gỡ thành viên chỉ qua Cloud Functions |
| `firestore.indexes.json` | Index cho truy vấn bảng, lời mời, permissionUpdates |
| `functions/src/core/policy.ts` | Luật phân quyền dạng hàm thuần, dùng chung cho mọi Cloud Function |
| `functions/src/members/` | Cloud Functions quản lý thành viên |
| `test/rules.test.ts` | Unit test Security Rules trên Emulator |

## Cloud Functions (callable, vùng asia-southeast1)

| Hàm | Ai gọi | Việc làm |
|---|---|---|
| `inviteWorkspaceMember` | Owner, Admin (Admin chỉ mời Member) | Có tài khoản thì thêm ngay, chưa có thì tạo lời mời chờ |
| `updateWorkspaceMemberRole` | Owner | Đổi Member ↔ Admin, tối đa 5 Admin |
| `removeWorkspaceMember` | Owner; Admin gỡ Member; ai cũng tự rời (trừ Owner) | Gỡ luôn khỏi mọi bảng của workspace |
| `inviteBoardMember` | Board Admin | Người ngoài workspace thành Single-Board Guest (Member hoặc Viewer) |
| `updateBoardMemberRole` | Board Admin | Không đổi Owner/Admin workspace, tối đa 5 Board Admin |
| `removeBoardMember` | Board Admin, hoặc tự rời | Không gỡ được Owner/Admin workspace |
| `claimInvites` | Người vừa đăng nhập | Nhận lời mời đang chờ theo email |

Mỗi lần đổi quyền, hàm ghi `permissionUpdates` (PERMISSION_UPDATED) và `auditLogs`. Rules đọc vai trò ở từng request nên người bị gỡ mất quyền ngay ở lần đọc kế tiếp. Client nghe `permissionUpdates` để tải lại giao diện.

## Lệnh

Cần Node 22, Java 21 và Firebase CLI (`npm install -g firebase-tools`).

```sh
pnpm install                      # thư viện test Rules
pnpm --dir functions install      # thư viện Cloud Functions

pnpm test:policy                  # test luật phân quyền, không cần Emulator
pnpm test:rules                   # test Security Rules, tự bật Firestore Emulator rồi tắt
pnpm emulators                    # chạy Emulator để dùng thử với frontend, UI ở http://localhost:4000

pnpm deploy:rules --project <project-id>       # đẩy Rules và index
pnpm deploy:functions --project <project-id>   # đẩy Cloud Functions, chờ mentor duyệt
```

Frontend dùng Emulator khi `frontend/.env.local` có `VITE_AUTH_MODE=firebase`, `VITE_DATA_SOURCE=firestore`, `VITE_FIREBASE_EMULATOR=true`.

## Lưu ý

- Gửi email mời (Resend) chưa nối. Lời mời cho email chưa có tài khoản được nhận khi người đó đăng ký và đăng nhập.
- Xóa workspace hiện là xóa mềm từ client. Dọn hẳn dữ liệu sẽ làm bằng Cloud Function khi backend được deploy.
