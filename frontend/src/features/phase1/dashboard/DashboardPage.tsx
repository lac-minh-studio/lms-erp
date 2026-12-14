import { ChevronRight, Plus, UserPlus } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import { roleLabel } from '../../../store/access'
import { boardProgress, cardRows, isDoneRow } from '../../../store/selectors'
import { daysUntil, todayText } from '../../../shared/lib/date'
import { Avatar, DueChip } from '../../../shared/ui'
import type { CardRow } from '../../../types/domain'

/** Tổng quan của workspace đang mở. */
export default function DashboardPage() {
  const s = useStore()
  const boards = s.boards
  const rows = cardRows(boards)
  const mine = rows.filter((r) => r.card.assignee === s.user && !isDoneRow(r)).sort((a, z) => (a.card.due || '9').localeCompare(z.card.due || '9'))
  const doneMine = rows.filter((r) => r.card.assignee === s.user && isDoneRow(r)).length
  const approve = rows.filter((r) => r.board.approveList === r.list.id && s.adminOn(r.board.id))
  const showApprove = boards.some((b) => s.adminOn(b.id))

  const overdue = mine.filter((r) => r.card.due && daysUntil(r.card.due) < 0).length
  const soon = mine.filter((r) => r.card.due && daysUntil(r.card.due) >= 0 && daysUntil(r.card.due) <= 3).length
  const firstName = s.user.split(' ').slice(-1)[0]
  const ids = new Set(boards.map((b) => b.id))
  const logs = s.data.logs.filter((l) => ids.has(l.boardId)).slice(0, 6)

  const stats = [
    { label: 'Việc đang mở', value: mine.length },
    { label: 'Quá hạn', value: overdue, warn: overdue > 0 },
    { label: 'Hạn trong 3 ngày', value: soon },
    showApprove ? { label: 'Chờ duyệt', value: approve.length } : { label: 'Đã hoàn thành', value: doneMine },
  ]

  const rowEl = (r: CardRow) => (
    <button key={r.card.id} className="task-row" onClick={() => s.showCard(r.board.id, r.card.id)}>
      <span className="task-row-main">
        <span className="task-row-title">{r.card.title}</span>
        <span className="task-row-where">
          {r.board.name} · {r.list.title}
        </span>
      </span>
      <DueChip due={r.card.due} />
      <Avatar name={r.card.assignee} size={22} />
    </button>
  )

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Xin chào, {firstName}</h1>
          <p className="muted">
            {s.ws.name} · {roleLabel[s.role]} · {todayText()}
          </p>
        </div>
      </div>

      {!boards.length ? (
        <div className="empty-state">
          <h2>{s.ws.name} chưa có bảng nào</h2>
          <p className="muted">
            {s.role === 'Guest'
              ? 'Bạn là khách của workspace này và chưa được mời vào bảng nào.'
              : 'Bắt đầu bằng một bảng cho team, sau đó mời thành viên vào workspace.'}
          </p>
          {s.role !== 'Guest' && (
            <div className="empty-actions">
              <button className="btn primary" onClick={() => s.setModal('newBoard')}>
                <Plus size={15} /> Tạo bảng đầu tiên
              </button>
              {s.isAdmin && (
                <button className="btn" onClick={() => s.setModal('invite')}>
                  <UserPlus size={15} /> Mời thành viên
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="stats">
            {stats.map((x) => (
              <div className="stat" key={x.label}>
                <span className="stat-label">{x.label}</span>
                <span className={`stat-value ${x.warn ? 'warn' : ''}`}>{x.value}</span>
              </div>
            ))}
          </div>

          <div className="dash-grid">
            <div className="dash-col">
              <section className="panel">
                <h2>Việc của tôi</h2>
                {mine.length ? mine.map(rowEl) : <p className="empty">Bạn chưa có việc nào đang mở ở workspace này.</p>}
              </section>
              {showApprove && (
                <section className="panel">
                  <h2>Chờ duyệt</h2>
                  {approve.length ? approve.map(rowEl) : <p className="empty">Không có công việc nào chờ duyệt.</p>}
                </section>
              )}
            </div>

            <div className="dash-col side">
              <section className="panel">
                <h2>Tiến độ các bảng</h2>
                {boards.map((b) => {
                  const p = boardProgress(b)
                  return (
                    <a className="progress-row" href={`#/board/${b.id}`} key={b.id}>
                      <span className="progress-top">
                        <b>{b.name}</b>
                        <span className="muted">
                          {p.done}/{p.total} xong
                        </span>
                        <ChevronRight size={14} />
                      </span>
                      <span className="bar" aria-label={`${p.pct}% hoàn thành`}>
                        <i style={{ width: `${p.pct}%` }} />
                      </span>
                    </a>
                  )
                })}
              </section>

              <section className="panel">
                <h2>Hoạt động gần đây</h2>
                {logs.map((l) => (
                  <div className="log-row" key={l.id}>
                    <Avatar name={l.by} size={24} />
                    <p>
                      <b>{l.by}</b> {l.text}
                      <small>
                        {l.time} · {boards.find((b) => b.id === l.boardId)?.name}
                      </small>
                    </p>
                  </div>
                ))}
                {!logs.length && <p className="empty">Chưa có hoạt động trong workspace này.</p>}
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
