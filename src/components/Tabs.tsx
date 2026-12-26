import { useRef, type KeyboardEvent } from "react"
import { cn } from "@/lib/utils"

export type TabItem<T extends string> = { value: T; label: string; count?: number }

type Props<T extends string> = {
  items: TabItem<T>[]
  value: T
  onChange: (value: T) => void
  label: string
}

/** Tab di atas bagian halaman. Bisa digeser di layar sempit; panah kiri/kanan berpindah tab. */
export function Tabs<T extends string>({ items, value, onChange, label }: Props<T>) {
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

  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto rounded-[14px] bg-surface p-1">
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
              "flex min-h-11 shrink-0 grow items-center justify-center gap-2 rounded-[10px] px-3 text-body leading-tight font-medium whitespace-nowrap transition-colors",
              active ? "bg-nav text-white" : "text-ink hover:bg-card",
            )}
          >
            {item.label}
            {item.count !== undefined && item.count > 0 && (
              <span
                className={cn(
                  "min-w-6 rounded-full px-1.5 text-caption tabular-nums",
                  active ? "bg-highlight text-ink" : "bg-card text-ink",
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
