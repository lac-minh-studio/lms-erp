import { dueInfo } from '../lib/date'

export function DueChip({ due }: { due: string }) {
  const info = dueInfo(due)
  if (!info) return null
  const title = info.overdue ? `Quá hạn ${-info.days} ngày` : info.soon ? 'Sắp đến hạn' : 'Deadline'
  return (
    <span className={`due ${info.overdue ? 'overdue' : ''}`} title={title}>
      {info.text}
    </span>
  )
}
