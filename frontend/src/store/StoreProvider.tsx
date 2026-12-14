import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AlertCircle, Check } from 'lucide-react'
import type { Data } from '../types/domain'
import { boardRoleOf, canSee, isBoardAdmin, isWsAdmin, roleIn, visibleBoards, workspacesOf, wsMembers } from './access'
import { loadUi, saveUi, type UI } from './storage'
import { dataSource } from '../services/data'
import { useAuth } from '../features/phase1/auth/AuthProvider'
import { phase } from '../app/phases'
import type { Workspace } from '../types/domain'
import type { ActionCtx, ModalState, OpenCard, Store } from './types'
import { boardActions } from './actions/boardActions'
import { cardActions } from './actions/cardActions'
import { listActions } from './actions/listActions'
import { memberActions } from './actions/memberActions'
import { sessionActions } from './actions/sessionActions'
import { workspaceActions } from './actions/workspaceActions'

const StoreContext = createContext<Store | null>(null)

export function useStore() {
  const s = useContext(StoreContext)
  if (!s) throw new Error('useStore phải nằm trong StoreProvider')
  return s
}

/** Workspace giữ chỗ khi người dùng chưa thuộc workspace nào (mới đăng ký). */
const NO_WORKSPACE: Workspace = { id: '', name: 'Chưa có workspace', desc: '', color: 'slate', createdBy: '' }

export function StoreProvider({ children }: { children: ReactNode }) {
  const auth = useAuth()
  const [data, setData] = useState<Data>(() => dataSource.load())
  const [ui, setUi] = useState<UI>(loadUi)
  const [openCard, setOpenCard] = useState<OpenCard>(null)
  const [modal, setModal] = useState<ModalState>(null)
  const [toast, setToast] = useState<{ msg: string; tone: 'ok' | 'error' } | null>(null)
  const timer = useRef<number | undefined>(undefined)

  // Bản nhận từ nơi khác thì không ghi lại, tránh hai tab ghi qua ghi lại liên tục.
  const fromRemote = useRef<Data | null>(null)
  useEffect(() => {
    if (data !== fromRemote.current) dataSource.save(data)
  }, [data])

  // Nghe thay đổi từ tab hoặc máy khác (Firestore: onSnapshot). Giữ nguyên người đang đăng nhập ở tab này.
  useEffect(
    () =>
      dataSource.subscribe((next) =>
        setData((d) => {
          const merged = { ...next, user: d.user }
          fromRemote.current = merged
          return merged
        }),
      ),
    [],
  )
  useEffect(() => saveUi(ui), [ui])

  // Người đăng nhập lấy từ lớp auth, ghép với thành viên trong dữ liệu theo email.
  const authUser = auth.user
  const me = authUser ? data.members.find((m) => m.email.toLowerCase() === authUser.email.toLowerCase()) : undefined
  const user = me?.name ?? authUser?.fullName ?? ''

  // Tài khoản mới đăng ký chưa có trong dữ liệu thì thêm vào, chưa thuộc workspace nào.
  useEffect(() => {
    if (!authUser) return
    setData((d) => {
      const found = d.members.find((m) => m.email.toLowerCase() === authUser.email.toLowerCase())
      if (found) return d.user === found.name ? d : { ...d, user: found.name }
      // Trùng tên với người khác thì thêm đuôi email để phân biệt.
      const taken = d.members.some((m) => m.name === authUser.fullName)
      const name = taken ? `${authUser.fullName} (${authUser.email.split('@')[0]})` : authUser.fullName
      return { ...d, user: name, members: [...d.members, { name, email: authUser.email.toLowerCase(), roles: {} }] }
    })
  }, [authUser])

  const workspaces = workspacesOf(data, user)
  // Workspace đã lưu không còn quyền vào thì rơi về workspace đầu tiên. Chưa có workspace thì dùng chỗ giữ trống.
  const activeWs = workspaces.find((w) => w.id === ui.ws) ?? workspaces[0] ?? NO_WORKSPACE
  const role = roleIn(data, user, activeWs.id) ?? 'Guest'
  const visible = visibleBoards(data, user)
  const allBoards = visible.filter((b) => b.status === 'active')

  // Đổi workspace thì đóng card đang mở của workspace cũ.
  useEffect(() => {
    if (!openCard) return
    const b = data.boards.find((x) => x.id === openCard.boardId)
    if (!b || b.workspaceId !== activeWs.id) setOpenCard(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWs.id])

  // Toast xanh cho thao tác thành công, đỏ cho lỗi hoặc bị chặn quyền, để người dùng phân biệt ngay.
  const notify = (msg: string, tone: 'ok' | 'error' = 'ok') => {
    setToast({ msg, tone })
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), 2600)
  }

  const adminOn = (boardId: string) => {
    const b = data.boards.find((x) => x.id === boardId)
    return !!b && isBoardAdmin(data, b, user)
  }

  const warn = (msg: string) => notify(msg, 'error')
  const ctx: ActionCtx = { data, setData, setUi, setOpenCard, notify, warn, user, activeWs, adminOn }

  const store: Store = {
    ...cardActions(ctx),
    ...listActions(ctx),
    ...boardActions(ctx),
    ...workspaceActions(ctx),
    ...memberActions(ctx),
    ...sessionActions(ctx),
    data,
    user,
    ui,
    hasWorkspace: workspaces.length > 0,
    ws: activeWs,
    workspaces,
    role,
    isAdmin: isWsAdmin(role),
    roleIn: (wsId) => roleIn(data, user, wsId),
    boards: allBoards.filter((b) => b.workspaceId === activeWs.id),
    archivedBoards: visible.filter((b) => b.workspaceId === activeWs.id && b.status === 'archived'),
    boardRole: (boardId) => {
      const b = data.boards.find((x) => x.id === boardId)
      return b ? boardRoleOf(data, b, user) : null
    },
    allBoards,
    members: wsMembers(data, activeWs.id),
    canSee: (b, name = user) => canSee(data, b, name),
    adminOn,
    openCard,
    showCard: (boardId, cardId) => {
      const b = allBoards.find((x) => x.id === boardId)
      if (!b) return warn('Bạn không còn quyền xem công việc này')
      if (b.workspaceId !== activeWs.id) setUi((u) => ({ ...u, ws: b.workspaceId }))
      // Phase 1 chưa có ngăn chi tiết card, mở bảng chứa card thay thế.
      if (!phase.cards) return void (location.hash = `#/board/${boardId}`)
      setOpenCard({ boardId, cardId })
    },
    closeCard: () => setOpenCard(null),
    modal,
    setModal,
    notify,
    toggleNav: () => setUi((u) => ({ ...u, nav: !u.nav })),
    toggleActivity: () => setUi((u) => ({ ...u, activity: !u.activity })),
    markSeen: (ids) => setUi((u) => ({ ...u, seen: Array.from(new Set([...u.seen, ...ids])).slice(-300) })),
    inviteLink: `${location.origin}${location.pathname}#/join/${activeWs.id}`,
  }

  return (
    <StoreContext.Provider value={store}>
      {children}
      {toast && (
        <div className={`toast ${toast.tone === 'error' ? 'error' : ''}`} role={toast.tone === 'error' ? 'alert' : 'status'}>
          {toast.tone === 'error' ? <AlertCircle size={15} /> : <Check size={15} />}
          {toast.msg}
        </div>
      )}
    </StoreContext.Provider>
  )
}
