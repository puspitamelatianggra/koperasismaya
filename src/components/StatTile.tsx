import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type Props = {
  label: string
  value: ReactNode
  note?: ReactNode
  /** Angka terpenting di layar: huruf paling besar dan stabilo kuning. */
  primary?: boolean
  /** Matikan stabilo kalau angka lain di layar yang sama lebih penting. */
  highlight?: boolean
  className?: string
  children?: ReactNode
}

/** Kotak angka di dashboard. Dipakai di dalam <dl>. */
export function StatTile({ label, value, note, primary = false, highlight = primary, className, children }: Props) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5 rounded-[14px] border border-line bg-card p-4 md:p-5", className)}>
      <dt className="text-caption font-semibold text-ink-muted">{label}</dt>
      <dd
        className={cn(
          "tabular-nums",
          primary ? "text-display font-extrabold tracking-[-0.02em]" : "text-figure font-bold",
        )}
      >
        {highlight ? <span className="stabilo">{value}</span> : value}
      </dd>
      {note && <dd className="text-caption text-ink-muted">{note}</dd>}
      {children}
    </div>
  )
}
