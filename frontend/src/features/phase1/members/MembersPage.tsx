import { useState } from 'react'
import { Check, Copy, Link2, Minus, Plus, Trash2 } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import { LIMITS, adminCount, boardRoleLabel, isWsAdmin, roleLabel } from '../../../store/access'
import type { Member, WsRole } from '../../../types/domain'
import { Avatar } from '../../../shared/ui'
import { boardPermissions, workspacePermissions, type PermRow } from './permissionMatrix'

export default function MembersPage() {
  const s = useStore()
  const ws = s.ws.id
  const [copied, setCopied] = useState(false)
  const wsBoards = s.data.boards.filter((b) => b.workspaceId === ws)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(s.inviteLink)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      s.notify('Trình duyệt chặn sao chép, hãy chọn và copy thủ công', 'error')
    }
  }

  // Người xem chỉ thấy tên các bảng mà chính mình cũng xem được.
  const seenBy = (name: string) => (s.isAdmin ? wsBoards : s.boards).filter((b) => s.canSee(b, name))

  // Liệt kê bảng người này vào được kèm vai trò trên từng bảng (cấp Board).
  const scopeLabel = (m: Member) => {
    const r = m.roles[ws]
    if (isWsAdmin(r)) return 'Board Admin trên mọi bảng, kể cả riêng tư'
    const list = seenBy(m.name)
    if (!list.length) return 'Chưa vào được bảng nào'
    return list
      .map((b) => {
        const br = b.memberRoles[m.name]
        return `${b.name} (${boardRoleLabel[br || 'board_member']})`
      })
      .join(', ')
  }

  // Admin không đổi được Owner và Admin khác. Owner đổi được mọi người trừ chính mình.
  const canManage = (m: Member) => {
    if (!s.isAdmin || m.name === s.user) return false
    const r = m.roles[ws]
    if (r === 'Owner') return false
    return r !== 'Admin' || s.role === 'Owner'
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Thành viên {s.ws.name}</h1>
          <p className="muted">
            Vai trò tính riêng theo từng workspace. {adminCount(s.data, ws)} Owner/Admin, tối đa {LIMITS.adminsPerWorkspace} Admin.
          </p>
        </div>
        {s.isAdmin ? (
          <button className="btn primary" onClick={() => s.setModal('invite')}>
            <Plus size={15} /> Mời thành viên
          </button>
        ) : (
          <span className="muted small">Chỉ Owner hoặc Admin mời được thành viên</span>
        )}
      </div>

      {s.isAdmin && (
        <section className="panel invite-panel">
          <div className="section-row">
            <h2>
              <Link2 size={14} /> Link mời vào workspace
            </h2>
            <button className="btn" onClick={copy}>
              {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Đã sao chép' : 'Sao chép link'}
            </button>
          </div>
          <input className="invite-link" readOnly value={s.inviteLink} onFocus={(e) => e.currentTarget.select()} aria-label="Link mời" />
          <p className="muted small">Link hết hạn sau 7 ngày. Mời bằng link hoạt động thật khi nối Firestore.</p>
        </section>
      )}

      <section className="panel table">
        <div className="trow thead four">
          <span>Thành viên</span>
          <span>Bảng và vai trò trên bảng</span>
          <span>Vai trò</span>
          <span />
        </div>
        {s.members.map((m) => {
          const r = m.roles[ws]
          const manage = canManage(m)
          return (
            <div className="trow four" key={m.email}>
              <span className="person">
                <Avatar name={m.name} size={30} />
                <span>
                  <b>
                    {m.name}
                    {m.name === s.user && <span className="guest-tag">Bạn</span>}
                  </b>
                  <small className="muted">
                    {m.email}
                    {m.pending && ' · Đã mời, chờ chấp nhận'}
                  </small>
                </span>
              </span>

              <span className="muted small">
                {scopeLabel(m)}
              </span>

              <span>
                {manage ? (
                  <select value={r} onChange={(e) => s.setMemberRole(m.name, e.target.value as WsRole)} aria-label={`Vai trò của ${m.name}`}>
                    <option value="Admin">Admin</option>
                    <option value="Member">Member</option>
                  </select>
                ) : (
                  <span className={`role-chip ${isWsAdmin(r) ? 'admin' : ''}`}>{roleLabel[r]}</span>
                )}
              </span>

              <span className="end">
                {manage && (
                  <button
                    className="icon-btn"
                    title={`Gỡ khỏi ${s.ws.name}`}
                    onClick={() => {
                      const open = seenBy(m.name)
                        .flatMap((b) => b.lists.flatMap((l) => l.cards))
                        .filter((c) => !c.archived && c.assignee === m.name).length
                      const warn = open ? `\n\n${m.name} đang phụ trách ${open} công việc. Hãy giao lại trước khi gỡ.` : ''
                      if (window.confirm(`Gỡ ${m.name} khỏi ${s.ws.name}? Quyền ở workspace khác giữ nguyên.${warn}`)) s.removeMember(m.name)
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </span>
            </div>
          )
        })}
      </section>

      <PermTable title="Cấp Workspace" cols={['Owner', 'Admin', 'Member']} rows={workspacePermissions} />
      <PermTable title="Cấp Board" cols={['Board Admin', 'Board Member', 'Board Viewer']} rows={boardPermissions} />
    </div>
  )
}

/** Bảng ma trận quyền: mỗi hàng là một thao tác, mỗi cột là một vai trò. */
function PermTable({ title, cols, rows }: { title: string; cols: string[]; rows: PermRow[] }) {
  return (
    <section className="panel table">
      <div className="trow thead perm">
        <span>{title}</span>
        {cols.map((c) => (
          <span key={c}>{c}</span>
        ))}
      </div>
      {rows.map((row) => (
        <div className="trow perm" key={row.action}>
          <span>
            {row.action}
            {row.note && <small className="muted block">{row.note}</small>}
          </span>
          {row.allow.map((ok, i) => (
            <span key={i} className={ok ? 'yes' : 'no'}>
              {ok ? <Check size={15} /> : <Minus size={15} />}
            </span>
          ))}
        </div>
      ))}
    </section>
  )
}
