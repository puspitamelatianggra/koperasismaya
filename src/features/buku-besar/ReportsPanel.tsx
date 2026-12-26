import { useEffect, useMemo, useState, type ReactNode } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toUserMessage } from "@/lib/errors"
import { formatDate, formatRupiah, todayJakarta } from "@/lib/format"
import { SOURCE_LABELS, getLedgerReport, recentSemesters, type LedgerReport } from "./reports"

/** Laporan per semester: arus kas, laba, posisi, utang penitip, fee. */
export function ReportsPanel() {
  const periods = useMemo(() => recentSemesters(todayJakarta()), [])
  const [periodKey, setPeriodKey] = useState(periods[0]?.key ?? "")
  const period = periods.find((p) => p.key === periodKey) ?? periods[0]
  const [report, setReport] = useState<LedgerReport | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!period) return
    setReport(null)
    getLedgerReport(period.from, period.to)
      .then((r) => {
        setReport(r)
        setError(null)
      })
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [period])

  const assets = report?.balances.filter((b) => b.type === "asset") ?? []
  const liabilities = report?.balances.filter((b) => b.type === "liability") ?? []
  const equity = report?.balances.filter((b) => b.type === "equity") ?? []
  const income = report?.incomeStatement.filter((i) => i.type === "income") ?? []
  const expenses = report?.incomeStatement.filter((i) => i.type === "expense") ?? []

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-subtitle font-semibold">Laporan</h2>
        <Select value={periodKey} onValueChange={setPeriodKey}>
          <SelectTrigger className="w-full sm:w-64" aria-label="Semester">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {periods.map((p) => (
              <SelectItem key={p.key} value={p.key}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {period && (
        <p className="text-caption text-ink-muted">
          {formatDate(period.from)} sampai {formatDate(period.to)}
        </p>
      )}

      {error && <p className="text-body text-error">{error}</p>}
      {!report && !error && <p className="text-body text-ink-muted">Menghitung laporan…</p>}

      {report && (
        <>
          <Card title="Arus kas">
            <Row label="Saldo kas awal" value={report.cashOpening} muted />
            {report.cashFlows.map((c) => (
              <Row
                key={c.source}
                label={SOURCE_LABELS[c.source] ?? c.source}
                value={c.cashIn - c.cashOut}
              />
            ))}
            <Row label="Saldo kas akhir (laci + bendahara)" value={report.cashClosing} strong />
          </Card>

          <Card title="Laba rugi">
            {income.map((i) => (
              <Row key={i.code} label={i.name} value={i.amount} />
            ))}
            {expenses.map((i) => (
              <Row key={i.code} label={i.name} value={-i.amount} />
            ))}
            {income.length + expenses.length === 0 && <Empty />}
            <Row label="Laba bersih semester ini" value={report.netProfit} strong />
          </Card>

          <Card title="Posisi akhir semester">
            {assets.map((b) => (
              <Row key={b.code} label={b.name} value={b.balance} />
            ))}
            {liabilities.map((b) => (
              <Row key={b.code} label={b.name} value={b.balance} />
            ))}
            {equity.map((b) => (
              <Row key={b.code} label={b.name} value={b.balance} />
            ))}
            <Row label="Laba yang belum dibagi" value={report.retainedProfit} />
            {assets.length + liabilities.length + equity.length === 0 && <Empty />}
          </Card>

          <Card title="Utang ke penitip (akhir semester)">
            {report.consignorPayables.length === 0 ? (
              <Empty text="Tidak ada utang penitip." />
            ) : (
              report.consignorPayables.map((c) => <Row key={c.consignorId} label={c.name} value={c.balance} />)
            )}
          </Card>

          <Card title="Fee petugas">
            {report.fees.length === 0 ? (
              <Empty text="Belum ada fee." />
            ) : (
              report.fees.map((f) => (
                <Row key={f.userId} label={`${f.name} · ${f.days} hari · dibayar ${formatRupiah(f.paid)}`} value={f.accrued} />
              ))
            )}
          </Card>
        </>
      )}
    </div>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[16px] border border-line bg-card">
      <h3 className="border-b border-line bg-surface px-4 py-2 text-body font-medium">{title}</h3>
      <dl>{children}</dl>
    </section>
  )
}

function Row({ label, value, strong, muted }: { label: string; value: number; strong?: boolean; muted?: boolean }) {
  return (
    <div className="flex justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0">
      <dt className={muted ? "text-body text-ink-muted" : strong ? "text-body font-medium" : "text-body"}>{label}</dt>
      <dd className={strong ? "text-subtitle font-semibold tabular-nums" : "text-body tabular-nums"}>{formatRupiah(value)}</dd>
    </div>
  )
}

function Empty({ text = "Belum ada transaksi." }: { text?: string }) {
  return <p className="px-4 py-3 text-body text-ink-muted">{text}</p>
}
