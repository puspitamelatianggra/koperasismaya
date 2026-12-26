import { useCallback, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { RowList } from "@/components/Card"
import { QuantityStepper } from "@/components/QuantityStepper"
import { StateMessage } from "@/components/StateMessage"
import { Button } from "@/components/ui/button"
import { toUserMessage } from "@/lib/errors"
import { formatRupiah } from "@/lib/format"
import { cn } from "@/lib/utils"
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
  const itemCount = chosen.reduce((sum, l) => sum + (quantities[l.product.id] ?? 0), 0)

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

  if (error) return <StateMessage kind="error" onRetry={load}>{error}</StateMessage>
  if (!lines) return <StateMessage kind="loading">Memuat barang…</StateMessage>
  if (sellable.length === 0) {
    return (
      <StateMessage kind="empty">
        Belum ada barang awet atau jasa yang bisa dijual. Makanan ada di pilihan "Makanan (habis hari ini)".
      </StateMessage>
    )
  }

  return (
    <div className="flex flex-col gap-4 pb-36 md:pb-0">
      <RowList>
        {sellable.map((l) => {
          const qty = quantities[l.product.id] ?? 0
          const isService = l.product.kind === "service"
          return (
            <li
              key={l.product.id}
              className={cn(
                "flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 transition-colors md:px-5",
                qty > 0 && "bg-surface/50",
              )}
            >
              <div className="min-w-0 flex-1 basis-28">
                <p className="text-body font-semibold">{l.product.name}</p>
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
      </RowList>

      {/* HP: menempel di atas menu bawah, bayangan menandai bilah ini melayang di atas daftar. */}
      <div className="fixed inset-x-0 bottom-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom))] z-30 border-t border-line bg-card px-4 py-3 shadow-[0_-6px_20px_rgba(23,32,46,0.08)] md:static md:rounded-[14px] md:border md:px-5 md:py-4 md:shadow-none">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div aria-live="polite" className="min-w-0">
            <p className="text-caption font-semibold text-ink-muted">
              Total bayar{itemCount > 0 && <span className="tabular-nums"> · {itemCount} barang</span>}
            </p>
            <p className="text-figure font-extrabold tracking-[-0.02em] tabular-nums md:text-display">
              <span className="stabilo">{formatRupiah(previewTotal)}</span>
            </p>
          </div>
          <Button onClick={handleSave} disabled={!canRecord || saving || chosen.length === 0} className="px-4 md:min-w-40">
            {saving ? "Menyimpan…" : "Simpan penjualan"}
          </Button>
        </div>
      </div>
    </div>
  )
}
