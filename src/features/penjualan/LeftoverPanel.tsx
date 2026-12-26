import { useCallback, useEffect, useMemo, useState } from "react"
import { CircleAlert } from "lucide-react"
import { toast } from "sonner"
import { RowList } from "@/components/Card"
import { Section } from "@/components/Page"
import { StateMessage } from "@/components/StateMessage"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toUserMessage } from "@/lib/errors"
import { formatRupiah, todayJakarta } from "@/lib/format"
import { listStock, type StockLine } from "@/features/stok/api"
import { usesLeftoverCount } from "@/features/produk/types"
import { listLeftoverCounts, recordLeftoverCount, type LeftoverCountLine } from "./api"

type Entry = { leftover: string; damaged: string }

const toNumber = (s: string) => (s === "" ? 0 : Number(s))

/**
 * Hitung sisa makanan. Terjual langsung tampil sebagai pratinjau;
 * angka resmi dihitung database.
 */
export function LeftoverPanel({ canRecord }: { canRecord: boolean }) {
  const [lines, setLines] = useState<StockLine[] | null>(null)
  const [entries, setEntries] = useState<Record<string, Entry>>({})
  const [done, setDone] = useState<LeftoverCountLine[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    Promise.all([listStock(), listLeftoverCounts(todayJakarta())])
      .then(([stock, counts]) => {
        setLines(stock)
        setDone(counts.flatMap((c) => c.lines))
        setError(null)
      })
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [])

  useEffect(load, [load])

  const foods = useMemo(
    () => (lines ?? []).filter((l) => usesLeftoverCount(l.product.kind) && l.onHand > 0),
    [lines],
  )

  const rows = foods.map((l) => {
    const e = entries[l.product.id] ?? { leftover: "", damaged: "" }
    const leftover = toNumber(e.leftover)
    const damaged = toNumber(e.damaged)
    const sold = l.onHand - leftover - damaged
    return { line: l, entry: e, leftover, damaged, sold }
  })

  const invalid = rows.some((r) => r.sold < 0)
  const incomplete = rows.some((r) => r.entry.leftover === "")
  const filled = rows.filter((r) => r.entry.leftover !== "").length
  const previewTotal = rows.reduce((s, r) => s + Math.max(r.sold, 0) * r.line.currentSalePrice, 0)

  function set(productId: string, field: keyof Entry, value: string) {
    setEntries((prev) => ({
      ...prev,
      [productId]: { ...(prev[productId] ?? { leftover: "", damaged: "" }), [field]: value.replace(/[^0-9]/g, "") },
    }))
  }

  async function handleSave() {
    setSaving(true)
    try {
      const { total } = await recordLeftoverCount(
        rows.map((r) => ({ productId: r.line.product.id, leftover: r.leftover, damaged: r.damaged })),
      )
      toast.success(`Hitung sisa tersimpan. Penjualan makanan ${formatRupiah(total)}.`)
      setEntries({})
      load()
    } catch (e) {
      toast.error(toUserMessage(e))
    } finally {
      setSaving(false)
    }
  }

  if (error) return <StateMessage kind="error" onRetry={load}>{error}</StateMessage>
  if (!lines) return <StateMessage kind="loading">Memuat makanan…</StateMessage>

  return (
    <div className="flex flex-col gap-8">
      {foods.length === 0 ? (
        <StateMessage kind="empty">
          Tidak ada stok makanan yang perlu dihitung. Makanan muncul di sini setelah dicatat lewat "Barang masuk".
        </StateMessage>
      ) : (
        <div className="flex flex-col gap-4">
          <RowList>
            {rows.map((r) => {
              const name = r.line.product.name
              return (
                <li key={r.line.product.id} className="flex flex-col gap-3 px-4 py-4 md:px-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-body font-bold">{name}</p>
                    <p className="shrink-0 text-caption text-ink-muted">
                      Stok <span className="font-semibold tabular-nums text-ink">{r.line.onHand}</span>
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-2 @sm:gap-3">
                    <label className="flex min-w-0 flex-col gap-1">
                      <span className="text-caption font-semibold">Sisa</span>
                      <Input
                        inputMode="numeric"
                        aria-label={`Sisa ${name}`}
                        className="text-right font-semibold tabular-nums"
                        value={r.entry.leftover}
                        aria-invalid={r.sold < 0}
                        onChange={(e) => set(r.line.product.id, "leftover", e.target.value)}
                      />
                    </label>
                    <label className="flex min-w-0 flex-col gap-1">
                      <span className="text-caption font-semibold">Rusak</span>
                      <Input
                        inputMode="numeric"
                        aria-label={`Rusak ${name}`}
                        className="text-right font-semibold tabular-nums"
                        placeholder="0"
                        value={r.entry.damaged}
                        aria-invalid={r.sold < 0}
                        onChange={(e) => set(r.line.product.id, "damaged", e.target.value)}
                      />
                    </label>
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="text-caption font-semibold text-ink-muted">Terjual</span>
                      <p className="flex h-12 items-center justify-end rounded-[10px] bg-page px-3 text-figure font-extrabold tabular-nums">
                        {r.entry.leftover === "" ? <span className="text-ink-muted">?</span> : r.sold}
                      </p>
                    </div>
                  </div>
                  {r.sold < 0 && (
                    <p className="flex items-start gap-1.5 text-caption font-medium text-error">
                      <CircleAlert className="mt-0.5 size-[1.1em] shrink-0" aria-hidden />
                      Sisa dan rusak lebih banyak dari stok. Periksa lagi.
                    </p>
                  )}
                </li>
              )
            })}
          </RowList>

          <div className="flex flex-col gap-3 rounded-[14px] border border-line bg-card p-4 md:flex-row md:items-center md:justify-between md:p-5">
            <div aria-live="polite">
              <p className="text-caption font-semibold text-ink-muted">Penjualan makanan</p>
              <p className="text-display font-extrabold tracking-[-0.02em] tabular-nums">
                <span className="stabilo">{formatRupiah(previewTotal)}</span>
              </p>
              <p className="text-caption text-ink-muted">
                {incomplete ? (
                  <>
                    Sisa terisi <span className="tabular-nums">{filled}</span> dari{" "}
                    <span className="tabular-nums">{rows.length}</span> makanan. Tulis 0 kalau habis.
                  </>
                ) : (
                  "Semua sisa sudah terisi."
                )}
              </p>
            </div>
            <Button onClick={handleSave} disabled={!canRecord || saving || invalid || incomplete} className="min-w-40">
              {saving ? "Menyimpan…" : "Simpan hitung sisa"}
            </Button>
          </div>
        </div>
      )}

      {done.length > 0 && (
        <Section title="Sudah dihitung hari ini">
          <RowList>
            {done.map((d, i) => (
              <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-4 py-3 md:px-5">
                <span className="text-body font-semibold">{d.productName}</span>
                <span className="text-caption text-ink-muted tabular-nums">
                  terjual <b className="text-ink">{d.sold}</b> · sisa {d.leftover} · rusak {d.damaged}
                </span>
              </li>
            ))}
          </RowList>
        </Section>
      )}
    </div>
  )
}
