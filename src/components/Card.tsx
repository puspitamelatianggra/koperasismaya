import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type Props = {
  /** Judul kartu (h3). */
  title?: ReactNode
  /** Keterangan pendek di bawah judul. */
  description?: ReactNode
  /** Isi menempel ke tepi kartu (daftar baris). */
  flush?: boolean
  className?: string
  children: ReactNode
}

/** Kartu putih bergaris tipis. Tanpa bayangan: kartu berada di bidang halaman, tidak melayang. */
export function Card({ title, description, flush = false, className, children }: Props) {
  return (
    <section className={cn("min-w-0 rounded-[14px] border border-line bg-card", className)}>
      {(title || description) && (
        <div className="flex flex-col gap-0.5 border-b border-line px-4 py-3 md:px-5">
          {title && <h3 className="text-body font-bold">{title}</h3>}
          {description && <p className="text-caption text-ink-muted">{description}</p>}
        </div>
      )}
      <div className={flush ? undefined : "p-4 md:p-5"}>{children}</div>
    </section>
  )
}

/** Daftar baris di dalam kartu, dipisah garis tipis. */
export function RowList({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <ul className={cn("flex min-w-0 flex-col divide-y divide-line rounded-[14px] border border-line bg-card", className)}>
      {children}
    </ul>
  )
}
