import { fail } from './errors'

// Dữ liệu client gửi lên luôn coi là không tin cậy.

export function body(data: unknown): Record<string, unknown> {
  if (!data || typeof data !== 'object' || Array.isArray(data)) fail('ERR_INVALID_INPUT', 'Thiếu dữ liệu gửi lên')
  return data as Record<string, unknown>
}

export function id(v: unknown, field: string): string {
  if (typeof v !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(v)) fail('ERR_INVALID_INPUT', `${field} không hợp lệ`)
  return v
}

export function oneOf<T extends string>(v: unknown, field: string, values: readonly T[]): T {
  if (typeof v !== 'string' || !values.includes(v as T)) fail('ERR_INVALID_INPUT', `${field} phải là một trong: ${values.join(', ')}`)
  return v as T
}

export function email(v: unknown): string {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) || s.length > 254) fail('ERR_INVALID_INPUT', 'Email không hợp lệ')
  return s
}
