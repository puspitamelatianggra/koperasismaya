import type { LucideIcon } from "lucide-react"
import { ChevronRight } from "lucide-react"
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

/**
 * Kartu tugas di halaman Hari ini. Panah kanan menandai bahwa kartu
 * membuka halaman lain, bukan hiasan.
 */
export function TaskCard({ to, icon: Icon, title, detail, primary = false, className }: Props) {
  return (
    <Link
      to={to}
      className={cn(
        "group flex items-center gap-4 rounded-[14px] transition-colors",
        primary
          ? "bg-primary p-5 text-white hover:bg-primary-hover active:bg-ink md:p-6"
          : "border border-line bg-card p-4 text-ink hover:border-primary/40 hover:bg-surface/50 active:bg-surface",
        className,
      )}
    >
      <span
        className={cn(
          "flex shrink-0 items-center justify-center rounded-[12px]",
          primary ? "size-14 bg-highlight text-ink" : "size-12 bg-surface text-primary",
        )}
      >
        <Icon className={primary ? "size-7" : "size-6"} aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className={cn("font-bold", primary ? "text-subtitle" : "text-body")}>{title}</span>
        <span className={cn(primary ? "text-body text-white/85" : "text-caption text-ink-muted")}>{detail}</span>
      </span>
      <ChevronRight
        className={cn(
          "size-6 shrink-0 transition-transform group-hover:translate-x-0.5",
          primary ? "text-white/85" : "text-ink-muted",
        )}
        aria-hidden
      />
    </Link>
  )
}
