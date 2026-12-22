import type { ReactNode } from "react"

type Props = {
  label: string
  hint?: string
  error?: string
  children: ReactNode
}

export function FormField({ label, hint, error, children }: Props) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-body font-medium">{label}</span>
      {children}
      {hint && !error && <span className="text-caption text-ink-muted">{hint}</span>}
      {error && <span className="text-caption text-error">{error}</span>}
    </label>
  )
}
