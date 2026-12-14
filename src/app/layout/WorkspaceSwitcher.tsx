import { Check, ChevronsUpDown, Layers, Plus } from 'lucide-react'
import { useStore } from '../../store/StoreProvider'
import { roleLabel } from '../../store/access'
import { colorHex } from '../../shared/lib/colors'
import { Popover } from '../../shared/ui'
import { go } from '../router'

/** Bộ chuyển workspace ở đầu sidebar: đổi workspace, xem tất cả, tạo mới. */
export function WorkspaceSwitcher() {
  const s = useStore()
  const mark = (color: string, name: string) => (
    <span className="brand-mark" style={{ background: colorHex(color) }}>
      {name.slice(0, 1).toUpperCase()}
    </span>
  )

  return (
    <Popover
      align="left"
      trigger={({ toggle, open }) => (
        <button className="brand ws-switch" onClick={toggle} aria-expanded={open} aria-label="Đổi workspace">
          {mark(s.ws.color, s.ws.name)}
          <span>
            <b>{s.ws.name}</b>
            <small>{s.hasWorkspace ? `${roleLabel[s.role]} · ${s.boards.length} bảng` : 'Bấm để tạo workspace'}</small>
          </span>
          <ChevronsUpDown size={14} className="muted" />
        </button>
      )}
    >
      {(close) => (
        <div className="menu wide ws-menu">
          <span className="menu-hint">Bảng, thành viên và nhật ký tính theo workspace đang mở.</span>
          {s.workspaces.map((w) => {
            const r = s.roleIn(w.id)
            return (
              <button
                key={w.id}
                className={`menu-item ${w.id === s.ws.id ? 'on' : ''}`}
                onClick={() => {
                  s.setWs(w.id)
                  close()
                  go('#/')
                }}
              >
                {mark(w.color, w.name)}
                <span>
                  <b>{w.name}</b>
                  <small className="muted">{r ? roleLabel[r] : ''} · {w.desc || 'Chưa có mô tả'}</small>
                </span>
                {w.id === s.ws.id && <Check size={14} />}
              </button>
            )
          })}
          <hr />
          <button
            className="menu-item"
            onClick={() => {
              close()
              go('#/workspaces')
            }}
          >
            <span className="menu-line">
              <Layers size={14} /> Xem tổng quan tất cả workspace
            </span>
          </button>
          <button
            className="menu-item"
            onClick={() => {
              close()
              s.setModal('newWorkspace')
            }}
          >
            <span className="menu-line">
              <Plus size={14} /> Tạo workspace mới
            </span>
          </button>
        </div>
      )}
    </Popover>
  )
}
