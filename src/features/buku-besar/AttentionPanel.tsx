import { useEffect, useState, type ReactNode } from "react"
import { CircleAlert } from "lucide-react"
import { Card, RowList } from "@/components/Card"
import { Section } from "@/components/Page"
import { StatTile } from "@/components/StatTile"
import { StateMessage } from "@/components/StateMessage"
import { DayClosedStatus, StatusText } from "@/components/StatusText"
import { SummaryList, SummaryRow } from "@/components/SummaryList"
import { Tabs, type TabItem } from "@/components/Tabs"
import { toUserMessage } from "@/lib/errors"
import { formatDate, formatDateTime, formatRupiah } from "@/lib/format"
import { getCashOverview, type CashOverview } from "@/features/kas/api"
import { getAttention, type Attention } from "./attention"

type Tab = "selisih" | "terlewat" | "koreksi" | "harga"

/**
 * Dashboard ringkasan. Urutan mengikuti pertanyaan ketua:
 * ada yang bermasalah? berapa penjualan hari ini? uangnya ada di mana?
 */
export function AttentionPanel() {
  const [data, setData] = useState<Attention | null>(null)
  const [overview, setOverview] = useState<CashOverview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>("selisih")
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    Promise.all([getAttention(), getCashOverview()])
      .then(([a, o]) => {
        setData(a)
        setOverview(o)
        setError(null)
        // Buka tab pertama yang punya isi.
        const first = (
          [
            ["selisih", a.cashDifferences.length],
            ["terlewat", a.missedClosings.length],
            ["koreksi", a.corrections.length],
            ["harga", a.priceChanges.length],
          ] as [Tab, number][]
        ).find(([, n]) => n > 0)
        if (first) setTab(first[0])
      })
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [reloadKey])

  if (error) return <StateMessage kind="error" onRetry={() => setReloadKey((k) => k + 1)}>{error}</StateMessage>
  if (!data || !overview) return <StateMessage kind="loading">Memuat ringkasan…</StateMessage>

  const total =
    data.cashDifferences.length + data.missedClosings.length + data.corrections.length + data.priceChanges.length

  const tabs: TabItem<Tab>[] = [
    { value: "selisih", label: "Selisih kas", count: data.cashDifferences.length },
    { value: "terlewat", label: "Tutup kas terlewat", count: data.missedClosings.length },
    { value: "koreksi", label: "Koreksi", count: data.corrections.length },
    { value: "harga", label: "Perubahan harga", count: data.priceChanges.length },
  ]

  function jumpTo(value: Tab) {
    setTab(value)
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    document.getElementById("perlu-dicek")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" })
  }

  return (
    <div className="flex flex-col gap-8">
      {total === 0 ? (
        <p className="rounded-[14px] border border-line bg-card px-4 py-3 text-body md:px-5">
          <StatusText tone="success">Tidak ada yang perlu dicek dalam 14 hari terakhir.</StatusText>
        </p>
      ) : (
        <div className="flex flex-col gap-3 rounded-[14px] border border-warning/25 bg-attention p-4 md:p-5">
          <p className="flex items-center gap-2 text-subtitle font-bold">
            <CircleAlert className="size-[1.2em] shrink-0 text-warning" aria-hidden />
            <span>
              <span className="tabular-nums">{total}</span> hal perlu dicek
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            {tabs
              .filter((t) => (t.count ?? 0) > 0)
              .map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => jumpTo(t.value)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-warning/30 bg-card px-3 text-body font-semibold hover:border-warning active:bg-page"
                >
                  {t.label}
                  <span className="rounded-full bg-ink px-2 text-caption font-bold text-white tabular-nums">{t.count}</span>
                </button>
              ))}
          </div>
        </div>
      )}

      <div className="grid gap-3 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <dl className="grid">
          <StatTile
            primary
            label="Penjualan hari ini"
            value={formatRupiah(overview.salesToday)}
            note={<DayClosedStatus closed={overview.todayClosed} />}
            className="justify-center"
          >
            <dd className="mt-2 flex items-baseline justify-between gap-3 border-t border-line pt-3">
              <span className="text-caption font-semibold text-ink-muted">Penjualan bulan ini</span>
              <span className="text-body font-bold tabular-nums">{formatRupiah(overview.salesMonth)}</span>
            </dd>
          </StatTile>
        </dl>
        <Card title="Uang ada di mana" description="Posisi uang saat ini." flush>
          <SummaryList>
            <SummaryRow label="Di laci" value={overview.drawer} />
            <SummaryRow
              label="Menunggu diterima bendahara"
              hint={
                overview.pendingHandoverCount > 0 ? `${overview.pendingHandoverCount} serah terima` : "Tidak ada"
              }
              value={overview.pendingHandover}
            />
            <SummaryRow label="Di kas bendahara" value={overview.treasurer ?? 0} />
            <SummaryRow
              label="Utang ke penitip"
              hint="Hak penitip yang belum disetor, bukan milik koperasi"
              value={overview.consignorPayable ?? 0}
              tone="muted"
            />
          </SummaryList>
        </Card>
      </div>

      {total > 0 && (
        <Section
          id="perlu-dicek"
          title="Perlu dicek"
          description="14 hari terakhir. Selisih kas tetap tampil sampai selesai."
        >
          <Tabs label="Jenis yang perlu dicek" items={tabs} value={tab} onChange={setTab} />
          <div role="tabpanel" className="pt-1">
            {tab === "selisih" && (
              <List empty="Tidak ada selisih kas yang belum selesai.">
                {data.cashDifferences.map((c) => (
                  <Item
                    key={c.closingId}
                    title={formatDate(c.date)}
                    meta={<>Ditutup {c.closedBy}{c.note && <> · {c.note}</>}</>}
                    amount={<span className="text-warning">{formatRupiah(c.difference)}</span>}
                  />
                ))}
              </List>
            )}
            {tab === "terlewat" && (
              <List empty="Tidak ada tutup kas yang terlewat.">
                {data.missedClosings.map((m) => (
                  <Item
                    key={m.date}
                    title={formatDate(m.date)}
                    meta={
                      <>
                        Jaga: {m.main}
                        {m.backup ? `, pengganti ${m.backup}` : ""}. Tutup di halaman Kas, pilih tanggalnya.
                      </>
                    }
                  />
                ))}
              </List>
            )}
            {tab === "koreksi" && (
              <List empty="Tidak ada koreksi.">
                {data.corrections.map((c, i) => (
                  <Item
                    key={i}
                    title={
                      <>
                        {c.kind === "sale" ? "Penjualan dibatalkan" : `Barang masuk dibatalkan: ${c.quantity} ${c.product}`}
                        {c.afterClosing && (
                          <span className="ml-2 inline-block rounded-[6px] bg-attention px-1.5 text-caption font-semibold text-warning">
                            setelah tutup kas
                          </span>
                        )}
                      </>
                    }
                    meta={
                      <>
                        {c.by} · Alasan: {c.reason} · catatan {formatDate(c.recordDate)} ·{" "}
                        <span className="tabular-nums">{formatDateTime(c.at)}</span>
                      </>
                    }
                    amount={c.amount !== null ? formatRupiah(c.amount) : undefined}
                  />
                ))}
              </List>
            )}
            {tab === "harga" && (
              <List empty="Tidak ada perubahan harga.">
                {data.priceChanges.map((p, i) => (
                  <Item
                    key={i}
                    title={
                      <>
                        {p.product} <span className="text-caption font-medium text-ink-muted tabular-nums">{p.sku}</span>
                      </>
                    }
                    meta={
                      <>
                        {p.by} · <span className="tabular-nums">{formatDateTime(p.at)}</span>
                      </>
                    }
                    amount={
                      <span className="block text-right text-caption font-semibold">
                        <span className="block">
                          Jual {formatRupiah(p.oldSale)} → {formatRupiah(p.newSale)}
                        </span>
                        {p.newConsign !== null && (
                          <span className="block text-ink-muted">
                            Setor {p.oldConsign !== null ? formatRupiah(p.oldConsign) : "belum ada"} →{" "}
                            {formatRupiah(p.newConsign)}
                          </span>
                        )}
                      </span>
                    }
                  />
                ))}
              </List>
            )}
          </div>
        </Section>
      )}
    </div>
  )
}

function List({ children, empty }: { children: ReactNode[]; empty: string }) {
  if (children.length === 0) return <StateMessage kind="empty">{empty}</StateMessage>
  return <RowList>{children}</RowList>
}

function Item({ title, meta, amount }: { title: ReactNode; meta?: ReactNode; amount?: ReactNode }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 px-4 py-4 md:px-5">
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-body font-semibold">{title}</p>
        {meta && <p className="text-caption text-ink-muted">{meta}</p>}
      </div>
      {amount && <div className="shrink-0 text-body font-bold tabular-nums">{amount}</div>}
    </li>
  )
}
