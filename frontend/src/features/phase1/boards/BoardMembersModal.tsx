import { useState } from 'react'
import { LogOut, Trash2, UserPlus } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import { LIMITS, boardAdminCount, boardRoleLabel, isGuestOn, isWsAdmin, roleLabel } from '../../../store/access'
import type { BoardRole } from '../../../types/domain'
import { Avatar, Modal } from '../../../shared/ui'

const ROLES: BoardRole[] = ['board_admin', 'board_member', 'viewer']

// SCR-BD-04: thành viên bảng. Board Admin mời, đổi vai trò, gỡ. Người khác chỉ xem và tự rời.
export default function BoardMembersModal({ boardId }: { boardId: string }) {
  const s = useStore()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<BoardRole>('board_member')
  const board = s.data.boards.find((b) => b.id === boardId)
  if (!board) return null

  // Bảng đã lưu trữ chỉ xem, không đổi thành viên.
  const admin = s.adminOn(boardId) && board.status === 'active'
  const ws = board.workspaceId
  const people = s.data.members
  const inherited = people.filter((m) => isWsAdmin(m.roles[ws]))
  const direct = people.filter((m) => board.memberRoles[m.name] && !isWsAdmin(m.roles[ws]))
  const byDefault = board.visibility === 'private' ? [] : people.filter((m) => m.roles[ws] === 'Member' && !board.memberRoles[m.name])
  const close = () => s.setModal(null)

  const invite = () => {
    if (s.addBoardMember(boardId, email, role)) {
      setEmail('')
      setRole('board_member')
    }
  }

  return (
    <Modal title={`Thành viên “${board.name}”`} sub="Người ngoài workspace được mời vào sẽ là Single-Board Guest, chỉ thấy bảng này." onClose={close}>
      {admin && (
        <div className="invite-row">
          <input
            type="email"
            autoFocus
            placeholder="Email người cần thêm"
            aria-label="Email người cần thêm"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && invite()}
          />
          <select value={role} onChange={(e) => setRole(e.target.value as BoardRole)} aria-label="Vai trò khi thêm">
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {boardRoleLabel[r]}
              </option>
            ))}
          </select>
          <button className="btn primary" disabled={!email.trim()} onClick={invite}>
            <UserPlus size={14} /> Thêm
          </button>
        </div>
      )}

      <ul className="member-list">
        {inherited.map((m) => (
          <li key={m.name}>
            <Avatar name={m.name} size={28} />
            <span className="who">
              <b>{m.name}</b>
              <small className="muted">{roleLabel[m.roles[ws]]} workspace · luôn là Board Admin</small>
            </span>
            <span className="role-chip admin">Board Admin</span>
          </li>
        ))}
        {direct.map((m) => {
          const r = board.memberRoles[m.name]
          const guest = isGuestOn(s.data, board, m.name)
          const self = m.name === s.user
          return (
            <li key={m.name}>
              <Avatar name={m.name} size={28} />
              <span className="who">
                <b>
                  {m.name}
                  {guest && <span className="guest-tag">Khách</span>}
                  {self && <span className="guest-tag">Bạn</span>}
                </b>
                <small className="muted">
                  {m.email}
                  {m.pending && ' · chờ đăng ký'}
                </small>
              </span>
              {admin && !self ? (
                <select value={r} onChange={(e) => s.setBoardRole(boardId, m.name, e.target.value as BoardRole)} aria-label={`Vai trò của ${m.name} trên bảng`}>
                  {ROLES.filter((x) => !guest || x !== 'board_admin').map((x) => (
                    <option key={x} value={x}>
                      {boardRoleLabel[x]}
                    </option>
                  ))}
                </select>
              ) : (
                <span className={`role-chip ${r === 'board_admin' && !guest ? 'admin' : ''}`}>{boardRoleLabel[guest && r === 'board_admin' ? 'board_member' : r]}</span>
              )}
              {(admin || self) && (
                <button
                  className="icon-btn"
                  title={self ? 'Rời bảng' : `Gỡ ${m.name} khỏi bảng`}
                  aria-label={self ? 'Rời bảng' : `Gỡ ${m.name} khỏi bảng`}
                  onClick={() => {
                    s.removeBoardMember(boardId, m.name)
                    if (self) close()
                  }}
                >
                  {self ? <LogOut size={15} /> : <Trash2 size={15} />}
                </button>
              )}
            </li>
          )
        })}
      </ul>

      {byDefault.length > 0 && (
        <p className="muted small">
          {byDefault.length} thành viên workspace khác vào được với vai trò Board Member mặc định vì bảng {board.visibility === 'public' ? 'public' : 'mở cho cả workspace'}.
        </p>
      )}
      <p className={`small ${boardAdminCount(board) >= LIMITS.boardAdminsPerBoard ? 'field-error' : 'muted'}`}>
        {boardAdminCount(board)}/{LIMITS.boardAdminsPerBoard} Board Admin được gán riêng. Đổi quyền có hiệu lực ngay với người bị đổi.
      </p>
    </Modal>
  )
}
