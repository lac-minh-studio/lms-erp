export function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  const pick = parts.length > 1 ? parts.slice(-2) : parts
  return pick.map((p) => p[0]).join('').toUpperCase()
}

export function Avatar({ name, size = 26 }: { name: string; size?: number }) {
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.38)) }} title={name} aria-label={name}>
      {initials(name)}
    </span>
  )
}
