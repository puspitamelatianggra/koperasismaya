import { useCallback, useEffect, useState } from "react"
import { Plus } from "lucide-react"
import { Card } from "@/components/Card"
import { Section } from "@/components/Page"
import { StateMessage } from "@/components/StateMessage"
import { ReportLine, ReportTable, ReportTotal } from "@/components/ReportTable"
import { Button } from "@/components/ui/button"
import { toUserMessage } from "@/lib/errors"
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

/** Arti setiap kelompok akun untuk pembaca yang bukan akuntan. */
const TYPE_MEANING: Record<AccountType, string> = {
  asset: "Uang dan barang yang dipegang koperasi sekarang.",
  liability: "Uang milik orang lain yang masih dipegang koperasi, misalnya hak penitip.",
  equity: "Uang yang disetor ke koperasi sebagai modal.",
  income: "Semua pendapatan sejak awal pencatatan. Menambah laba.",
  expense: "Semua biaya sejak awal pencatatan. Mengurangi laba.",
}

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
    <div className="flex flex-col gap-10">
      {error && <StateMessage kind="error" onRetry={load}>{error}</StateMessage>}

      <Section
        title="Saldo akun"
        description="Saldo setiap akun sampai hari ini."
        actions={
          canRecordCapital && (
            <Button variant="outline" onClick={() => setCapitalOpen(true)}>
              <Plus aria-hidden />
              Catat modal
            </Button>
          )
        }
      >
        {!balances ? (
          !error && <StateMessage kind="loading">Memuat saldo…</StateMessage>
        ) : (
          <div className="grid items-start gap-4 @3xl:grid-cols-2">
            {TYPE_ORDER.map((type) => {
              const rows = balances.filter((b) => b.accountType === type)
              return (
                <Card key={type} title={ACCOUNT_TYPE_LABELS[type]} description={TYPE_MEANING[type]} flush>
                  <ReportTable columns={["Saldo"]} caption={`Saldo akun ${ACCOUNT_TYPE_LABELS[type]}`}>
                    {rows.length === 0 ? (
                      <ReportLine indent={false} label="Belum ada akun" values={[null]} muted />
                    ) : (
                      rows.map((b) => <ReportLine key={b.code} indent={false} label={b.name} values={[b.balance]} />)
                    )}
                    <ReportTotal
                      label={`Total ${ACCOUNT_TYPE_LABELS[type].toLowerCase()}`}
                      values={[rows.reduce((s, b) => s + b.balance, 0)]}
                    />
                  </ReportTable>
                </Card>
              )
            })}
          </div>
        )}
      </Section>

      <Section title="Jurnal terbaru" description="50 jurnal terakhir.">
        {!entries ? !error && <StateMessage kind="loading">Memuat jurnal…</StateMessage> : <JournalList entries={entries} />}
      </Section>

      <CapitalDialog open={capitalOpen} onOpenChange={setCapitalOpen} onSaved={load} />
    </div>
  )
}
