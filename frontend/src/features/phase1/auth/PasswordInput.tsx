import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

type Props = {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  autoComplete: 'current-password' | 'new-password'
  invalid?: boolean
  onEnter?: () => void
  id: string
}

/** Ô mật khẩu có nút hiện/ẩn (BA: toggle hiện/ẩn ở SCR-AUTH-01 và 03). */
export function PasswordInput({ value, onChange, placeholder, autoComplete, invalid, onEnter, id }: Props) {
  const [show, setShow] = useState(false)
  return (
    <span className="pw-wrap">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={invalid}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onEnter?.()}
      />
      <button type="button" className="pw-toggle" onClick={() => setShow((s) => !s)} aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
        {show ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </span>
  )
}
