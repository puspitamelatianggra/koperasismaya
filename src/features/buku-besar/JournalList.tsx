import { formatDate, formatDateTime, formatRupiah } from "@/lib/format"
import type { JournalEntry } from "./api"

export function JournalList({ entries }: { entries: JournalEntry[] }) {
  if (entries.length === 0) {
    return <p className="text-body text-ink-muted">Belum ada jurnal.</p>
  }
  return (
    <ul className="flex flex-col gap-3">
      {entries.map((e) => (
        <li key={e.id} className="rounded-[16px] border border-line bg-card p-4">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-body font-medium">{e.description}</p>
            <p className="text-caption text-ink-muted">{formatDate(e.entryDate)}</p>
          </div>
          {e.correctionReason && (
            <p className="mb-2 text-caption text-warning">Alasan koreksi: {e.correctionReason}</p>
          )}
          <table className="w-full text-body">
            <thead>
              <tr className="text-caption text-ink-muted">
                <th className="py-1 text-left font-normal">Akun</th>
                <th className="py-1 text-right font-normal">Debit</th>
                <th className="py-1 text-right font-normal">Kredit</th>
              </tr>
            </thead>
            <tbody>
              {e.lines.map((l, i) => (
                <tr key={i}>
                  <td className={l.credit > 0 ? "py-1 pl-4" : "py-1"}>{l.accountName}</td>
                  <td className="py-1 text-right tabular-nums">{l.debit > 0 ? formatRupiah(l.debit) : ""}</td>
                  <td className="py-1 text-right tabular-nums">{l.credit > 0 ? formatRupiah(l.credit) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-caption text-ink-muted">
            {e.createdByName} · <span className="tabular-nums">{formatDateTime(e.createdAt)}</span>
          </p>
        </li>
      ))}
    </ul>
  )
}
