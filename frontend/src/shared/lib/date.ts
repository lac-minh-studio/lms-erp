const pad = (n: number) => String(n).padStart(2, '0')

/** Ngày dạng YYYY-MM-DD theo giờ máy, lệch offset ngày so với hôm nay. */
export function isoDate(offset = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Số ngày từ hôm nay tới hạn. Âm là đã quá hạn. */
export function daysUntil(due: string) {
  return Math.round((Date.parse(due + 'T00:00:00') - Date.parse(isoDate(0) + 'T00:00:00')) / 86400000)
}

export function dueInfo(due: string) {
  if (!due) return null
  const n = daysUntil(due)
  const text =
    n === 0 ? 'Hôm nay' : n === 1 ? 'Ngày mai' : new Date(due + 'T12:00:00').toLocaleDateString('vi-VN', { day: 'numeric', month: 'short' })
  return { text, overdue: n < 0, soon: n >= 0 && n <= 2, days: n }
}

export const nowText = () => new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })

export const todayText = () => new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })

// "2026-12-18" thành "18/12/2026".
export const formatDay = (day: string) => new Date(`${day.slice(0, 10)}T00:00:00`).toLocaleDateString('vi-VN')
