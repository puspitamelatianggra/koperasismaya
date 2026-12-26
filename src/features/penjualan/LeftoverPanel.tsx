import { useCallback, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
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

  if (error) return <p className="text-body text-error">{error}</p>
  if (!lines) return <p className="text-body text-ink-muted">Memuat makanan…</p>

  return (
    <div className="flex flex-col gap-6">
      {foods.length === 0 ? (
        <p className="rounded-[16px] border border-line bg-surface p-4 text-body text-ink-muted">
          Tidak ada stok makanan yang perlu dihitung.
        </p>
      ) : (
        <>
          <ul className="flex flex-col rounded-[16px] border border-line bg-card">
            {rows.map((r) => (
              <li key={r.line.product.id} className="flex flex-col gap-3 border-b border-line p-4 last:border-b-0">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-body font-medium">{r.line.product.name}</p>
                  <p className="text-caption text-ink-muted">
                    stok <span className="tabular-nums">{r.line.onHand}</span>
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="text-caption text-ink-muted">Sisa</span>
                    <Input
                      inputMode="numeric"
                      className="text-right tabular-nums"
                      value={r.entry.leftover}
                      aria-invalid={r.sold < 0}
                      onChange={(e) => set(r.line.product.id, "leftover", e.target.value)}
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-caption text-ink-muted">Rusak</span>
                    <Input
                      inputMode="numeric"
                      className="text-right tabular-nums"
                      placeholder="0"
                      value={r.entry.damaged}
                      aria-invalid={r.sold < 0}
                      onChange={(e) => set(r.line.product.id, "damaged", e.target.value)}
                    />
                  </label>
                  <div className="flex flex-col gap-1">
                    <span className="text-caption text-ink-muted">Terjual</span>
                    <p className="flex h-12 items-center justify-end text-subtitle font-semibold tabular-nums">
                      {r.entry.leftover === "" ? "—" : r.sold}
                    </p>
                  </div>
                </div>
                {r.sold < 0 && (
                  <p className="text-caption text-error">Sisa dan rusak lebih banyak dari stok. Periksa lagi.</p>
                )}
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-3 rounded-[16px] border border-line bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-caption text-ink-muted">Penjualan makanan</p>
              <p className="text-title font-semibold tabular-nums"><span className="stabilo">{formatRupiah(previewTotal)}</span></p>
              {incomplete && <p className="text-caption text-ink-muted">Isi sisa semua makanan, tulis 0 kalau habis.</p>}
            </div>
            <Button onClick={handleSave} disabled={!canRecord || saving || invalid || incomplete}>
              {saving ? "Menyimpan…" : "Simpan hitung sisa"}
            </Button>
          </div>
        </>
      )}

      {done.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-subtitle font-semibold">Sudah dihitung hari ini</h2>
          <ul className="flex flex-col rounded-[16px] border border-line bg-card">
            {done.map((d, i) => (
              <li key={i} className="flex justify-between gap-3 border-b border-line px-4 py-3 text-body last:border-b-0">
                <span>{d.productName}</span>
                <span className="text-caption text-ink-muted tabular-nums">
                  terjual {d.sold} · sisa {d.leftover} · rusak {d.damaged}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
