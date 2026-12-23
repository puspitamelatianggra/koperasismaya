import { useEffect, useState } from "react"
import { PageHeader } from "@/components/PageHeader"
import { AttentionPanel } from "@/features/buku-besar/AttentionPanel"
import { JournalList } from "@/features/buku-besar/JournalList"
import { listJournal, type JournalEntry } from "@/features/buku-besar/api"
import { toUserMessage } from "@/lib/errors"

export function SummaryPage() {
  const [entries, setEntries] = useState<JournalEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listJournal({ limit: 20 })
      .then(setEntries)
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [])

  return (
    <>
      <PageHeader title="Ringkasan" />
      <div className="flex flex-col gap-8">
        <AttentionPanel />
        <section className="flex flex-col gap-3">
          <h2 className="text-subtitle font-semibold">Transaksi terbaru</h2>
          {error && <p className="text-body text-error">{error}</p>}
          {!entries && !error && <p className="text-body text-ink-muted">Memuat…</p>}
          {entries && <JournalList entries={entries} />}
        </section>
      </div>
    </>
  )
}
