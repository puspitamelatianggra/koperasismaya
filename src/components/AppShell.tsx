import type { ReactNode } from "react"
import { NavLink } from "react-router"
import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

export type ShellNavItem = { path: string; label: string; icon: LucideIcon }

type Props = {
  items: ShellNavItem[]
  userName: string
  children: ReactNode
}

/** HP: menu bawah. Laptop (md ke atas): menu samping, isi di kanan. */
export function AppShell({ items, userName, children }: Props) {
  return (
    <div className="min-h-dvh md:flex">
      <aside className="hidden w-60 shrink-0 border-r border-line bg-surface md:flex md:flex-col">
        <div className="border-b border-line px-4 py-4">
          <p className="text-subtitle font-semibold">Koperasi Sekolah</p>
          <p className="truncate text-caption text-ink-muted">{userName}</p>
        </div>
        <nav className="flex flex-col gap-1 p-2" aria-label="Menu utama">
          {items.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  "flex min-h-12 items-center gap-3 rounded-[6px] px-3 text-body",
                  isActive ? "bg-base font-medium text-ink" : "text-ink-muted hover:bg-base hover:text-ink",
                )
              }
            >
              <item.icon className="h-5 w-5" aria-hidden />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="mx-auto w-full max-w-3xl px-4 pt-6 pb-28 md:px-8 md:pt-8 md:pb-8">{children}</main>

      <nav
        className="fixed inset-x-0 bottom-0 flex overflow-x-auto border-t border-line bg-base pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label="Menu utama"
      >
        {items.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              cn(
                "flex min-h-16 min-w-[72px] flex-1 flex-col items-center justify-center gap-1 text-caption",
                isActive ? "font-medium text-ink" : "text-ink-muted",
              )
            }
          >
            <item.icon className="h-5 w-5" aria-hidden />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
