import { useEffect, useState } from 'react'

export type RouteName = 'login' | 'register' | 'workspaces' | 'dashboard' | 'boards' | 'board' | 'members' | 'settings'
export type Route = { name: RouteName; id: string }

const known: RouteName[] = ['workspaces', 'dashboard', 'boards', 'board', 'members', 'settings']

/** Đọc hash dạng #/ten/id. Trang đăng nhập, đăng ký theo route của BA: /auth/login, /auth/register. */
export function parseHash(hash: string): Route {
  const [name = '', id = ''] = hash.replace(/^#\/?/, '').split('/')
  if (name === 'auth') return { name: id === 'register' ? 'register' : 'login', id: '' }
  return known.includes(name as RouteName) ? { name: name as RouteName, id } : { name: 'dashboard', id: '' }
}

export function useRoute(): Route {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => {
    const f = () => setHash(location.hash)
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return parseHash(hash)
}

export const go = (path: string) => {
  location.hash = path
}

export const isAuthRoute = (r: Route) => r.name === 'login' || r.name === 'register'

export const routeTitle: Record<RouteName, string> = {
  login: 'Đăng nhập',
  register: 'Đăng ký',
  workspaces: 'Tất cả workspace',
  dashboard: 'Tổng quan',
  boards: 'Tất cả bảng',
  board: 'Bảng',
  members: 'Thành viên',
  settings: 'Cài đặt',
}
