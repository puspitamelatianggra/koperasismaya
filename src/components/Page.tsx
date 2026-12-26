import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type PageProps = {
  title: string
  /** Satu kalimat: untuk apa halaman ini. */
  description?: ReactNode
  /** Tombol aksi halaman. HP: di bawah judul. Layar lebar: di kanan judul. */
  actions?: ReactNode
  /** narrow: formulir dan tugas harian. wide: laporan dan daftar. */
  width?: "narrow" | "wide"
  children: ReactNode
}

/** Kerangka setiap halaman: judul, keterangan, aksi, lalu isi. */
export function Page({ title, description, actions, width = "wide", children }: PageProps) {
  return (
    <div className={cn("mx-auto w-full", width === "narrow" ? "max-w-2xl" : "max-w-5xl")}>
      <header className="mb-6 flex flex-col gap-4 md:mb-8 @3xl:flex-row @3xl:items-end @3xl:justify-between">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1 className="text-title font-extrabold tracking-[-0.02em]">{title}</h1>
          {description && <p className="max-w-[62ch] text-body text-ink-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-col gap-2 @sm:flex-row @sm:flex-wrap @3xl:shrink-0">{actions}</div>}
      </header>
      {children}
    </div>
  )
}

type SectionProps = {
  title: string
  description?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
  id?: string
}

/** Bagian di dalam halaman dengan judul h2. */
export function Section({ title, description, actions, children, className, id }: SectionProps) {
  return (
    <section id={id} className={cn("flex scroll-mt-6 flex-col gap-3", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-subtitle font-bold">{title}</h2>
          {description && <p className="max-w-[62ch] text-caption text-ink-muted">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}
