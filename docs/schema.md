# Schema Firestore Phase 1

Nguồn: Report03_final, mục 3.3 (mô hình dữ liệu) và 3.4 (quan hệ). Kiểu TypeScript tương ứng ở `frontend/src/types/firestore.ts`. Rules ở `backend/firestore.rules`.

## Đối chiếu checklist của mentor

Checklist thẻ "Firebase setup" liệt kê `id, name, ownerId, role, isArchived, createdAt`. Schema dùng đúng các trường này, riêng `isArchived` theo tài liệu BA dùng `status`:

| Checklist | Trong schema | Ghi chú |
|---|---|---|
| `id` | id của document | Firestore để id ngoài phần data. `users` và `members` dùng uid làm id |
| `name` | `workspaces.name`, `boards.name`, `users.fullName` | |
| `ownerId` | `workspaces.ownerId` | Board không có ownerId, người tạo là `createdBy` và là `board_admin` |
| `role` | `members.role`, `boards.memberRoles` | 2 cấp: Workspace và Board |
| `isArchived` | `status: 'active' \| 'archived'` | Theo BA. Thêm `archivedAt` để biết ngày lưu trữ |
| `createdAt` | `createdAt` ở cả 4 collection | Ghi bằng `serverTimestamp()` |

## users/{uid}

Tạo ngay khi đăng ký (SCR-AUTH-01). Id document trùng uid của Firebase Auth.

| Trường | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| email | string | Có | Email đăng nhập, chữ thường |
| fullName | string | Có | Họ tên, 2–100 ký tự |
| providerId | `'password'` \| `'google.com'` | Có | Phase 1 chỉ có `password` |
| emailVerified | boolean | Có | Lúc đăng ký là false. Xác minh OTP thuộc Phase 2 |
| avatarUrl | string \| null | Không | |
| status | `'active'` \| `'locked'` | Có | Client chỉ tạo được `active` |
| createdAt | Timestamp | Có | |

## workspaces/{workspaceId}

| Trường | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| name | string | Có | |
| description | string | Không | Tối đa 500 ký tự |
| color | string | Không | Mã màu nhận diện trên giao diện |
| ownerId | string (uid) | Có | Owner hiện tại |
| status | `'active'` \| `'suspended'` \| `'archived'` | Có | `archived` là workspace đã bị Owner xóa |
| createdBy | string (uid) | Có | |
| createdAt, updatedAt | Timestamp | Có | |
| deletedAt, deletedBy | Timestamp, string (uid) | Không | Ghi khi Owner xóa workspace |

Tên workspace 2–100 ký tự (BA SCR-WS-03 mục 2.3.3), Rules kiểm khi tạo và sửa.

### Xóa workspace (SCR-WS-03)

Chỉ Owner, sau khi gõ lại đúng tên. BA mô tả xóa hẳn qua Callable `deleteWorkspace`. Khi chưa deploy Cloud Functions, client xóa mềm (vô hiệu hóa) theo thứ tự:

1. Mọi bảng `status == 'active'` của workspace chuyển `archived`, có `archivedAt`, `version + 1`. Ghi theo batch, tối đa 450 bảng mỗi batch.
2. Workspace chuyển `status: 'archived'`, ghi `deletedAt`, `deletedBy`.

Bảng làm trước để lỗi giữa chừng thì workspace vẫn còn và chạy lại được. Sau bước 2, Rules chặn sửa workspace, tạo bảng mới và sửa hay khôi phục bảng của workspace đó. Giao diện ẩn workspace với mọi thành viên. Dọn hẳn dữ liệu (members, bảng, card) để Cloud Function `deleteWorkspace` làm khi backend được deploy.

## workspaces/{workspaceId}/members/{uid}

Id document là uid để Rules tra quyền bằng một lần đọc.

| Trường | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| workspaceId | string | Có | Lặp lại để truy vấn collectionGroup |
| userId | string (uid) | Có | Truy vấn "workspace của tôi": `collectionGroup('members').where('userId', '==', uid)` |
| role | `'owner'` \| `'admin'` \| `'member'` | Có | Mỗi workspace đúng 1 owner, tối đa 5 admin |
| invitedBy | string (uid) | Không | |
| joinedAt | Timestamp | Có | |

## boards/{boardId}

| Trường | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| workspaceId | string | Có | |
| name | string | Có | |
| description | string | Không | |
| color | string | Có | Mã màu nhận diện |
| visibility | `'private'` \| `'workspace'` \| `'public'` | Có | |
| status | `'active'` \| `'archived'` | Có | Thay cho isArchived |
| archivedAt | Timestamp \| null | Có | |
| memberIds | string[] (uid) | Có | Người được thêm trực tiếp, dùng cho `array-contains` |
| memberRoles | map uid → `'board_admin'` \| `'board_member'` \| `'viewer'` | Có | Tối đa 5 board_admin |
| createdBy | string (uid) | Có | |
| createdAt, updatedAt | Timestamp | Có | |
| version | number | Có | Tăng 1 mỗi lần sửa, chống ghi đè |

## boards/{boardId}/members/{uid}

Bản chi tiết của memberRoles để hiện danh sách thành viên bảng. Cloud Functions ghi cùng lúc với `memberIds`, `memberRoles` trong một transaction.

| Trường | Kiểu | Mô tả |
|---|---|---|
| boardId, workspaceId | string | |
| userId | string (uid) | |
| role | `'board_admin'` \| `'board_member'` \| `'viewer'` | Guest tối đa board_member |
| isGuest | boolean | true: Single-Board Guest, không thuộc workspace |
| fullName, email | string | Chép từ users để hiện tên Guest mà không cần đọc users |
| addedBy | string (uid) | |
| joinedAt | Timestamp | |

## Lời mời chờ đăng ký

`workspaces/{id}/invites/{inviteId}` và `boards/{id}/invites/{inviteId}`: email chưa có tài khoản. Trường: `email`, `scope`, `workspaceId`, `boardId`, `role`, `status` (`pending` \| `accepted`), `invitedBy`, `createdAt`. Sau khi đăng nhập, client gọi `claimInvites` để vào workspace hoặc bảng. Gửi email mời (Resend) làm ở bước sau.

## permissionUpdates/{id}

Tín hiệu PERMISSION_UPDATED (RBAC-10). Cloud Functions ghi mỗi khi thêm, đổi vai trò, gỡ. Client nghe `targetUserId == uid` để tải lại quyền ngay.

| Trường | Mô tả |
|---|---|
| targetUserId | uid người bị đổi quyền |
| action | `MEMBER_ADDED` \| `ROLE_CHANGED` \| `ACCESS_REVOKED` |
| workspaceId, boardId | Phạm vi |
| newRole | Vai trò mới hoặc null |
| createdAt, expireAt | expireAt dùng cho TTL 7 ngày |

## Phân quyền 2 cấp (RBAC)

| Vai trò trên bảng thực tế | Khi nào |
|---|---|
| board_admin | Owner/Admin workspace (mọi bảng, kể cả riêng tư), hoặc thành viên workspace được gán board_admin |
| board_member | Được gán; hoặc Member workspace với bảng workspace/public; Guest được gán board_admin cũng chỉ tính board_member |
| viewer | Được gán viewer |
| Người xem Public | Bảng public đang hoạt động: ai cũng đọc, kể cả chưa đăng nhập, không ghi được |
| Không vào được | Còn lại |

Thêm, đổi vai trò, gỡ thành viên ở cả 2 cấp chỉ qua Cloud Functions. Client chỉ tự ghi vai trò của chính mình khi tạo workspace (owner) hoặc tạo bảng (board_admin). Rules đọc vai trò ở mỗi request nên quyền bị thu hồi có hiệu lực ngay ở lần đọc kế tiếp.

## Dữ liệu mẫu để thử trên Firestore Console

Tạo theo thứ tự: users → workspaces → members → boards. Dùng uid lấy ở tab Authentication.

```json
// workspaces/ws-demo
{ "name": "Sản phẩm", "description": "Workspace thử", "ownerId": "<uid>", "status": "active",
  "createdBy": "<uid>", "createdAt": "<timestamp>", "updatedAt": "<timestamp>" }

// workspaces/ws-demo/members/<uid>
{ "workspaceId": "ws-demo", "userId": "<uid>", "role": "owner", "joinedAt": "<timestamp>" }

// boards/board-demo
{ "workspaceId": "ws-demo", "name": "Developer", "description": "", "color": "indigo",
  "visibility": "workspace", "status": "active", "archivedAt": null,
  "memberIds": ["<uid>"], "memberRoles": { "<uid>": "board_admin" },
  "createdBy": "<uid>", "createdAt": "<timestamp>", "updatedAt": "<timestamp>", "version": 0 }
```
