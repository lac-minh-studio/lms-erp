import { ArrowRight, FolderKanban, Plus, Users } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import { accessLabel, roleLabel } from '../../../store/access'
import { cardRows, isDoneRow, summarizeWorkspace } from '../../../store/selectors'
import { colorHex } from '../../../shared/lib/colors'
import { daysUntil, todayText } from '../../../shared/lib/date'
import { Avatar, DueChip } from '../../../shared/ui'
import { go } from '../../../app/router'

/** Trang ngoài cùng: so sánh nhanh mọi workspace người dùng tham gia và việc của họ ở từng nơi. */
export default function AllWorkspacesPage() {
  const s = useStore()
  const summaries = s.workspaces.map((w) => summarizeWorkspace(s.data, w, s.user))
  const myRows = cardRows(s.allBoards)
    .filter((r) => !isDoneRow(r) && r.card.assignee === s.user)
    .sort((a, z) => (a.card.due || '9').localeCompare(z.card.due || '9'))

  const totals = [
    { label: 'Workspace', value: summaries.length },
    { label: 'Bảng xem được', value: s.allBoards.length },
    { label: 'Việc đang mở', value: summaries.reduce((n, x) => n + x.open, 0) },
    { label: 'Việc của tôi', value: myRows.length },
    { label: 'Quá hạn', value: myRows.filter((r) => r.card.due && daysUntil(r.card.due) < 0).length, warn: true },
  ]

  const enter = (wsId: string, path = '#/') => {
    s.setWs(wsId)
    go(path)
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Tất cả workspace</h1>
          <p className="muted">
            {s.user} · {todayText()}
          </p>
        </div>
        <button className="btn primary" onClick={() => s.setModal('newWorkspace')}>
          <Plus size={15} /> Tạo workspace
        </button>
      </div>

      <div className="stats five">
        {totals.map((x) => (
          <div className="stat" key={x.label}>
            <span className="stat-label">{x.label}</span>
            <span className={`stat-value ${x.warn && x.value > 0 ? 'warn' : ''}`}>{x.value}</span>
          </div>
        ))}
      </div>

      {s.sharedBoards.length > 0 && (
        <section className="panel shared-boards">
          <h2>Bảng được chia sẻ với bạn</h2>
          <p className="muted small">Bạn là khách của các bảng này, không thuộc workspace chứa bảng.</p>
          <ul>
            {s.sharedBoards.map((b) => (
              <li key={b.id}>
                <span className="board-dot" style={{ background: colorHex(b.color) }} aria-hidden />
                <a href={`#/board/${b.id}`}>{b.name}</a>
                <span className="role-chip">{accessLabel(s.data, b, s.user)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="ws-grid">
        {summaries.map((x) => {
          const hex = colorHex(x.ws.color)
          const current = x.ws.id === s.ws.id
          return (
            <article className={`ws-tile ${current ? 'current' : ''}`} key={x.ws.id} style={{ ['--ws' as string]: hex }}>
              <header className="ws-tile-head">
                <span className="brand-mark" style={{ background: hex }}>
                  {x.ws.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="ws-tile-title">
                  <h2>{x.ws.name}</h2>
                  <small className="muted">{x.ws.desc || 'Chưa có mô tả'}</small>
                </span>
                <span className={`role-chip ${x.role === 'Owner' || x.role === 'Admin' ? 'admin' : ''}`}>{x.role ? roleLabel[x.role] : ''}</span>
              </header>

              <dl className="ws-metrics">
                <div>
                  <dt>Bảng</dt>
                  <dd>{x.boards.length}</dd>
                </div>
                <div>
                  <dt>Thành viên</dt>
                  <dd>{x.members}</dd>
                </div>
                <div>
                  <dt>Việc mở</dt>
                  <dd>{x.open}</dd>
                </div>
                <div>
                  <dt>Quá hạn</dt>
                  <dd className={x.overdue ? 'warn' : ''}>{x.overdue}</dd>
                </div>
              </dl>

              <span className="bar" aria-label={`${x.pct}% hoàn thành`}>
                <i style={{ width: `${x.pct}%`, background: hex }} />
              </span>
              <small className="muted">
                {x.pct}% công việc đã xong · {x.mine} việc của bạn
              </small>

              <div className="ws-boards">
                {x.boards.slice(0, 4).map((b) => (
                  <button key={b.id} className="ws-board-chip" onClick={() => enter(x.ws.id, `#/board/${b.id}`)}>
                    <span className="board-dot" style={{ background: colorHex(b.color) }} /> {b.name}
                  </button>
                ))}
                {x.boards.length > 4 && <span className="muted small">+{x.boards.length - 4} bảng</span>}
                {!x.boards.length && <span className="muted small">Chưa có bảng nào.</span>}
              </div>

              <p className="ws-last">
                {x.lastLog ? (
                  <>
                    <Avatar name={x.lastLog.by} size={20} />
                    <span>
                      <b>{x.lastLog.by}</b> {x.lastLog.text}
                    </span>
                  </>
                ) : (
                  <span className="muted">Chưa có hoạt động.</span>
                )}
              </p>

              <footer className="ws-tile-actions">
                {current && <span className="current-tag">Đang mở</span>}
                <button className="btn" onClick={() => enter(x.ws.id, '#/members')}>
                  <Users size={14} /> Thành viên
                </button>
                <button className="btn" onClick={() => enter(x.ws.id, '#/boards')}>
                  <FolderKanban size={14} /> Bảng
                </button>
                <button className="btn primary" onClick={() => enter(x.ws.id)}>
                  Vào workspace <ArrowRight size={14} />
                </button>
              </footer>
            </article>
          )
        })}
      </div>

      <section className="panel">
        <h2>Việc của tôi ở mọi workspace</h2>
        {myRows.slice(0, 12).map((r) => (
          <button key={r.card.id} className="task-row" onClick={() => s.showCard(r.board.id, r.card.id)}>
            <span className="task-row-main">
              <span className="task-row-title">{r.card.title}</span>
              <span className="task-row-where">
                <i className="ws-dot" style={{ background: colorHex(s.data.workspaces.find((w) => w.id === r.board.workspaceId)?.color ?? 'slate') }} />
                {s.data.workspaces.find((w) => w.id === r.board.workspaceId)?.name} · {r.board.name} · {r.list.title}
              </span>
            </span>
            <DueChip due={r.card.due} />
          </button>
        ))}
        {!myRows.length && <p className="empty">Bạn chưa có việc nào đang mở ở các workspace.</p>}
      </section>
    </div>
  )
}
