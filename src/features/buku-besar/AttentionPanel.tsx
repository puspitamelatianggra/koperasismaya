import { useEffect, useState, type ReactNode } from "react"
import { CircleCheck } from "lucide-react"
import { StatTile } from "@/components/StatTile"
import { Tabs, type TabItem } from "@/components/Tabs"
import { toUserMessage } from "@/lib/errors"
import { formatDate, formatDateTime, formatRupiah } from "@/lib/format"
import { getCashOverview, type CashOverview } from "@/features/kas/api"
import { getAttention, type Attention } from "./attention"

type Tab = "selisih" | "terlewat" | "koreksi" | "harga"

/** Dashboard ringkasan: angka utama, lalu "Perlu dicek" per jenis. */
export function AttentionPanel() {
  const [data, setData] = useState<Attention | null>(null)
  const [overview, setOverview] = useState<CashOverview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>("selisih")

  useEffect(() => {
    Promise.all([getAttention(), getCashOverview()])
      .then(([a, o]) => {
        setData(a)
        setOverview(o)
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
  }, [])

  if (error) return <p className="text-body text-error">{error}</p>
  if (!data || !overview) return <p className="text-body text-ink-muted">Memuat ringkasan…</p>

  const total =
    data.cashDifferences.length + data.missedClosings.length + data.corrections.length + data.priceChanges.length

  const tabs: TabItem<Tab>[] = [
    { value: "selisih", label: "Selisih kas", count: data.cashDifferences.length },
    { value: "terlewat", label: "Tutup kas terlewat", count: data.missedClosings.length },
    { value: "koreksi", label: "Koreksi", count: data.corrections.length },
    { value: "harga", label: "Perubahan harga", count: data.priceChanges.length },
  ]

  return (
    <div className="flex flex-col gap-8">
      <dl className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3">
        <StatTile
          primary
          label="Penjualan hari ini"
          value={formatRupiah(overview.salesToday)}
          note={overview.todayClosed ? "Kas hari ini sudah ditutup" : "Kas hari ini belum ditutup"}
        />
        <StatTile label="Penjualan bulan ini" value={formatRupiah(overview.salesMonth)} />
        <StatTile label="Uang di laci" value={formatRupiah(overview.drawer)} />
        <StatTile label="Kas bendahara" value={formatRupiah(overview.treasurer ?? 0)} />
        <StatTile
          label="Menunggu diterima bendahara"
          value={formatRupiah(overview.pendingHandover)}
          note={overview.pendingHandoverCount > 0 ? `${overview.pendingHandoverCount} serah terima` : "Tidak ada"}
        />
        <StatTile label="Utang ke penitip" value={formatRupiah(overview.consignorPayable ?? 0)} note="Belum disetor" />
      </dl>

      <section className="flex flex-col gap-3">
        <h2 className="text-subtitle font-semibold">Perlu dicek</h2>
        {total === 0 ? (
          <p className="flex items-center gap-2 rounded-[16px] border border-line bg-card p-4 text-body">
            <CircleCheck className="size-[1.25em] text-success" aria-hidden />
            Tidak ada yang perlu dicek dalam 14 hari terakhir.
          </p>
        ) : (
          <>
            <Tabs label="Jenis yang perlu dicek" items={tabs} value={tab} onChange={setTab} />
            <div role="tabpanel">
              {tab === "selisih" && (
                <List empty="Tidak ada selisih kas yang belum selesai.">
                  {data.cashDifferences.map((c) => (
                    <Item key={c.closingId}>
                      <span>
                        {formatDate(c.date)} · ditutup {c.closedBy}
                        {c.note && <span className="block text-caption text-ink-muted">{c.note}</span>}
                      </span>
                      <span className="shrink-0 font-medium text-warning tabular-nums">{formatRupiah(c.difference)}</span>
                    </Item>
                  ))}
                </List>
              )}
              {tab === "terlewat" && (
                <List empty="Tidak ada tutup kas yang terlewat.">
                  {data.missedClosings.map((m) => (
                    <Item key={m.date}>
                      <span>
                        {formatDate(m.date)}
                        <span className="block text-caption text-ink-muted">
                          Jaga: {m.main}
                          {m.backup ? `, pengganti ${m.backup}` : ""}. Tutup di halaman Kas, pilih tanggalnya.
                        </span>
                      </span>
                    </Item>
                  ))}
                </List>
              )}
              {tab === "koreksi" && (
                <List empty="Tidak ada koreksi.">
                  {data.corrections.map((c, i) => (
                    <Item key={i}>
                      <span>
                        {c.kind === "sale" ? "Penjualan dibatalkan" : `Barang masuk dibatalkan: ${c.quantity} ${c.product}`}
                        {" · "}
                        {c.by}
                        {c.afterClosing && " · setelah tutup kas"}
                        <span className="block text-caption text-ink-muted">
                          Alasan: {c.reason} · catatan {formatDate(c.recordDate)} ·{" "}
                          <span className="tabular-nums">{formatDateTime(c.at)}</span>
                        </span>
                      </span>
                      {c.amount !== null && <span className="shrink-0 tabular-nums">{formatRupiah(c.amount)}</span>}
                    </Item>
                  ))}
                </List>
              )}
              {tab === "harga" && (
                <List empty="Tidak ada perubahan harga.">
                  {data.priceChanges.map((p, i) => (
                    <Item key={i}>
                      <span>
                        {p.product} <span className="text-caption text-ink-muted tabular-nums">{p.sku}</span>
                        <span className="block text-caption text-ink-muted">
                          {p.by} · <span className="tabular-nums">{formatDateTime(p.at)}</span>
                        </span>
                      </span>
                      <span className="shrink-0 text-right text-caption tabular-nums">
                        jual {formatRupiah(p.oldSale)} → {formatRupiah(p.newSale)}
                        {p.newConsign !== null && (
                          <span className="block">
                            setor {p.oldConsign !== null ? formatRupiah(p.oldConsign) : "—"} →{" "}
                            {formatRupiah(p.newConsign)}
                          </span>
                        )}
                      </span>
                    </Item>
                  ))}
                </List>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  )
}

function List({ children, empty }: { children: ReactNode[]; empty: string }) {
  if (children.length === 0) return <p className="text-body text-ink-muted">{empty}</p>
  return <ul className="flex flex-col rounded-[16px] border border-line bg-card">{children}</ul>
}

function Item({ children }: { children: ReactNode }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3 text-body last:border-b-0">
      {children}
    </li>
  )
}
