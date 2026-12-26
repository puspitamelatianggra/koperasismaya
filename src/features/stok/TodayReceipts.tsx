import { useEffect, useState } from "react"
import { RowList } from "@/components/Card"
import { Section } from "@/components/Page"
import { StateMessage } from "@/components/StateMessage"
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
    <Section title="Barang masuk hari ini">
      {entries === null ? (
        <StateMessage kind="loading">Memuat barang masuk…</StateMessage>
      ) : entries.length === 0 ? (
        <StateMessage kind="empty">Belum ada. Catat lewat "Barang masuk" saat penitip mengantar.</StateMessage>
      ) : (
        <RowList>
          {entries.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 px-4 py-3 md:px-5">
              <span className="min-w-0">
                <span className="block truncate text-body font-semibold">{e.productName}</span>
                <span className="text-caption text-ink-muted tabular-nums">{formatDateTime(e.createdAt)}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-figure font-bold tabular-nums">{e.quantity}</span>
                <span className="text-caption text-ink-muted">barang</span>
              </span>
            </li>
          ))}
        </RowList>
      )}
    </Section>
  )
}
