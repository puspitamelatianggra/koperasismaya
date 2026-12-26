import { useRef, type KeyboardEvent } from "react"
import { cn } from "@/lib/utils"

export type TabItem<T extends string> = { value: T; label: string; count?: number }

type Props<T extends string> = {
  items: TabItem<T>[]
  value: T
  onChange: (value: T) => void
  label: string
  /** Bagi lebar rata (untuk dua pilihan). */
  equal?: boolean
}

/**
 * Tab di atas bagian halaman. Tab aktif berupa kartu putih bergaris dan huruf tebal,
 * jadi tidak hanya dibedakan warna. Bisa digeser di layar sempit; panah kiri/kanan berpindah tab.
 */
export function Tabs<T extends string>({ items, value, onChange, label, equal = false }: Props<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return
    e.preventDefault()
    const next = (index + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length
    const item = items[next]
    if (!item) return
    onChange(item.value)
    refs.current[next]?.focus()
  }

  // Sampai tiga tab: semua tampil, label boleh pindah baris di HP.
  // Lebih dari tiga: tab bisa digeser; tab yang terpotong di tepi menandai masih ada tab lain.
  const fit = equal || items.length <= 3

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        "flex gap-1 rounded-[12px] bg-surface p-1",
        equal && "grid",
        !fit && "overflow-x-auto",
      )}
      style={equal ? { gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` } : undefined}
    >
      {items.map((item, i) => {
        const active = item.value === value
        return (
          <button
            key={item.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "flex min-h-11 items-center justify-center gap-2 rounded-[9px] border px-3 py-2 text-body leading-tight transition-colors",
              equal ? "text-center" : fit ? "min-w-0 flex-1 text-center" : "shrink-0 grow whitespace-nowrap",
              active
                ? "border-line bg-card font-bold text-primary"
                : "border-transparent font-semibold text-ink-muted hover:bg-card/60 hover:text-ink",
            )}
          >
            {item.label}
            {item.count !== undefined && item.count > 0 && (
              <span className="min-w-6 rounded-full bg-primary px-1.5 text-caption font-bold text-white tabular-nums">
                {item.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
