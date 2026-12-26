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

/**
 * Laptop (md ke atas): menu samping hitam, isi di kanan.
 * HP: menu bawah hitam. Menu aktif = pil biru muda.
 */
export function AppShell({ items, userName, children }: Props) {
  return (
    <div className="min-h-dvh md:flex">
      <aside className="hidden shrink-0 md:sticky md:top-0 md:block md:h-dvh md:w-64 md:p-3">
        <div className="flex h-full flex-col rounded-[24px] bg-nav text-on-nav">
          <div className="px-5 pt-6 pb-5">
            <p className="text-subtitle font-semibold text-white">Koperasi Sekolah</p>
            <p className="truncate text-caption">{userName}</p>
          </div>
          <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 pb-4" aria-label="Menu utama">
            {items.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  cn(
                    "flex min-h-12 items-center gap-3 rounded-[14px] px-4 text-body transition-colors",
                    isActive ? "bg-surface font-medium text-ink" : "hover:bg-white/10 hover:text-white",
                  )
                }
              >
                <item.icon className="size-[1.25em] shrink-0" aria-hidden />
                <span className="min-w-0 truncate">{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>

      <main className="mx-auto w-full max-w-3xl min-w-0 px-4 pt-5 pb-32 sm:px-6 md:px-8 md:pt-8 md:pb-10">
        {children}
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex gap-1 overflow-x-auto bg-nav px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
        aria-label="Menu utama"
      >
        {items.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              cn(
                "flex min-h-14 min-w-[4.25rem] flex-1 flex-col items-center justify-center gap-1 rounded-[14px] px-1 text-caption leading-tight",
                isActive ? "bg-surface font-medium text-ink" : "text-on-nav",
              )
            }
          >
            <item.icon className="size-[1.4em] shrink-0" aria-hidden />
            <span className="max-w-full truncate">{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
