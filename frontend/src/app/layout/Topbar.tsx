import { PanelLeft, Search, WifiOff } from 'lucide-react'
import { useOnline } from '../../shared/lib/useOnline'
import { useStore } from '../../store/StoreProvider'
import NotificationBell from '../../features/phase2/notifications/NotificationBell'
import AccountMenu from '../../features/phase1/account/AccountMenu'
import { phase } from '../phases'
import { routeTitle, type Route } from '../router'

export function Topbar({ route, onSearch }: { route: Route; onSearch: () => void }) {
  const s = useStore()
  const online = useOnline()
  const board = route.name === 'board' ? s.data.boards.find((b) => b.id === route.id) : undefined

  return (
    <header className="topbar">
      <button className="icon-btn" onClick={s.toggleNav} aria-label={s.ui.nav ? 'Ẩn menu' : 'Hiện menu'} aria-pressed={s.ui.nav} title="Ẩn/hiện menu  [">
        <PanelLeft size={17} />
      </button>
      <div className="crumb">
        {route.name === 'workspaces' || !s.hasWorkspace ? (
          <b>{routeTitle.workspaces}</b>
        ) : (
          <>
            <a href="#/">{s.ws.name}</a>
            <span>›</span>
            {route.name === 'board' ? (
              <>
                <a href="#/boards">Bảng</a>
                <span>›</span>
                <b>{board?.name ?? 'Bảng'}</b>
              </>
            ) : route.name === 'boards' && route.id === 'archived' ? (
              <>
                <a href="#/boards">Bảng</a>
                <span>›</span>
                <b>Đã lưu trữ</b>
              </>
            ) : (
              <b>{routeTitle[route.name]}</b>
            )}
          </>
        )}
      </div>
      <span className="spacer" />
      {!online && (
        <span className="offline-chip" role="status" title="Thay đổi vẫn lưu trên máy và tự đồng bộ khi có mạng lại">
          <WifiOff size={13} /> Đang offline
        </span>
      )}

      {phase.search && (
        <button className="search-btn" onClick={onSearch}>
          <Search size={14} />
          <span>Tìm công việc</span>
          <kbd>⌘K</kbd>
        </button>
      )}
      {phase.notifications && <NotificationBell />}
      <AccountMenu />
    </header>
  )
}
