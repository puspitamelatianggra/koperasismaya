import type { ReactNode } from "react"
import { CircleAlert, CircleCheck, Clock } from "lucide-react"
import { cn } from "@/lib/utils"

const ICONS = { success: CircleCheck, warning: CircleAlert, pending: Clock, error: CircleAlert } as const
const COLORS = { success: "text-success", warning: "text-warning", pending: "text-warning", error: "text-error" } as const

/** Status singkat: ikon + kalimat. Warna tidak pernah berdiri sendiri. */
export function StatusText({
  tone,
  children,
  className,
}: {
  tone: keyof typeof ICONS
  children: ReactNode
  className?: string
}) {
  const Icon = ICONS[tone]
  return (
    <span className={cn("inline-flex items-start gap-1.5 font-semibold", COLORS[tone], className)}>
      <Icon className="mt-[0.15em] size-[1.1em] shrink-0" aria-hidden />
      <span>{children}</span>
    </span>
  )
}

/** Status "kas hari ini" yang dipakai di Kas dan Ringkasan. */
export function DayClosedStatus({ closed }: { closed: boolean }) {
  return closed ? (
    <StatusText tone="success">Kas hari ini sudah ditutup</StatusText>
  ) : (
    <StatusText tone="pending">Kas hari ini belum ditutup</StatusText>
  )
}
