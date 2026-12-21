import type { Board, Card, Data, List, Member, Template, Visibility, Workspace } from '../types/domain'
import { isoDate } from '../shared/lib/date'

export const names = ['Minh Anh', 'Quang Huy', 'Thanh Thu', 'Gia Bảo', 'Khánh Linh']
const emailIds = ['minhanh', 'quanghuy', 'thanhthu', 'giabao', 'khanhlinh']

export const seedWorkspaces = (): Workspace[] => [
  { id: 'ws-sanpham', name: 'Sản phẩm', desc: 'Phát triển sản phẩm nội bộ của Northstar Studio.', color: 'indigo', createdBy: names[0] },
  { id: 'ws-khachhang', name: 'Dự án khách hàng', desc: 'Các bảng bàn giao cho khách, tách khỏi workspace sản phẩm.', color: 'amber', createdBy: names[1] },
]

// Vai trò khác nhau theo từng workspace để demo phân quyền: Quang Huy là Member ở Sản phẩm nhưng là Owner ở Dự án khách hàng.
const seedRoles: Member['roles'][] = [
  { 'ws-sanpham': 'Owner', 'ws-khachhang': 'Admin' },
  { 'ws-sanpham': 'Member', 'ws-khachhang': 'Owner' },
  { 'ws-sanpham': 'Member', 'ws-khachhang': 'Member' },
  { 'ws-sanpham': 'Member' },
  { 'ws-sanpham': 'Member' },
]

// Hà Phương là khách hàng, không thuộc workspace nào: Single-Board Guest của bảng Website Khách hàng A.
export const GUEST_NAME = 'Hà Phương'

const seedMembers = (): Member[] => [
  ...names.map((name, i) => ({ name, email: `${emailIds[i]}@team.vn`, roles: seedRoles[i] })),
  { name: GUEST_NAME, email: 'haphuong@khachhang-a.vn', roles: {} },
]

const card = (id: string, title: string, assignee: string, dueOffset: number | null, extra: Partial<Card> = {}): Card => ({
  id,
  title,
  desc: '',
  assignee,
  due: dueOffset === null ? '' : isoDate(dueOffset),
  labels: [],
  comments: [],
  files: [],
  checklist: [],
  priority: 'Vừa',
  ...extra,
})

const list = (id: string, title: string, cards: Card[] = []): List => ({ id, title, cards })

// Template Developer theo Quy trình Trello Developer Board.
export const devListDefs: [string, string][] = [
  ['backlog', 'Dev Backlog'],
  ['ready', 'Ready for Dev'],
  ['accepted', 'Dev Accepted'],
  ['onboarding', 'Onboarding & Research'],
  ['documentation', 'Documentation'],
  ['week', 'This Week'],
  ['progress', 'In Progress'],
  ['review', 'Code Review'],
  ['qa', 'Tech QA'],
  ['rework', 'Rework / Bug Fix'],
  ['pm', 'Pending PM Review'],
  ['done', 'Done'],
]

const devConfig = {
  rules: {
    ready: ['accepted'],
    accepted: ['week'],
    week: ['progress'],
    progress: ['review'],
    rework: ['review'],
  } as Record<string, string[]>,
  evidenceFrom: 'progress',
  doneList: 'done',
  approveList: 'pm',
}

const devSample: Record<string, Card[]> = {
  backlog: [
    card('c1', 'Thiết kế luồng đăng nhập Google', names[1], 4, {
      desc: 'Hoàn thiện màn hình đăng nhập và xử lý trạng thái người dùng.',
      labels: ['Frontend', 'Auth'],
      priority: 'Cao',
      comments: [{ by: names[0], text: 'Ưu tiên luồng đăng nhập và trạng thái lỗi nhé.', time: '09:20' }],
      checklist: [
        { text: 'Thiết kế trạng thái loading', done: true },
        { text: 'Hiển thị lỗi đăng nhập', done: false },
      ],
    }),
    card('c2', 'Rà soát quy tắc bảo mật Firestore', names[2], 6, {
      desc: 'Kiểm tra quyền truy cập theo board và vai trò.',
      labels: ['Security'],
    }),
  ],
  ready: [
    card('c3', 'Tạo cấu trúc board Developer', names[0], 3, {
      desc: 'Dựng board và các danh sách theo quy trình của team.',
      labels: ['Product'],
      files: ['board-flow.pdf'],
      comments: [{ by: names[1], text: 'Template list đã được chốt.', time: 'Hôm qua' }],
      checklist: [
        { text: 'Chốt tên list', done: true },
        { text: 'Tạo board staging', done: false },
      ],
    }),
  ],
  week: [
    card('c4', 'Thêm thành viên bằng Gmail', names[4], 1, {
      desc: 'Admin mời thành viên vào board và gán quyền.',
      labels: ['Frontend', 'Team'],
      priority: 'Cao',
    }),
  ],
  progress: [
    card('c5', 'Thiết kế giao diện bảng công việc', names[2], 2, {
      desc: 'Bố cục board gọn, ít màu, ẩn được thanh bên.',
      labels: ['Design'],
      priority: 'Cao',
      files: ['board-preview.png'],
      comments: [{ by: names[2], text: 'Đang hoàn thiện phần thông báo.', time: '10:05' }],
      checklist: [
        { text: 'Thanh điều hướng', done: true },
        { text: 'Thẻ công việc', done: true },
        { text: 'Bảng hoạt động', done: false },
      ],
    }),
  ],
  review: [
    card('c6', 'Lưu thứ tự card sau khi kéo thả', names[1], -1, {
      desc: 'Cập nhật thứ tự và lưu trạng thái board.',
      labels: ['Frontend'],
    }),
  ],
  pm: [
    card('c7', 'Chốt template danh sách Developer', names[3], 0, {
      desc: 'Đối chiếu 12 danh sách với Quy trình Trello Developer Board.',
      labels: ['Product'],
      comments: [{ by: names[3], text: 'Đã hoàn thành. Evidence: ảnh chụp board và link PR.', time: '08:50' }],
    }),
  ],
}

const devBoard = (): Board => ({
  id: 'dev',
  workspaceId: 'ws-sanpham',
  name: 'Developer',
  desc: 'Theo dõi công việc và tiến độ phát triển sản phẩm.',
  lists: devListDefs.map(([id, title]) => list(id, title, devSample[id] ?? [])),
  ...devConfig,
  color: 'indigo',
  visibility: 'workspace',
  // Quang Huy là Member của workspace nhưng được gán Board Admin riêng trên bảng này.
  memberRoles: { [names[1]]: 'board_admin' },
  status: 'active',
})

const designBoard = (): Board => ({
  id: 'design',
  workspaceId: 'ws-sanpham',
  name: 'Designer',
  desc: 'Thiết kế, model, asset và art QA.',
  lists: [
    list('d-backlog', 'Design Backlog', [card('d1', 'Bộ icon thanh điều hướng', names[4], 3, { labels: ['Asset'], desc: 'Icon cho thanh bên và thanh trên.' })]),
    list('d-progress', 'In Progress', [card('d2', 'Model Storage Basket', names[3], 2, { labels: ['Model'], priority: 'Cao' })]),
    list('d-qa', 'Art QA', [card('d3', 'Kiểm tra màu sắc bảng công việc', names[0], 1, { labels: ['Art QA'] })]),
    list('d-ready', 'Ready for Dev'),
    list('d-done', 'Done'),
  ],
  rules: {
    'd-backlog': ['d-progress'],
    'd-progress': ['d-qa'],
    'd-qa': ['d-ready', 'd-progress'],
  },
  evidenceFrom: 'd-progress',
  doneList: 'd-done',
  approveList: null,
  color: 'teal',
  visibility: 'workspace',
  // Khánh Linh chỉ được xem bảng này (Board Viewer).
  memberRoles: { [names[4]]: 'viewer' },
  status: 'active',
})

// Bảng riêng tư: chỉ Thanh Thu và Owner/Admin workspace thấy.
const sprintBoard = (): Board => ({
  ...makeBoard('sprint', {
    name: 'Kế hoạch Sprint',
    desc: 'Bảng riêng tư để lên kế hoạch sprint.',
    template: 'basic',
    color: 'plum',
    visibility: 'private',
    memberRoles: { [names[2]]: 'board_member' },
    workspaceId: 'ws-sanpham',
  }),
})

// Bảng đã lưu trữ, để thấy mục Đã lưu trữ và thử khôi phục.
const qaBoard = (): Board => ({
  ...makeBoard('qa', { name: 'QA Team', desc: 'Kiểm thử bản v1.0, đã xong.', template: 'basic', color: 'moss', visibility: 'workspace', memberRoles: {}, workspaceId: 'ws-sanpham' }),
  status: 'archived',
  archivedAt: '2026-12-01',
})

// Bảng mẫu cho workspace thứ hai, để trang tất cả workspace có số liệu so sánh.
const clientBoard = (): Board => ({
  id: 'client-a',
  workspaceId: 'ws-khachhang',
  name: 'Website Khách hàng A',
  desc: 'Bàn giao landing page và trang quản trị cho khách hàng A.',
  lists: [
    list('todo', 'Cần làm', [card('k1', 'Thu thập nội dung trang giới thiệu', names[2], 5, { labels: ['Nội dung'] })]),
    list('doing', 'Đang làm', [card('k2', 'Dựng giao diện trang chủ', names[1], -2, { labels: ['Frontend'], priority: 'Cao' })]),
    list('review', 'Chờ duyệt', [card('k3', 'Bản thiết kế trang liên hệ', names[0], 1, { labels: ['Design'] })]),
    list('done', 'Hoàn thành', [card('k4', 'Chốt phạm vi với khách', names[1], -5, { done: true, doneBy: names[1] })]),
  ],
  rules: null,
  evidenceFrom: null,
  doneList: 'done',
  approveList: 'review',
  color: 'amber',
  visibility: 'public',
  memberRoles: { [GUEST_NAME]: 'board_member' },
  status: 'active',
})

type NewBoard = { name: string; desc: string; template: Template; color: string; visibility: Visibility; memberRoles: Board['memberRoles']; workspaceId: string }

export function makeBoard(id: string, o: NewBoard): Board {
  const common = { id, workspaceId: o.workspaceId, name: o.name, desc: o.desc, color: o.color, visibility: o.visibility, memberRoles: o.memberRoles, status: 'active' as const }
  if (o.template === 'dev') {
    return { ...common, lists: devListDefs.map(([lid, title]) => list(lid, title)), ...devConfig }
  }
  return {
    ...common,
    lists: [list('todo', 'Cần làm'), list('doing', 'Đang làm'), list('review', 'Chờ duyệt'), list('done', 'Hoàn thành')],
    rules: null,
    evidenceFrom: null,
    doneList: 'done',
    approveList: 'review',
  }
}

export function seedData(): Data {
  return {
    workspaces: seedWorkspaces(),
    boards: [devBoard(), designBoard(), sprintBoard(), qaBoard(), clientBoard()],
    members: seedMembers(),
    user: names[0],
    logs: [
      { id: 'l1', text: 'đã chuyển “Lưu thứ tự card sau khi kéo thả” sang Code Review', by: names[0], time: '10:42', boardId: 'dev', cardId: 'c6' },
      { id: 'l2', text: 'đã bình luận trong “Thiết kế giao diện bảng công việc”', by: names[2], time: '10:05', boardId: 'dev', cardId: 'c5' },
      { id: 'l3', text: 'đã giao “Thêm thành viên bằng Gmail”', by: names[0], time: '09:30', boardId: 'dev', cardId: 'c4' },
      { id: 'l4', text: 'đã chuyển “Dựng giao diện trang chủ” sang Đang làm', by: names[1], time: '09:12', boardId: 'client-a', cardId: 'k2' },
    ],
  }
}
