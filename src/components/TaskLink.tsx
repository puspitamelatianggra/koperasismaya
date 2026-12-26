import type { LucideIcon } from "lucide-react"
import { ChevronRight } from "lucide-react"
import { Link } from "react-router"

type Props = { to: string; icon: LucideIcon; title: string; detail?: string }

/** Baris tugas di halaman Hari ini. */
export function TaskLink({ to, icon: Icon, title, detail }: Props) {
  return (
    <Link
      to={to}
      className="flex min-h-16 items-center gap-3 border-b border-line px-4 py-3 last:border-b-0 hover:bg-surface"
    >
      <Icon className="size-[1.25em] shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-body font-medium">{title}</span>
        {detail && <span className="block text-caption text-ink-muted">{detail}</span>}
      </span>
      <ChevronRight className="size-[1.25em] shrink-0 text-ink-muted" aria-hidden />
    </Link>
  )
}
