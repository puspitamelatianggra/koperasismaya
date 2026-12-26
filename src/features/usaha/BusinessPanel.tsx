import { useCallback, useEffect, useState } from "react"
import { Printer, ShoppingBag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toUserMessage } from "@/lib/errors"
import { formatRupiah } from "@/lib/format"
import { getBusinessSummary, listInventory, type BusinessSummary, type InventoryLine } from "./api"
import { PurchaseDialog } from "./PurchaseDialog"
import { ServiceExpenseDialog } from "./ServiceExpenseDialog"

export function BusinessPanel({ canRecord }: { canRecord: boolean }) {
  const [summary, setSummary] = useState<BusinessSummary | null>(null)
  const [inventory, setInventory] = useState<InventoryLine[]>([])
  const [error, setError] = useState<string | null>(null)
  const [purchaseOpen, setPurchaseOpen] = useState(false)
  const [expenseOpen, setExpenseOpen] = useState(false)

  const load = useCallback(() => {
    Promise.all([getBusinessSummary(), listInventory()])
      .then(([s, i]) => {
        setSummary(s)
        setInventory(i)
        setError(null)
      })
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [])

  useEffect(load, [load])

  return (
    <div className="flex flex-col gap-8">
      {canRecord && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button onClick={() => setPurchaseOpen(true)}>
            <ShoppingBag className="size-[1.25em]" aria-hidden />
            Belanja stok
          </Button>
          <Button variant="outline" onClick={() => setExpenseOpen(true)}>
            <Printer className="size-[1.25em]" aria-hidden />
            Biaya bahan jasa
          </Button>
        </div>
      )}

      {error && <p className="text-body text-error">{error}</p>}

      {summary && (
        <>
          <section className="flex flex-col gap-3">
            <h2 className="text-subtitle font-semibold">Barang milik koperasi</h2>
            <dl className="flex flex-col rounded-[16px] border border-line bg-card">
              <Line label="Penjualan" value={summary.goodsSales} />
              <Line label="Harga pokok (harga beli barang terjual)" value={-summary.cogs} />
              <Line label="Laba kotor" value={summary.grossProfit} strong />
              <Line label="Barang rusak atau hilang" value={-summary.goodsLosses} muted />
              <Line label="Sisa persediaan (harga beli)" value={summary.inventoryValue} />
            </dl>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-subtitle font-semibold">Jasa</h2>
            <dl className="flex flex-col rounded-[16px] border border-line bg-card">
              <Line label="Pendapatan jasa" value={summary.serviceIncome} />
              <Line label="Biaya bahan jasa" value={-summary.serviceCosts} />
              <Line label="Hasil jasa" value={summary.serviceIncome - summary.serviceCosts} strong />
            </dl>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-subtitle font-semibold">Persediaan per barang</h2>
            {inventory.length === 0 ? (
              <p className="text-body text-ink-muted">Belum ada persediaan barang koperasi.</p>
            ) : (
              <ul className="flex flex-col rounded-[16px] border border-line bg-card">
                {inventory.map((i) => (
                  <li key={i.productId} className="flex justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0">
                    <span className="text-body">
                      {i.productName} <span className="text-caption text-ink-muted tabular-nums">× {i.remaining}</span>
                    </span>
                    <span className="text-body tabular-nums">{formatRupiah(i.value)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <PurchaseDialog open={purchaseOpen} onOpenChange={setPurchaseOpen} onSaved={load} />
      <ServiceExpenseDialog open={expenseOpen} onOpenChange={setExpenseOpen} onSaved={load} />
    </div>
  )
}

function Line({ label, value, strong, muted }: { label: string; value: number; strong?: boolean; muted?: boolean }) {
  return (
    <div className="flex justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0">
      <dt className={muted ? "text-body text-ink-muted" : "text-body"}>{label}</dt>
      <dd className={strong ? "text-subtitle font-semibold tabular-nums" : "text-body tabular-nums"}>{formatRupiah(value)}</dd>
    </div>
  )
}
