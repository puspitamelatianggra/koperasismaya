import { useEffect, useState, type ReactNode } from "react"
import { CircleAlert, CircleCheck } from "lucide-react"
import { toUserMessage } from "@/lib/errors"
import { formatDate, formatDateTime, formatRupiah } from "@/lib/format"
import { getAttention, type Attention } from "./attention"

/** "Perlu dicek" untuk ketua, ditaruh di atas daftar transaksi. */
export function AttentionPanel() {
  const [data, setData] = useState<Attention | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getAttention()
      .then(setData)
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [])

  if (error) return <p className="text-body text-error">{error}</p>
  if (!data) return <p className="text-body text-ink-muted">Memuat ringkasan…</p>

  const count =
    data.cashDifferences.length + data.missedClosings.length + data.corrections.length + data.priceChanges.length

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
        <Stat label="Penjualan hari ini" value={data.today.sales} />
        <Stat label="Kas laci" value={data.today.drawer} />
        <Stat label="Kas bendahara" value={data.today.treasurer} />
        <Stat label="Utang penitip" value={data.today.consignorPayable} />
      </dl>

      <section className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-subtitle font-semibold">
          Perlu dicek
          {count > 0 && <span className="text-body font-normal text-warning tabular-nums">({count})</span>}
        </h2>

        {count === 0 ? (
          <p className="flex items-center gap-2 rounded-[16px] border border-line bg-card p-4 text-body">
            <CircleCheck className="size-[1.25em] text-success" aria-hidden />
            Tidak ada yang perlu dicek dalam 14 hari terakhir.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {data.cashDifferences.length > 0 && (
              <Group title="Selisih kas belum selesai">
                {data.cashDifferences.map((c) => (
                  <Item key={c.closingId}>
                    <span>
                      {formatDate(c.date)} · ditutup {c.closedBy}
                      {c.note && <span className="block text-caption text-ink-muted">{c.note}</span>}
                    </span>
                    <Amount value={c.difference} />
                  </Item>
                ))}
              </Group>
            )}

            {data.missedClosings.length > 0 && (
              <Group title="Tutup kas terlewat">
                {data.missedClosings.map((m) => (
                  <Item key={m.date}>
                    <span>
                      {formatDate(m.date)}
                      <span className="block text-caption text-ink-muted">
                        Jaga: {m.main}
                        {m.backup ? `, pengganti ${m.backup}` : ""}
                      </span>
                    </span>
                  </Item>
                ))}
              </Group>
            )}

            {data.corrections.length > 0 && (
              <Group title="Koreksi">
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
              </Group>
            )}

            {data.priceChanges.length > 0 && (
              <Group title="Perubahan harga">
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
                          setor {p.oldConsign !== null ? formatRupiah(p.oldConsign) : "—"} → {formatRupiah(p.newConsign)}
                        </span>
                      )}
                    </span>
                  </Item>
                ))}
              </Group>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="min-w-0 rounded-[16px] bg-surface p-4">
      <dt className="text-caption text-ink-muted">{label}</dt>
      <dd className="text-subtitle font-semibold tabular-nums">{formatRupiah(value)}</dd>
    </div>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-[16px] border border-line bg-card">
      <h3 className="flex items-center gap-2 border-b border-line bg-surface px-4 py-2 text-body font-medium">
        <CircleAlert className="size-[1em] text-warning" aria-hidden />
        {title}
      </h3>
      <ul>{children}</ul>
    </div>
  )
}

function Item({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-start justify-between gap-3 border-b border-line px-4 py-3 text-body last:border-b-0">
      {children}
    </li>
  )
}

function Amount({ value }: { value: number }) {
  return <span className="shrink-0 text-warning tabular-nums">{formatRupiah(value)}</span>
}
