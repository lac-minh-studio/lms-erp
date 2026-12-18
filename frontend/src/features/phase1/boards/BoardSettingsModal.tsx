import { useState } from 'react'
import { useStore } from '../../../store/StoreProvider'
import { LIMITS, boardRoleLabel, isWsAdmin, roleLabel } from '../../../store/access'
import type { Board, BoardRole, Visibility } from '../../../types/domain'
import { Modal } from '../../../shared/ui'
import { ColorPicker, VisibilityField } from './BoardFields'

/** SCR-BD-04 (Phase 1): sửa tên, mô tả, màu, chế độ hiển thị và vai trò từng người trên bảng. */
export default function BoardSettingsModal({ boardId }: { boardId: string }) {
  const s = useStore()
  const board = s.data.boards.find((b) => b.id === boardId)
  const [name, setName] = useState(board?.name ?? '')
  const [desc, setDesc] = useState(board?.desc ?? '')
  const [color, setColor] = useState(board?.color ?? 'slate')
  const [visibility, setVisibility] = useState<Visibility>(board?.visibility ?? 'workspace')
  const [roles, setRoles] = useState<Board['memberRoles']>(board?.memberRoles ?? {})
  if (!board) return null

  const wsAdmins = s.members.filter((m) => isWsAdmin(m.roles[board.workspaceId]))
  const others = s.members.filter((m) => !isWsAdmin(m.roles[board.workspaceId]) && !m.pending)
  const adminTotal = Object.values(roles).filter((r) => r === 'board_admin').length
  // Không chọn vai trò riêng: bảng Workspace thì mặc định Board Member, bảng Riêng tư thì không vào được.
  const fallback = visibility === 'workspace' ? 'Mặc định: Board Member' : 'Không vào được'

  const pick = (n: string, v: string) =>
    setRoles((r) => {
      const { [n]: _old, ...rest } = r
      void _old
      return v ? { ...rest, [n]: v as BoardRole } : rest
    })

  const submit = () => {
    if (adminTotal > LIMITS.boardAdminsPerBoard) return s.notify(`Mỗi bảng tối đa ${LIMITS.boardAdminsPerBoard} Board Admin`, 'error')
    s.updateBoard(board.id, { name, desc, color, visibility, memberRoles: roles })
    s.setModal(null)
  }

  return (
    <Modal title="Cài đặt bảng" sub="Đổi tên, màu nhận diện, chế độ hiển thị và vai trò của từng người trên bảng." onClose={() => s.setModal(null)}>
      <label className="field">
        Tên bảng
        <input autoFocus maxLength={100} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
      </label>
      <label className="field">
        Mô tả
        <input value={desc} onChange={(e) => setDesc(e.target.value)} />
      </label>
      <ColorPicker label="Màu nền" value={color} onPick={setColor} />
      <VisibilityField value={visibility} onChange={setVisibility} />

      <span className="field">
        Vai trò trên bảng
        <span className="role-table">
          {wsAdmins.map((m) => (
            <span className="role-row" key={m.name}>
              <span>
                {m.name} <small className="muted">· {roleLabel[m.roles[board.workspaceId]]} workspace</small>
              </span>
              <span className="role-chip admin">Board Admin</span>
            </span>
          ))}
          {others.map((m) => (
            <span className="role-row" key={m.name}>
              <span>{m.name}</span>
              <select value={roles[m.name] ?? ''} onChange={(e) => pick(m.name, e.target.value)} aria-label={`Vai trò của ${m.name} trên bảng`}>
                <option value="">{fallback}</option>
                {(['board_admin', 'board_member', 'viewer'] as const).map((r) => (
                  <option key={r} value={r}>
                    {boardRoleLabel[r]}
                  </option>
                ))}
              </select>
            </span>
          ))}
        </span>
        <small className={adminTotal > LIMITS.boardAdminsPerBoard ? 'field-error' : 'muted'}>
          {adminTotal}/{LIMITS.boardAdminsPerBoard} Board Admin được gán riêng. Owner và Admin workspace luôn là Board Admin, không tính vào giới hạn.
        </small>
      </span>

      <div className="modal-actions">
        <button className="btn" onClick={() => s.setModal(null)}>
          Hủy
        </button>
        <button className="btn primary" disabled={!name.trim()} onClick={submit}>
          Lưu thay đổi
        </button>
      </div>
    </Modal>
  )
}
