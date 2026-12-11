import type { ReactNode } from 'react'

export function StatusBadge({ status, children }: { status: string; children?: ReactNode }) {
  const value = status.toLowerCase()
  const tone = value === 'confirmed' || value === 'verified' || value === 'match'
    ? 'border-ok-border bg-ok-bg text-ok-text'
    : value === 'pending' ? 'border-warn-border bg-warn-bg text-warn-text' : 'border-danger-border bg-danger-bg text-danger-text'
  return <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium capitalize ${tone}`}><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />{children ?? status}</span>
}
