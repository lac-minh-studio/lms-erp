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
| description | string | Không | |
| ownerId | string (uid) | Có | Owner hiện tại |
| status | `'active'` \| `'suspended'` \| `'archived'` | Có | |
| createdBy | string (uid) | Có | |
| createdAt, updatedAt | Timestamp | Có | |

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

## Phân quyền 2 cấp

| Vai trò trên bảng thực tế | Khi nào |
|---|---|
| board_admin | Owner/Admin workspace (mọi bảng, kể cả riêng tư), hoặc được gán trong memberRoles |
| board_member | Được gán, hoặc là Member workspace và bảng có visibility = workspace |
| viewer | Được gán viewer |
| Không vào được | Bảng private mà không có tên trong memberRoles |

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
