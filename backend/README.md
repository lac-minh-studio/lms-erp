# Backend · Trello Clone Phase 1

Phase 1 chưa deploy Cloud Functions. Frontend ghi thẳng Firestore, Security Rules ở đây chặn ghi sai quyền.

## File

| File | Nội dung |
|---|---|
| `firebase.json` | Cấu hình Rules, index và Emulator (Auth 9099, Firestore 8080, UI 4000) |
| `.firebaserc` | Project mặc định `demo-trello-clone` cho Emulator |
| `firestore.rules` | Quyền cho `users`, `workspaces`, `workspaces/{id}/members`, `boards`, phân quyền 2 cấp |
| `firestore.indexes.json` | Index cho truy vấn bảng theo workspace, "bảng của tôi", "workspace của tôi" |

## Lệnh

Cần Node 22, Java 21 và Firebase CLI (`npm install -g firebase-tools`).

```sh
pnpm emulators                               # chạy Emulator local, UI ở http://localhost:4000
pnpm deploy:rules --project <project-id>     # đẩy Rules và index lên project thật
```

Frontend nối Emulator khi đặt `VITE_FIREBASE_EMULATOR=true` và `VITE_AUTH_MODE=firebase` trong `frontend/.env.local`.

## Lưu ý

- Rules chưa chạy thử. Cần test trên Emulator hoặc project thật trước khi dùng.
- Rules không đếm được, nên giới hạn 5 workspace mỗi người, 5 Admin, 5 Board Admin hiện chỉ kiểm ở giao diện. Sẽ chuyển sang Cloud Function khi backend được deploy.
- Cloud Functions đầy đủ theo BA final đã viết sẵn ở repo cũ (`trello-clone-firebase`), chờ mentor duyệt deploy.
