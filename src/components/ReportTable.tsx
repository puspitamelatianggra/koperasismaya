import type { ReactNode } from "react"
import { formatSignedRupiah } from "@/lib/format"
import { cn } from "@/lib/utils"

/**
 * Tabel laporan keuangan: keterangan di kiri, kolom angka rata kanan.
 * Mengikuti kebiasaan laporan keuangan: kelompok berjudul, subtotal bergaris
 * atas, dan total akhir bergaris ganda.
 */
export function ReportTable({
  columns,
  caption,
  children,
}: {
  /** Judul kolom angka, misalnya ["Jumlah"] atau ["Masuk", "Keluar"]. */
  columns: string[]
  /** Judul tabel untuk pembaca layar. */
  caption: string
  children: ReactNode
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-caption @lg:text-body">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line bg-page/70 text-caption text-ink-muted">
            <th scope="col" className="py-2 pr-2 pl-4 text-left font-semibold md:pl-5">
              Keterangan
            </th>
            {columns.map((c, i) => (
              <th
                key={c}
                scope="col"
                className={cn(
                  "w-[6.5rem] py-2 pl-2 text-right font-semibold whitespace-nowrap @lg:w-36",
                  i === columns.length - 1 ? "pr-4 md:pr-5" : "pr-2",
                )}
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

/** Judul kelompok, misalnya "Pendapatan" dengan catatan "menambah laba". */
export function ReportHeading({ title, note, span }: { title: string; note?: string; span: number }) {
  return (
    <tr>
      <th scope="rowgroup" colSpan={span + 1} className="px-4 pt-4 pb-1.5 text-left md:px-5">
        <span className="text-body font-bold">{title}</span>
        {note && <span className="ml-2 text-caption font-medium text-ink-muted">{note}</span>}
      </th>
    </tr>
  )
}

type Value = number | null

function Amounts({ values, className }: { values: Value[]; className?: string }) {
  return (
    <>
      {values.map((v, i) => (
        <td
          key={i}
          className={cn(
            "py-2.5 pl-2 text-right align-top whitespace-nowrap tabular-nums",
            i === values.length - 1 ? "pr-4 md:pr-5" : "pr-2",
            className,
          )}
        >
          {v === null ? "" : formatSignedRupiah(v)}
        </td>
      ))}
    </>
  )
}

/** Satu baris rincian. */
export function ReportLine({
  label,
  hint,
  values,
  indent = true,
  muted = false,
}: {
  label: ReactNode
  hint?: ReactNode
  values: Value[]
  indent?: boolean
  muted?: boolean
}) {
  return (
    <tr className={cn("border-b border-line/70", muted && "text-ink-muted")}>
      <th scope="row" className={cn("py-2.5 pr-2 text-left align-top font-normal", indent ? "pl-7 md:pl-9" : "pl-4 md:pl-5")}>
        {label}
        {hint && <span className="block text-caption text-ink-muted">{hint}</span>}
      </th>
      <Amounts values={values} />
    </tr>
  )
}

/**
 * subtotal: garis atas, huruf tebal.
 * total: angka akhir laporan, garis ganda di bawah seperti laporan keuangan cetak.
 */
export function ReportTotal({
  label,
  hint,
  values,
  kind = "subtotal",
  highlight = false,
}: {
  label: ReactNode
  hint?: ReactNode
  values: Value[]
  kind?: "subtotal" | "total"
  highlight?: boolean
}) {
  const total = kind === "total"
  return (
    <tr className={cn(total ? "bg-page/70" : "")}>
      <th
        scope="row"
        className={cn(
          "py-3 pr-2 pl-4 text-left align-top md:pl-5",
          total ? "border-t-2 border-ink font-extrabold" : "border-t border-ink/40 font-bold",
        )}
      >
        {label}
        {hint && <span className="block text-caption font-medium text-ink-muted">{hint}</span>}
      </th>
      {values.map((v, i) => (
        <td
          key={i}
          className={cn(
            "py-3 pl-2 text-right align-top whitespace-nowrap tabular-nums",
            i === values.length - 1 ? "pr-4 md:pr-5" : "pr-2",
            total
              ? "border-t-2 border-ink text-subtitle font-extrabold [&>span]:border-b-4 [&>span]:border-double [&>span]:border-ink"
              : "border-t border-ink/40 font-bold",
          )}
        >
          {v === null ? (
            ""
          ) : (
            <span className={highlight ? "stabilo" : undefined}>{formatSignedRupiah(v)}</span>
          )}
        </td>
      ))}
    </tr>
  )
}
