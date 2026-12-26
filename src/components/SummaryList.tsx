import type { ReactNode } from "react"
import { formatSignedRupiah } from "@/lib/format"
import { cn } from "@/lib/utils"

/**
 * Baris laporan bergaya buku kas: nama di kiri, angka rata kanan,
 * disambung titik-titik supaya mata tidak salah baris di layar lebar.
 */
export function SummaryList({ children, className }: { children: ReactNode; className?: string }) {
  return <dl className={cn("flex flex-col divide-y divide-line", className)}>{children}</dl>
}

const SIGN_WORDS = { "+": "ditambah", "−": "dikurangi", "=": "hasilnya" } as const

type RowProps = {
  label: ReactNode
  /** Angka rupiah, atau isi lain (misalnya jumlah barang). */
  value: number | ReactNode
  /** Keterangan kecil di bawah nama. */
  hint?: ReactNode
  /** Tanda hitungan di kolom kiri. */
  sign?: keyof typeof SIGN_WORDS
  /** total: baris hasil, angka besar. muted: baris pendukung. */
  tone?: "default" | "muted" | "total"
  /** Stabilo kuning: hanya untuk satu angka terpenting di layar. */
  highlight?: boolean
}

export function SummaryRow({ label, value, hint, sign, tone = "default", highlight = false }: RowProps) {
  const text = typeof value === "number" ? formatSignedRupiah(value) : value
  return (
    <div className={cn("flex items-baseline gap-3 px-4 py-3 md:px-5", tone === "total" && "bg-page/60")}>
      {sign && (
        <span className="w-3 shrink-0 text-center font-bold text-ink-muted">
          <span aria-hidden>{sign}</span>
          <span className="sr-only">{SIGN_WORDS[sign]}</span>
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Titik-titik berada di baris nama, sejajar dengan angka; keterangan di bawahnya. */}
        <div className="flex items-baseline gap-3">
          <dt className={cn("min-w-0", tone === "muted" ? "text-ink-muted" : "text-ink", tone === "total" && "font-bold")}>
            {label}
          </dt>
          <span aria-hidden className="mb-[0.3em] min-w-4 flex-1 self-end border-b-2 border-dotted border-leader" />
          <dd
            className={cn(
              "shrink-0 text-right tabular-nums",
              tone === "total" ? "text-figure font-extrabold" : "font-semibold",
              tone === "muted" && "font-medium text-ink-muted",
            )}
          >
            {highlight ? <span className="stabilo">{text}</span> : text}
          </dd>
        </div>
        {hint && <dd className="text-caption text-ink-muted">{hint}</dd>}
      </div>
    </div>
  )
}

/** Kelompok baris dengan sub-judul, misalnya "Pendapatan" dan "Beban". */
export function SummaryGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-b border-line last:border-b-0">
      <h4 className="bg-page/60 px-4 pt-3 pb-1.5 text-caption font-bold text-ink-muted md:px-5">{title}</h4>
      <SummaryList>{children}</SummaryList>
    </div>
  )
}
