import { useCallback, useEffect, useState } from "react"
import { Page, Section } from "@/components/Page"
import { StateMessage } from "@/components/StateMessage"
import { Button } from "@/components/ui/button"
import { AttentionPanel } from "@/features/buku-besar/AttentionPanel"
import { JournalList } from "@/features/buku-besar/JournalList"
import { listJournal, type JournalEntry } from "@/features/buku-besar/api"
import { toUserMessage } from "@/lib/errors"

/** Lima transaksi cukup untuk sekilas; sisanya dibuka kalau perlu, supaya halaman tidak terlalu panjang di HP. */
const FIRST_VISIBLE = 5

export function SummaryPage() {
  const [entries, setEntries] = useState<JournalEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)

  const load = useCallback(() => {
    listJournal({ limit: 20 })
      .then((e) => {
        setEntries(e)
        setError(null)
      })
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [])

  useEffect(load, [load])

  const hidden = entries ? Math.max(entries.length - FIRST_VISIBLE, 0) : 0

  return (
    <Page title="Ringkasan" description="Keadaan koperasi hari ini dan hal yang perlu dicek.">
      <div className="flex flex-col gap-10">
        <AttentionPanel />
        <Section title="Transaksi terbaru" description="Jurnal terakhir, dibuat otomatis dari setiap transaksi.">
          {error && <StateMessage kind="error" onRetry={load}>{error}</StateMessage>}
          {!entries && !error && <StateMessage kind="loading">Memuat transaksi…</StateMessage>}
          {entries && <JournalList entries={showAll ? entries : entries.slice(0, FIRST_VISIBLE)} />}
          {hidden > 0 && (
            <div>
              <Button variant="outline" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
                {showAll ? "Tampilkan lebih sedikit" : `Tampilkan ${hidden} transaksi lainnya`}
              </Button>
            </div>
          )}
        </Section>
      </div>
    </Page>
  )
}
