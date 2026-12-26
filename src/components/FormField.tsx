import type { ReactNode } from "react"
import { CircleAlert } from "lucide-react"

type Props = {
  label: string
  hint?: string
  error?: string
  children: ReactNode
}

/** Label di atas isian, petunjuk di bawahnya. Galat memakai ikon dan kalimat, bukan warna saja. */
export function FormField({ label, hint, error, children }: Props) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-body font-semibold">{label}</span>
      {children}
      {hint && !error && <span className="text-caption text-ink-muted">{hint}</span>}
      {error && (
        <span className="flex items-start gap-1.5 text-caption font-medium text-error">
          <CircleAlert className="mt-0.5 size-[1.1em] shrink-0" aria-hidden />
          {error}
        </span>
      )}
    </label>
  )
}
