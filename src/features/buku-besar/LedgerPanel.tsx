import { useCallback, useEffect, useState } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toUserMessage } from "@/lib/errors"
import { formatRupiah } from "@/lib/format"
import {
  ACCOUNT_TYPE_LABELS,
  listBalances,
  listJournal,
  type AccountBalance,
  type AccountType,
  type JournalEntry,
} from "./api"
import { CapitalDialog } from "./CapitalDialog"
import { JournalList } from "./JournalList"

const TYPE_ORDER: AccountType[] = ["asset", "liability", "equity", "income", "expense"]

export function LedgerPanel({ canRecordCapital }: { canRecordCapital: boolean }) {
  const [balances, setBalances] = useState<AccountBalance[] | null>(null)
  const [entries, setEntries] = useState<JournalEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [capitalOpen, setCapitalOpen] = useState(false)

  const load = useCallback(() => {
    Promise.all([listBalances(), listJournal({ limit: 50 })])
      .then(([b, j]) => {
        setBalances(b)
        setEntries(j)
        setError(null)
      })
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [])

  useEffect(load, [load])

  return (
    <div className="flex flex-col gap-6">
      {canRecordCapital && (
        <div>
          <Button variant="outline" onClick={() => setCapitalOpen(true)}>
            <Plus className="size-[1.25em]" aria-hidden />
            Catat modal
          </Button>
        </div>
      )}

      {error && <p className="text-body text-error">{error}</p>}

      <section className="flex flex-col gap-2">
        <h2 className="text-subtitle font-semibold">Saldo akun</h2>
        {!balances ? (
          <p className="text-body text-ink-muted">Memuat…</p>
        ) : (
          <div className="flex flex-col gap-4">
            {TYPE_ORDER.map((type) => {
              const rows = balances.filter((b) => b.accountType === type)
              return (
                <div key={type} className="rounded-[16px] border border-line bg-card">
                  <p className="border-b border-line bg-surface px-4 py-2 text-caption font-medium text-ink-muted">
                    {ACCOUNT_TYPE_LABELS[type]}
                  </p>
                  <ul>
                    {rows.map((b) => (
                      <li key={b.code} className="flex justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0">
                        <span className="text-body">{b.name}</span>
                        <span className="text-body tabular-nums">{formatRupiah(b.balance)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-subtitle font-semibold">Jurnal terbaru</h2>
        {!entries ? <p className="text-body text-ink-muted">Memuat…</p> : <JournalList entries={entries} />}
      </section>

      <CapitalDialog open={capitalOpen} onOpenChange={setCapitalOpen} onSaved={load} />
    </div>
  )
}
