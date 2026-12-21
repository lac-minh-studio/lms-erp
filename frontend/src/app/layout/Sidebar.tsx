import { Archive, FolderKanban, Globe, LayoutDashboard, Layers, Lock, Plus, Settings, Users } from 'lucide-react'
import { useStore } from '../../store/StoreProvider'
import { colorHex } from '../../shared/lib/colors'
import type { Route } from '../router'
import { phase } from '../phases'
import { WorkspaceSwitcher } from './WorkspaceSwitcher'

export function Sidebar({ route }: { route: Route }) {
  const s = useStore()
  const canCreate = s.role !== 'Guest'
  const active = (name: Route['name']) => (route.name === name ? 'active' : '')

  return (
    <aside className="sidebar" aria-label="Điều hướng" aria-hidden={!s.ui.nav}>
      <WorkspaceSwitcher />

      <nav>
        <a className={`nav-item ${active('workspaces')}`} href="#/workspaces">
          <Layers size={16} /> Tất cả workspace
        </a>
      </nav>

      {s.hasWorkspace && (
        <>
          <div className="nav-section">
            <span className="ws-label">
              <i style={{ background: colorHex(s.ws.color) }} />
              {s.ws.name}
            </span>
          </div>
          <nav>
            <a className={`nav-item ${active('dashboard')}`} href="#/">
              <LayoutDashboard size={16} /> Tổng quan
            </a>
            <a className={`nav-item ${route.name === 'boards' && !route.id ? 'active' : ''}`} href="#/boards">
              <FolderKanban size={16} /> Tất cả bảng
            </a>
            <a className={`nav-item ${route.name === 'boards' && route.id === 'archived' ? 'active' : ''}`} href="#/boards/archived">
              <Archive size={16} /> Bảng đã lưu trữ
              {s.archivedBoards.length > 0 && <span className="right count">{s.archivedBoards.length}</span>}
            </a>
            <a className={`nav-item ${active('members')}`} href="#/members">
              <Users size={16} /> Thành viên
            </a>
            {s.isAdmin && (
              <a className={`nav-item ${active('settings')}`} href="#/settings">
                <Settings size={16} /> Cài đặt
              </a>
            )}
          </nav>

          <div className="nav-section">
            <span>Bảng</span>
            {canCreate && (
              <button className="icon-btn sm" onClick={() => s.setModal('newBoard')} aria-label="Tạo bảng">
                <Plus size={14} />
              </button>
            )}
          </div>
          <nav className="board-links">
            {s.boards.map((b) => (
              <a key={b.id} className={`nav-item ${route.name === 'board' && route.id === b.id ? 'active' : ''}`} href={`#/board/${b.id}`}>
                <span className="board-dot" style={{ background: colorHex(b.color) }} /> {b.name}
                {b.visibility === 'private' && <Lock size={12} className="right muted" aria-label="Riêng tư" />}
                {b.visibility === 'public' && <Globe size={12} className="right muted" aria-label="Public" />}
              </a>
            ))}
            {!s.boards.length && (
              <p className="empty small">{canCreate ? 'Workspace này chưa có bảng. Bấm + để tạo bảng đầu tiên.' : 'Chưa có bảng nào được chia sẻ với bạn.'}</p>
            )}
          </nav>
        </>
      )}

      <p className="shortcuts">
        <kbd>[</kbd> ẩn/hiện menu
        {phase.search && (
          <>
            {' '}
            · <kbd>⌘K</kbd> tìm kiếm
          </>
        )}
      </p>
    </aside>
  )
}
