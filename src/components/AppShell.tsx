import { useState, type ReactNode } from "react"
import { NavLink, useLocation } from "react-router"
import { Ellipsis, type LucideIcon } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { formatDate, formatShortDate, todayJakarta } from "@/lib/format"
import { cn } from "@/lib/utils"

export type ShellNavItem = { path: string; label: string; icon: LucideIcon }

type Props = {
  items: ShellNavItem[]
  userName: string
  children: ReactNode
}

/** Urutan menu bawah di HP: yang paling sering dibuka lebih dulu. */
const MOBILE_PRIORITY = [
  "/hari-ini",
  "/ringkasan",
  "/kas",
  "/barang",
  "/buku-besar",
  "/produk",
  "/penitip",
  "/jadwal",
  "/usaha",
  "/akun",
]
/** Lebih dari lima tombol di menu bawah membuat labelnya terpotong dan sulit diketuk. */
const MAX_BOTTOM_TABS = 5

function splitForMobile(items: ShellNavItem[]) {
  if (items.length <= MAX_BOTTOM_TABS) return { tabs: items, more: [] as ShellNavItem[] }
  const rank = (i: ShellNavItem) => {
    const r = MOBILE_PRIORITY.indexOf(i.path)
    return r === -1 ? MOBILE_PRIORITY.length : r
  }
  const sorted = [...items].sort((a, b) => rank(a) - rank(b))
  const tabs = sorted.slice(0, MAX_BOTTOM_TABS - 1)
  return { tabs, more: items.filter((i) => !tabs.includes(i)) }
}

/**
 * Laptop (md ke atas): menu samping putih, isi di kanan.
 * HP: bilah nama di atas, menu bawah berisi paling banyak lima tombol;
 * sisanya ada di "Lainnya".
 */
export function AppShell({ items, userName, children }: Props) {
  const today = todayJakarta()
  const location = useLocation()
  // Lembar "Lainnya" hanya terbuka di halaman tempat ia dibuka; pindah halaman otomatis menutupnya.
  const [moreOpenAt, setMoreOpenAt] = useState<string | null>(null)
  const moreOpen = moreOpenAt === location.pathname
  const setMoreOpen = (open: boolean) => setMoreOpenAt(open ? location.pathname : null)
  const { tabs, more } = splitForMobile(items)
  const moreActive = more.some((i) => location.pathname.startsWith(i.path))

  return (
    <div className="min-h-dvh md:flex">
      <a
        href="#isi"
        className="sr-only z-50 rounded-[10px] bg-primary px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Lewati ke isi halaman
      </a>

      <aside className="hidden shrink-0 border-r border-line bg-card md:sticky md:top-0 md:flex md:h-dvh md:w-60 md:flex-col lg:w-64">
        <div className="border-b border-line px-5 pt-6 pb-5">
          <p className="text-subtitle font-extrabold tracking-[-0.01em]">Koperasi Sekolah</p>
          <p className="mt-0.5 text-caption text-ink-muted">{formatDate(today)}</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4" aria-label="Menu utama">
          {items.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  "flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-body transition-colors",
                  isActive
                    ? "bg-surface font-bold text-primary"
                    : "font-semibold text-ink-muted hover:bg-page hover:text-ink",
                )
              }
            >
              <item.icon className="size-[1.25em] shrink-0" aria-hidden />
              <span className="min-w-0 truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-line px-5 py-4">
          <p className="text-caption text-ink-muted">Masuk sebagai</p>
          <p className="truncate text-body font-semibold">{userName}</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 px-4 pt-4 pb-2 sm:px-6 md:hidden">
          <p className="text-body font-extrabold">Koperasi Sekolah</p>
          <p className="shrink-0 text-caption font-medium text-ink-muted">{formatShortDate(today)}</p>
        </header>

        <main
          id="isi"
          tabIndex={-1}
          className="@container min-w-0 flex-1 px-4 pt-3 pb-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom)+2rem)] outline-none sm:px-6 md:px-8 md:pt-10 md:pb-16 lg:px-12"
        >
          {children}
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label="Menu utama"
      >
        <ul
          className="grid h-[var(--bottom-nav-height)]"
          style={{ gridTemplateColumns: `repeat(${tabs.length + (more.length > 0 ? 1 : 0)}, minmax(0, 1fr))` }}
        >
          {tabs.map((item) => (
            <li key={item.path}>
              <NavLink to={item.path} className="group flex h-full flex-col items-center justify-center gap-0.5 px-1">
                {({ isActive }) => <BottomTab icon={item.icon} label={item.label} active={isActive} />}
              </NavLink>
            </li>
          ))}
          {more.length > 0 && (
            <li>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={moreOpen}
                onClick={() => setMoreOpen(true)}
                className="flex h-full w-full flex-col items-center justify-center gap-0.5 px-1"
              >
                <BottomTab icon={Ellipsis} label="Lainnya" active={moreActive} />
              </button>
            </li>
          )}
        </ul>
      </nav>

      {more.length > 0 && (
        <Dialog open={moreOpen} onOpenChange={setMoreOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Menu lainnya</DialogTitle>
              <DialogDescription>Masuk sebagai {userName}</DialogDescription>
            </DialogHeader>
            <nav aria-label="Menu lainnya">
              <ul className="flex flex-col divide-y divide-line rounded-[14px] border border-line">
                {more.map((item) => (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      onClick={() => setMoreOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          "flex min-h-13 items-center gap-3 px-4 py-3 text-body",
                          isActive ? "bg-surface font-bold text-primary" : "font-semibold hover:bg-page",
                        )
                      }
                    >
                      <item.icon className="size-[1.25em] shrink-0" aria-hidden />
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

function BottomTab({ icon: Icon, label, active }: { icon: LucideIcon; label: string; active: boolean }) {
  return (
    <>
      <span
        className={cn(
          "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
          active ? "bg-surface text-primary" : "text-ink-muted group-hover:text-ink",
        )}
      >
        <Icon className="size-[1.35rem]" aria-hidden />
      </span>
      <span
        className={cn(
          "max-w-full truncate text-[0.75rem] leading-tight",
          active ? "font-bold text-primary" : "font-semibold text-ink-muted",
        )}
      >
        {label}
      </span>
    </>
  )
}
