import type { LucideIcon } from "lucide-react"
import { Link } from "react-router"
import { cn } from "@/lib/utils"

type Props = {
  to: string
  icon: LucideIcon
  title: string
  detail: string
  /** Kartu utama: tugas yang paling sering dipakai. */
  primary?: boolean
  className?: string
}

/** Kartu tugas di halaman Hari ini. */
export function TaskCard({ to, icon: Icon, title, detail, primary = false, className }: Props) {
  return (
    <Link
      to={to}
      className={cn(
        "group flex min-h-32 flex-col justify-between gap-4 rounded-[20px] p-4 transition-colors sm:p-5",
        primary ? "bg-nav text-white hover:bg-nav/90" : "bg-surface text-ink hover:bg-surface/70",
        className,
      )}
    >
      <span
        className={cn(
          "flex size-11 items-center justify-center rounded-[12px]",
          primary ? "bg-highlight text-ink" : "bg-card text-ink",
        )}
      >
        <Icon className="size-[1.4em]" aria-hidden />
      </span>
      <span className="flex flex-col gap-1">
        <span className={cn("font-semibold", primary ? "text-subtitle" : "text-body")}>{title}</span>
        <span className={cn("text-caption", primary ? "text-on-nav" : "text-ink-muted")}>{detail}</span>
      </span>
    </Link>
  )
}
