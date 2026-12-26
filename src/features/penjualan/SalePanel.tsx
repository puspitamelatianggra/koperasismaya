import { useCallback, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { QuantityStepper } from "@/components/QuantityStepper"
import { Button } from "@/components/ui/button"
import { toUserMessage } from "@/lib/errors"
import { formatRupiah } from "@/lib/format"
import { listStock, type StockLine } from "@/features/stok/api"
import { usesLeftoverCount } from "@/features/produk/types"
import { recordSale } from "./api"

/**
 * Catat penjualan barang awet dan jasa. Total di layar hanya pratinjau;
 * total resmi dihitung database dari harga batch terlama.
 */
export function SalePanel({ canRecord }: { canRecord: boolean }) {
  const [lines, setLines] = useState<StockLine[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    listStock()
      .then((l) => {
        setLines(l)
        setError(null)
      })
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [])

  useEffect(load, [load])

  const sellable = useMemo(
    () =>
      (lines ?? []).filter(
        (l) => !usesLeftoverCount(l.product.kind) && (l.product.kind === "service" || l.onHand > 0),
      ),
    [lines],
  )

  const previewTotal = sellable.reduce((sum, l) => sum + (quantities[l.product.id] ?? 0) * l.currentSalePrice, 0)
  const chosen = sellable.filter((l) => (quantities[l.product.id] ?? 0) > 0)

  async function handleSave() {
    if (chosen.length === 0) return
    setSaving(true)
    try {
      const { total } = await recordSale(
        chosen.map((l) => ({ productId: l.product.id, quantity: quantities[l.product.id] ?? 0 })),
      )
      toast.success(`Penjualan ${formatRupiah(total)} tersimpan.`)
      setQuantities({})
      load()
    } catch (e) {
      toast.error(toUserMessage(e))
    } finally {
      setSaving(false)
    }
  }

  if (error) return <p className="text-body text-error">{error}</p>
  if (!lines) return <p className="text-body text-ink-muted">Memuat barang…</p>
  if (sellable.length === 0) {
    return (
      <p className="rounded-[16px] border border-line bg-surface p-4 text-body text-ink-muted">
        Belum ada barang awet atau jasa yang bisa dijual. Makanan ada di pilihan "Makanan (habis hari ini)".
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-4 pb-40 md:pb-0">
      <ul className="flex flex-col rounded-[16px] border border-line bg-card">
        {sellable.map((l) => {
          const qty = quantities[l.product.id] ?? 0
          const isService = l.product.kind === "service"
          return (
            <li
              key={l.product.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0"
            >
              <div className="min-w-0">
                <p className="truncate text-body font-medium">{l.product.name}</p>
                <p className="text-caption text-ink-muted">
                  <span className="tabular-nums">{formatRupiah(l.currentSalePrice)}</span>
                  {!isService && (
                    <>
                      {" · stok "}
                      <span className="tabular-nums">{l.onHand}</span>
                    </>
                  )}
                </p>
              </div>
              <QuantityStepper
                label={l.product.name}
                value={qty}
                max={isService ? undefined : l.onHand}
                onChange={(v) => setQuantities((prev) => ({ ...prev, [l.product.id]: v }))}
              />
            </li>
          )
        })}
      </ul>

      <div className="fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 border-t border-line bg-card px-4 py-3 md:static md:rounded-[16px] md:border">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-caption text-ink-muted">Total bayar</p>
            <p className="text-title font-semibold tabular-nums"><span className="stabilo">{formatRupiah(previewTotal)}</span></p>
          </div>
          <Button onClick={handleSave} disabled={!canRecord || saving || chosen.length === 0}>
            {saving ? "Menyimpan…" : "Simpan penjualan"}
          </Button>
        </div>
      </div>
    </div>
  )
}
