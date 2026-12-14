import type { Visibility } from '../../../types/domain'
import { palette } from '../../../shared/lib/colors'

export function ColorPicker({ value, onPick }: { value: string; onPick: (id: string) => void }) {
  return (
    <span className="field">
      Màu nhận diện
      <span className="swatches">
        {palette.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`swatch ${value === c.id ? 'on' : ''}`}
            style={{ background: c.hex }}
            title={c.label}
            aria-label={c.label}
            aria-pressed={value === c.id}
            onClick={() => onPick(c.id)}
          />
        ))}
      </span>
    </span>
  )
}

export function VisibilityField({ value, onChange }: { value: Visibility; onChange: (v: Visibility) => void }) {
  return (
    <label className="field">
      Quyền riêng tư
      <select value={value} onChange={(e) => onChange(e.target.value as Visibility)}>
        <option value="workspace">Workspace · mọi thành viên trong workspace xem được</option>
        <option value="private">Riêng tư · người được thêm vào bảng và Owner/Admin</option>
      </select>
    </label>
  )
}
