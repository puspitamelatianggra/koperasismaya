import { useEffect, useState } from "react"
import { formatDateTime, todayJakarta } from "@/lib/format"
import { listReceipts, type ReceiptEntry } from "./api"

export function TodayReceipts() {
  const [entries, setEntries] = useState<ReceiptEntry[] | null>(null)

  useEffect(() => {
    listReceipts(todayJakarta())
      .then(setEntries)
      .catch(() => setEntries([]))
  }, [])

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-subtitle font-semibold">Barang masuk hari ini</h2>
      {entries === null ? (
        <p className="text-caption text-ink-muted">Memuat…</p>
      ) : entries.length === 0 ? (
        <p className="text-body text-ink-muted">Belum ada. Catat di menu Barang saat penitip mengantar.</p>
      ) : (
        <ul className="flex flex-col rounded-[16px] border border-line bg-card">
          {entries.map((e) => (
            <li key={e.id} className="flex justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0">
              <span className="min-w-0">
                <span className="block truncate text-body">{e.productName}</span>
                <span className="text-caption tabular-nums text-ink-muted">{formatDateTime(e.createdAt)}</span>
              </span>
              <span className="text-body font-medium tabular-nums">{e.quantity}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
