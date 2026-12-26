import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type Props = {
  label: string
  value: ReactNode
  note?: ReactNode
  /** Angka terpenting di layar: latar hitam. */
  primary?: boolean
  className?: string
}

/** Kotak angka di dashboard. */
export function StatTile({ label, value, note, primary = false, className }: Props) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1 rounded-[20px] p-4",
        primary ? "bg-nav text-white" : "bg-card",
        className,
      )}
    >
      <dt className={cn("text-caption", primary ? "text-on-nav" : "text-ink-muted")}>{label}</dt>
      <dd className="text-title font-semibold tabular-nums">{value}</dd>
      {note && <dd className={cn("text-caption", primary ? "text-on-nav" : "text-ink-muted")}>{note}</dd>}
    </div>
  )
}
