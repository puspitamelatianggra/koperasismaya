import { useCallback, useEffect, useMemo, useState } from "react"
import { ChevronDown } from "lucide-react"
import { Card } from "@/components/Card"
import { ReportHeading, ReportLine, ReportTable, ReportTotal } from "@/components/ReportTable"
import { StatTile } from "@/components/StatTile"
import { StateMessage } from "@/components/StateMessage"
import { StatusText } from "@/components/StatusText"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toUserMessage } from "@/lib/errors"
import { formatDate, formatRupiah, todayJakarta } from "@/lib/format"
import { SOURCE_LABELS, getLedgerReport, recentSemesters, type LedgerReport } from "./reports"

/**
 * Laporan per semester, disusun seperti laporan keuangan cetak.
 * Angka resmi (laba bersih, saldo kas, saldo akun) dari database. Subtotal
 * kelompok hanya penjumlahan baris yang tampil, untuk memudahkan membaca.
 */
export function ReportsPanel() {
  const periods = useMemo(() => recentSemesters(todayJakarta()), [])
  const [periodKey, setPeriodKey] = useState(periods[0]?.key ?? "")
  const period = periods.find((p) => p.key === periodKey) ?? periods[0]
  const [report, setReport] = useState<LedgerReport | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(() => {
    if (!period) return
    setReport(null)
    setError(null)
    getLedgerReport(period.from, period.to)
      .then(setReport)
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [period])

  useEffect(load, [load])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 @xl:flex-row @xl:items-end @xl:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="text-subtitle font-bold">Laporan semester</h2>
          {period && (
            <p className="text-caption text-ink-muted">
              {formatDate(period.from)} sampai {formatDate(period.to)}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1.5 @xl:w-64">
          <span id="label-periode" className="text-caption font-semibold">
            Periode
          </span>
          <Select value={periodKey} onValueChange={setPeriodKey}>
            <SelectTrigger className="w-full" aria-labelledby="label-periode">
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
      </div>

      <ReadingGuide />

      {error && <StateMessage kind="error" onRetry={load}>{error}</StateMessage>}
      {!report && !error && <StateMessage kind="loading">Menghitung laporan…</StateMessage>}
      {report && <Report report={report} />}
    </div>
  )
}

function Report({ report }: { report: LedgerReport }) {
  const income = report.incomeStatement.filter((i) => i.type === "income")
  const expenses = report.incomeStatement.filter((i) => i.type === "expense")
  const totalIncome = sum(income.map((i) => i.amount))
  const totalExpense = sum(expenses.map((i) => i.amount))
  const isLoss = report.netProfit < 0

  const flows = report.cashFlows.filter((c) => c.cashIn !== 0 || c.cashOut !== 0)
  const totalIn = sum(flows.map((c) => c.cashIn))
  const totalOut = sum(flows.map((c) => c.cashOut))

  const assets = report.balances.filter((b) => b.type === "asset")
  const liabilities = report.balances.filter((b) => b.type === "liability")
  const equity = report.balances.filter((b) => b.type === "equity")
  const totalAssets = sum(assets.map((b) => b.balance))
  const totalLiabilities = sum(liabilities.map((b) => b.balance))
  const totalEquity = sum(equity.map((b) => b.balance)) + report.retainedProfit
  const balanced = totalAssets === totalLiabilities + totalEquity
  const retainedLoss = report.retainedProfit < 0

  const totalPayable = sum(report.consignorPayables.map((c) => c.balance))

  return (
    <>
      <dl className="grid gap-3 @xl:grid-cols-3">
        <StatTile
          primary
          label={isLoss ? "Rugi semester ini" : "Laba semester ini"}
          value={formatRupiah(Math.abs(report.netProfit))}
          note={isLoss ? "Beban lebih besar dari pendapatan" : "Pendapatan dikurangi beban"}
        />
        <StatTile label="Uang kas di akhir semester" note="Uang di laci ditambah kas bendahara" value={formatRupiah(report.cashClosing)} />
        <StatTile
          label={retainedLoss ? "Rugi yang belum tertutup" : "Laba yang belum dibagi"}
          note="Dihitung sejak awal pencatatan"
          value={formatRupiah(Math.abs(report.retainedProfit))}
        />
      </dl>

      <div className="grid items-start gap-4 @4xl:grid-cols-2">
        <Card
          title="Laba rugi"
          description="Apakah koperasi untung atau rugi selama semester ini."
          flush
        >
          <ReportTable columns={["Jumlah"]} caption="Laba rugi semester">
            <ReportHeading title="Pendapatan" note="menambah laba" span={1} />
            {income.length === 0 && <ReportLine label="Belum ada pendapatan" values={[null]} muted />}
            {income.map((i) => (
              <ReportLine key={i.code} label={i.name} values={[i.amount]} />
            ))}
            <ReportTotal label="Total pendapatan" values={[totalIncome]} />

            <ReportHeading title="Beban" note="mengurangi laba" span={1} />
            {expenses.length === 0 && <ReportLine label="Belum ada beban" values={[null]} muted />}
            {expenses.map((i) => (
              <ReportLine key={i.code} label={i.name} values={[i.amount]} />
            ))}
            <ReportTotal label="Total beban" values={[totalExpense]} />

            <ReportTotal
              kind="total"
              label={isLoss ? "Rugi bersih" : "Laba bersih"}
              hint="Total pendapatan dikurangi total beban"
              values={[Math.abs(report.netProfit)]}
            />
          </ReportTable>
        </Card>

        <Card title="Arus kas" description="Dari mana uang masuk dan ke mana uang keluar." flush>
          <ReportTable columns={["Masuk", "Keluar"]} caption="Uang masuk dan keluar per sumber">
            {flows.length === 0 && <ReportLine label="Belum ada uang masuk atau keluar" values={[null, null]} muted indent={false} />}
            {flows.map((c) => (
              <ReportLine
                key={c.source}
                indent={false}
                label={SOURCE_LABELS[c.source] ?? c.source}
                values={[c.cashIn || null, c.cashOut || null]}
              />
            ))}
            <ReportTotal label="Total" values={[totalIn, totalOut]} />
          </ReportTable>
          <div className="border-t border-line">
            <ReportTable columns={["Jumlah"]} caption="Saldo kas awal dan akhir">
              <ReportLine indent={false} label="Uang kas di awal semester" values={[report.cashOpening]} />
              <ReportLine label="Ditambah total uang masuk" values={[totalIn]} />
              <ReportLine label="Dikurangi total uang keluar" values={[totalOut]} />
              <ReportTotal kind="total" label="Uang kas di akhir semester" hint="Laci dan kas bendahara" values={[report.cashClosing]} />
            </ReportTable>
          </div>
          <p className="px-4 py-3 text-caption text-ink-muted md:px-5">
            Uang yang hanya pindah dari laci ke bendahara tidak dihitung sebagai masuk atau keluar.
          </p>
        </Card>

        <Card title="Neraca" description="Apa yang dimiliki koperasi, dan dari mana asalnya. Kedua total harus sama." flush>
          <ReportTable columns={["Jumlah"]} caption="Neraca akhir semester">
            <ReportHeading title="Harta" note="uang dan barang yang dipegang koperasi" span={1} />
            {assets.map((b) => (
              <ReportLine key={b.code} label={b.name} values={[b.balance]} />
            ))}
            <ReportTotal kind="total" label="Total harta" values={[totalAssets]} />

            <ReportHeading title="Utang" note="uang milik orang lain" span={1} />
            {liabilities.map((b) => (
              <ReportLine key={b.code} label={b.name} values={[b.balance]} />
            ))}
            <ReportTotal label="Total utang" values={[totalLiabilities]} />

            <ReportHeading title="Modal" note="milik koperasi sendiri" span={1} />
            {equity.map((b) => (
              <ReportLine key={b.code} label={b.name} values={[b.balance]} />
            ))}
            <ReportLine
              label={retainedLoss ? "Rugi yang belum tertutup" : "Laba yang belum dibagi"}
              hint={retainedLoss ? "Mengurangi modal" : undefined}
              values={[report.retainedProfit]}
            />
            <ReportTotal label="Total modal" values={[totalEquity]} />

            <ReportTotal kind="total" label="Total utang dan modal" values={[totalLiabilities + totalEquity]} />
          </ReportTable>
          <p className="border-t border-line px-4 py-3 text-caption md:px-5">
            {balanced ? (
              <StatusText tone="success">Seimbang: total harta sama dengan total utang dan modal.</StatusText>
            ) : (
              <StatusText tone="warning">
                Belum seimbang: selisih {formatRupiah(Math.abs(totalAssets - totalLiabilities - totalEquity))}. Sampaikan
                ke bendahara.
              </StatusText>
            )}
          </p>
        </Card>

        <div className="flex flex-col gap-4">
          <Card title="Utang ke penitip" description="Hak penitip yang belum disetor di akhir semester." flush>
            <ReportTable columns={["Belum disetor"]} caption="Utang per penitip">
              {report.consignorPayables.length === 0 ? (
                <ReportLine indent={false} label="Tidak ada utang penitip" values={[null]} muted />
              ) : (
                report.consignorPayables.map((c) => (
                  <ReportLine key={c.consignorId} indent={false} label={c.name} values={[c.balance]} />
                ))
              )}
              <ReportTotal label="Total" values={[totalPayable]} />
            </ReportTable>
          </Card>

          <Card title="Fee petugas" description="Fee dari hari jaga yang sudah tutup kas." flush>
            <ReportTable columns={["Fee", "Dibayar"]} caption="Fee per petugas">
              {report.fees.length === 0 ? (
                <ReportLine indent={false} label="Belum ada fee" values={[null, null]} muted />
              ) : (
                report.fees.map((f) => (
                  <ReportLine
                    key={f.userId}
                    indent={false}
                    label={f.name}
                    hint={`${f.days} hari jaga`}
                    values={[f.accrued, f.paid]}
                  />
                ))
              )}
            </ReportTable>
          </Card>
        </div>
      </div>
    </>
  )
}

/** Penjelasan singkat untuk pembaca yang belum terbiasa dengan laporan keuangan. */
function ReadingGuide() {
  return (
    <details className="group rounded-[14px] border border-line bg-card">
      <summary className="flex min-h-12 list-none items-center justify-between gap-3 px-4 py-3 text-body font-semibold md:px-5 [&::-webkit-details-marker]:hidden">
        Cara membaca laporan ini
        <ChevronDown className="size-5 shrink-0 text-ink-muted transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <dl className="flex flex-col gap-3 border-t border-line px-4 py-4 text-body md:px-5">
        <div>
          <dt className="font-bold">Laba rugi</dt>
          <dd className="text-ink-muted">
            Pendapatan menambah laba, beban mengurangi laba. Kalau beban lebih besar, hasilnya ditulis "Rugi".
          </dd>
        </div>
        <div>
          <dt className="font-bold">Arus kas</dt>
          <dd className="text-ink-muted">
            Kolom Masuk berarti uang bertambah, kolom Keluar berarti uang berkurang. Uang awal ditambah masuk dikurangi
            keluar sama dengan uang akhir.
          </dd>
        </div>
        <div>
          <dt className="font-bold">Neraca</dt>
          <dd className="text-ink-muted">
            Harta adalah semua yang dipegang koperasi. Sebagian milik orang lain (utang, misalnya hak penitip), sisanya
            milik koperasi (modal dan laba). Karena itu total harta selalu sama dengan total utang dan modal.
          </dd>
        </div>
        <div>
          <dt className="font-bold">Utang ke penitip</dt>
          <dd className="text-ink-muted">Uang hasil penjualan barang titipan yang menjadi hak penitip dan belum disetor.</dd>
        </div>
      </dl>
    </details>
  )
}

function sum(values: number[]): number {
  return values.reduce((s, v) => s + v, 0)
}
