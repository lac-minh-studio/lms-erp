import { useEffect, useState, type ReactNode } from 'react'
import { useStore } from '../../store/StoreProvider'
import { phase } from '../phases'
import { go, isAuthRoute, useRoute } from '../router'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { useAuth } from '../../features/phase1/auth/AuthProvider'
import LoginPage from '../../features/phase1/auth/LoginPage'
import RegisterPage from '../../features/phase1/auth/RegisterPage'
import AllWorkspacesPage from '../../features/phase1/workspaces/AllWorkspacesPage'
import NewWorkspaceModal from '../../features/phase1/workspaces/NewWorkspaceModal'
import DashboardPage from '../../features/phase1/dashboard/DashboardPage'
import BoardsPage from '../../features/phase1/boards/BoardsPage'
import NewBoardModal from '../../features/phase1/boards/NewBoardModal'
import BoardSettingsModal from '../../features/phase1/boards/BoardSettingsModal'
import BoardMembersModal from '../../features/phase1/boards/BoardMembersModal'
import BoardShellPage from '../../features/phase1/boards/BoardShellPage'
import MembersPage from '../../features/phase1/members/MembersPage'
import WorkspaceSettingsPage from '../../features/phase1/settings/WorkspaceSettingsPage'
import ArchivedBoardsPage from '../../features/phase1/boards/ArchivedBoardsPage'
import InviteModal from '../../features/phase1/members/InviteModal'
import BoardPage from '../../features/phase2/board/BoardPage'
import CardDrawer from '../../features/phase2/card/CardDrawer'
import SearchModal from '../../features/phase2/search/SearchModal'

/** Route người dùng định vào trước khi bị chuyển sang trang đăng nhập. */
const NEXT_KEY = 'trello-phase1-next'

/** Route Guard: chưa đăng nhập thì chỉ vào được trang đăng nhập, đăng ký. */
export function Shell() {
  const auth = useAuth()
  const route = useRoute()

  useEffect(() => {
    if (!auth.ready) return
    if (!auth.user && !isAuthRoute(route)) {
      sessionStorage.setItem(NEXT_KEY, location.hash || '#/')
      go('#/auth/login')
    } else if (auth.user && isAuthRoute(route)) {
      // Đăng nhập xong: về trang định vào trước đó, không có thì về danh sách workspace (SCR-WS-02).
      const next = sessionStorage.getItem(NEXT_KEY)
      sessionStorage.removeItem(NEXT_KEY)
      go(next && !next.startsWith('#/auth') ? next : '#/workspaces')
    }
  }, [auth.ready, auth.user, route.name])

  if (!auth.ready) return <div className="splash">Đang kiểm tra phiên đăng nhập…</div>
  if (!auth.user) return route.name === 'register' ? <RegisterPage /> : <LoginPage />
  if (isAuthRoute(route)) return <div className="splash">Đang chuyển trang…</div>
  return <AppShell />
}

/** Khung ứng dụng sau khi đăng nhập. */
function AppShell() {
  const s = useStore()
  const route = useRoute()
  const [search, setSearch] = useState(false)

  // Phím tắt: Cmd/Ctrl+K hoặc / để tìm (Phase 2), [ để ẩn hiện menu, Esc để đóng lớp trên cùng.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)
      if (phase.search && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearch(true)
      } else if (e.key === 'Escape') {
        if (search) setSearch(false)
        else if (s.modal) s.setModal(null)
        else if (s.openCard) s.closeCard()
      } else if (!typing && e.key === '[') s.toggleNav()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Mở link bảng của workspace khác thì chuyển luôn workspace, để sidebar, tiêu đề và quyền khớp với bảng.
  const routeBoard = route.name === 'board' ? s.data.boards.find((b) => b.id === route.id && s.canSee(b)) : undefined
  useEffect(() => {
    if (routeBoard && routeBoard.workspaceId !== s.ws.id) s.setWs(routeBoard.workspaceId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeBoard?.id, routeBoard?.workspaceId])

  // Màn hình hẹp thì đóng menu sau khi chuyển trang.
  useEffect(() => {
    if (window.innerWidth < 900 && s.ui.nav) s.toggleNav()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.name, route.id])

  // Chưa thuộc workspace nào (vừa đăng ký): về trang workspace và mở form tạo workspace (SCR-WS-01).
  // Chế độ firestore thì đợi tải xong mới kết luận là chưa có workspace.
  // Khách (chỉ có bảng được chia sẻ) và link bảng public thì không ép tạo workspace.
  useEffect(() => {
    if (s.hasWorkspace || s.syncing || route.name === 'board') return
    if (route.name !== 'workspaces') go('#/workspaces')
    if (!s.modal && !s.sharedBoards.length) s.setModal('newWorkspace')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.hasWorkspace, s.syncing, route.name === 'board'])

  let view: ReactNode
  if (s.syncing && !s.hasWorkspace) view = <div className="splash inline">Đang tải dữ liệu từ máy chủ…</div>
  else if (route.name === 'board' && !s.hasWorkspace) view = <BoardShellPage id={route.id} key={route.id} />
  else if (route.name === 'workspaces' || !s.hasWorkspace) view = <AllWorkspacesPage />
  else if (route.name === 'boards') view = route.id === 'archived' ? <ArchivedBoardsPage /> : <BoardsPage />
  else if (route.name === 'board') view = phase.boardDetail ? <BoardPage id={route.id} key={route.id} /> : <BoardShellPage id={route.id} key={route.id} />
  else if (route.name === 'members') view = <MembersPage />
  else if (route.name === 'settings') view = <WorkspaceSettingsPage key={s.ws.id} />
  else view = <DashboardPage />

  return (
    <div className={`app ${s.ui.nav ? '' : 'nav-hidden'}`}>
      <Sidebar route={route} />
      <div className="scrim" onClick={s.toggleNav} />
      <div className="main">
        <Topbar route={route} onSearch={() => setSearch(true)} />
        {/* key theo workspace để trang dựng lại từ đầu khi đổi workspace, không giữ cuộn hay bộ lọc cũ. */}
        <div className="content" key={s.ws.id}>
          {view}
        </div>
      </div>
      {phase.cards && <CardDrawer />}
      {phase.search && search && <SearchModal onClose={() => setSearch(false)} />}
      {s.modal === 'newBoard' && <NewBoardModal />}
      {s.modal === 'invite' && <InviteModal />}
      {s.modal === 'newWorkspace' && <NewWorkspaceModal />}
      {typeof s.modal === 'object' && s.modal?.kind === 'boardSettings' && <BoardSettingsModal boardId={s.modal.boardId} />}
      {typeof s.modal === 'object' && s.modal?.kind === 'boardMembers' && <BoardMembersModal boardId={s.modal.boardId} />}
    </div>
  )
}
