import type { Data } from '../types/domain'
import { seedData } from './seed'

// Dữ liệu mẫu lưu trong localStorage khi chưa nối Firestore (VITE_DATA_SOURCE=local).
export const DATA_KEY = 'trello-phase1-data'
const UI_KEY = 'trello-phase1-ui'

export type UI = { nav: boolean; activity: boolean; seen: string[]; ws: string }

/** Bổ sung trường mặc định để dữ liệu lưu từ lần chạy trước vẫn đọc được. */
function normalize(raw: Data): Data {
  return {
    ...raw,
    boards: raw.boards.map((b) => ({ ...b, memberRoles: b.memberRoles ?? {}, status: b.status ?? 'active' })),
    logs: Array.isArray(raw.logs) ? raw.logs : [],
  }
}

/** Đọc chuỗi JSON đã lưu thành Data. Sai định dạng thì trả null. */
export function parseData(raw: string | null): Data | null {
  if (!raw) return null
  try {
    const d = JSON.parse(raw)
    return Array.isArray(d.boards) && Array.isArray(d.members) && Array.isArray(d.workspaces) ? normalize(d) : null
  } catch {
    return null
  }
}

export function loadData(): Data {
  return parseData(localStorage.getItem(DATA_KEY)) ?? seedData()
}

export function loadUi(): UI {
  const wide = window.innerWidth >= 1000
  try {
    const u = JSON.parse(localStorage.getItem(UI_KEY) || 'null')
    if (u) {
      return {
        nav: window.innerWidth < 900 ? false : !!u.nav,
        activity: !!u.activity && window.innerWidth >= 1100,
        seen: Array.isArray(u.seen) ? u.seen : [],
        ws: typeof u.ws === 'string' ? u.ws : '',
      }
    }
  } catch {
    // Dùng giá trị mặc định.
  }
  return { nav: wide, activity: false, seen: [], ws: '' }
}

export function saveData(d: Data) {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(d))
  } catch {
    // Trình duyệt chặn lưu trữ thì bỏ qua, dữ liệu vẫn còn trong phiên.
  }
}

export function saveUi(u: UI) {
  try {
    localStorage.setItem(UI_KEY, JSON.stringify(u))
  } catch {
    // Bỏ qua như saveData.
  }
}

/** Xóa dữ liệu mẫu và trạng thái giao diện. Tài khoản đăng nhập do lớp auth tự quản lý. */
export function clearAll() {
  try {
    ;[DATA_KEY, UI_KEY].forEach((k) => localStorage.removeItem(k))
  } catch {
    // Bỏ qua.
  }
}
