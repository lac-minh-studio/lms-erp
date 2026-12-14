/** Tạo id ngắn cho dữ liệu demo. Bản Firestore dùng id do Firestore sinh. */
export const uid = (prefix: string) => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)
