import { useState } from 'react'
import { AlertTriangle, Trash2 } from 'lucide-react'
import { useStore } from '../../../store/StoreProvider'
import { roleLabel } from '../../../store/access'
import { WS_LIMITS, WS_NAME_ERROR } from '../../../store/actions/workspaceActions'
import DeleteWorkspaceModal from './DeleteWorkspaceModal'

/**
 * SCR-WS-03 Cài đặt workspace. Theo BA chỉ Owner và Admin vào được.
 * Owner, Admin sửa tên và mô tả. Vùng nguy hiểm (xóa workspace) chỉ Owner thấy.
 * Chuyển Owner, đổi hiển thị và tab Invite Link chưa nằm trong thẻ này.
 */
export default function WorkspaceSettingsPage() {
  const s = useStore()
  if (s.role !== 'Owner' && s.role !== 'Admin') {
    return (
      <div className="page">
        <h1>Không mở được cài đặt</h1>
        <p className="muted">
          Chỉ Owner hoặc Admin của {s.ws.name} vào được trang này. <a href="#/">Về trang tổng quan</a>
        </p>
      </div>
    )
  }
  return <SettingsForm />
}

function SettingsForm() {
  const s = useStore()
  const ws = s.ws
  const isOwner = s.role === 'Owner'

  const [name, setName] = useState(ws.name)
  const [desc, setDesc] = useState(ws.desc)
  const [nameError, setNameError] = useState('')
  const [confirming, setConfirming] = useState(false)

  const trimmed = name.trim()
  const dirty = trimmed !== ws.name || desc.trim() !== ws.desc
  const owner = s.members.find((m) => m.roles[ws.id] === 'Owner')
  const boardCount = s.data.boards.filter((b) => b.workspaceId === ws.id && b.status === 'active').length
  const archivedCount = s.data.boards.filter((b) => b.workspaceId === ws.id && b.status === 'archived').length

  const save = () => {
    if (trimmed.length < WS_LIMITS.nameMin || trimmed.length > WS_LIMITS.name) return setNameError(WS_NAME_ERROR)
    setNameError('')
    if (s.updateWorkspace(ws.id, { name: trimmed, desc })) {
      setName(trimmed)
      setDesc(desc.trim())
    }
  }

  const reset = () => {
    setName(ws.name)
    setDesc(ws.desc)
    setNameError('')
  }

  return (
    <div className="page settings-page">
      <div className="page-head">
        <div>
          <h1>Cài đặt workspace</h1>
          <p className="muted">
            Bạn là {roleLabel[s.role]} của {ws.name}.{' '}
            {isOwner ? 'Bạn sửa được thông tin chung và xóa workspace.' : 'Admin sửa được thông tin chung. Xóa workspace chỉ Owner làm được.'}
          </p>
        </div>
      </div>

      <section className="panel settings-panel">
        <h2>Thông tin chung</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
          noValidate
        >
          <label className="field" htmlFor="ws-name">
            Tên workspace
            <input
              id="ws-name"
              value={name}
              maxLength={WS_LIMITS.name}
              aria-invalid={!!nameError}
              aria-describedby={nameError ? 'ws-name-error' : undefined}
              onChange={(e) => {
                setName(e.target.value)
                if (nameError) setNameError('')
              }}
            />
            <span className="field-foot">
              {nameError ? (
                <span id="ws-name-error" className="field-error">
                  {nameError}
                </span>
              ) : (
                <span />
              )}
              <span className="muted">
                {name.length}/{WS_LIMITS.name}
              </span>
            </span>
          </label>

          <label className="field" htmlFor="ws-desc">
            Mô tả
            <textarea
              id="ws-desc"
              rows={3}
              value={desc}
              maxLength={WS_LIMITS.desc}
              placeholder="Workspace này dùng cho việc gì, của team nào"
              onChange={(e) => setDesc(e.target.value)}
            />
            <span className="field-foot">
              <span />
              <span className="muted">
                {desc.length}/{WS_LIMITS.desc}
              </span>
            </span>
          </label>

          <div className="form-actions">
            <button type="button" className="btn" disabled={!dirty} onClick={reset}>
              Hủy thay đổi
            </button>
            <button type="submit" className="btn primary" disabled={!dirty || !trimmed}>
              Lưu thay đổi
            </button>
          </div>
        </form>
      </section>

      <section className="panel settings-panel">
        <h2>Tổng quan</h2>
        <dl className="facts">
          <div>
            <dt>Owner</dt>
            <dd>{owner?.name ?? 'Chưa rõ'}</dd>
          </div>
          <div>
            <dt>Thành viên</dt>
            <dd>{s.members.length}</dd>
          </div>
          <div>
            <dt>Bảng đang hoạt động</dt>
            <dd>{boardCount}</dd>
          </div>
          <div>
            <dt>Bảng đã lưu trữ</dt>
            <dd>{archivedCount}</dd>
          </div>
        </dl>
      </section>

      {isOwner && (
        <section className="panel settings-panel danger-zone" aria-labelledby="danger-title">
          <h2 id="danger-title">
            <AlertTriangle size={14} /> Xóa workspace
          </h2>
          <div className="danger-row">
            <p className="muted">
              Workspace bị xóa sẽ không còn hiện với bất kỳ thành viên nào. {boardCount} bảng đang hoạt động được lưu trữ và không mở lại được từ giao diện.
            </p>
            <button className="btn danger-solid" onClick={() => setConfirming(true)}>
              <Trash2 size={14} /> Xóa workspace
            </button>
          </div>
        </section>
      )}

      {confirming && <DeleteWorkspaceModal boardCount={boardCount} onClose={() => setConfirming(false)} />}
    </div>
  )
}
