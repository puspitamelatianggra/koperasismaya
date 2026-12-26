import { useCallback, useEffect, useState } from "react"
import { Printer, ShoppingBag } from "lucide-react"
import { Card, RowList } from "@/components/Card"
import { Section } from "@/components/Page"
import { StateMessage } from "@/components/StateMessage"
import { SummaryList, SummaryRow } from "@/components/SummaryList"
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
        <div className="flex flex-col gap-2 @sm:flex-row">
          <Button onClick={() => setPurchaseOpen(true)}>
            <ShoppingBag aria-hidden />
            Belanja stok
          </Button>
          <Button variant="outline" onClick={() => setExpenseOpen(true)}>
            <Printer aria-hidden />
            Biaya bahan jasa
          </Button>
        </div>
      )}

      {error && <StateMessage kind="error" onRetry={load}>{error}</StateMessage>}
      {!summary && !error && <StateMessage kind="loading">Menghitung hasil usaha…</StateMessage>}

      {summary && (
        <>
          <div className="grid items-start gap-4 @3xl:grid-cols-2">
            <Card title="Barang milik koperasi" description="Penjualan dikurangi harga beli barang yang terjual." flush>
              <SummaryList>
                <SummaryRow label="Penjualan" value={summary.goodsSales} tone="muted" />
                <SummaryRow sign="−" label="Harga pokok" hint="Harga beli barang terjual" value={summary.cogs} tone="muted" />
                <SummaryRow sign="=" label="Laba kotor" value={summary.grossProfit} tone="total" highlight />
              </SummaryList>
              <SummaryList className="border-t border-line">
                <SummaryRow label="Barang rusak atau hilang" hint="Ditanggung koperasi" value={summary.goodsLosses} tone="muted" />
                <SummaryRow label="Sisa persediaan" hint="Dinilai dengan harga beli" value={summary.inventoryValue} />
              </SummaryList>
            </Card>

            <Card title="Jasa" description="Print dan fotokopi dikurangi biaya bahan." flush>
              <SummaryList>
                <SummaryRow label="Pendapatan jasa" value={summary.serviceIncome} tone="muted" />
                <SummaryRow sign="−" label="Biaya bahan jasa" value={summary.serviceCosts} tone="muted" />
                <SummaryRow
                  sign="="
                  label="Hasil jasa"
                  value={summary.serviceIncome - summary.serviceCosts}
                  tone="total"
                />
              </SummaryList>
            </Card>
          </div>

          <Section title="Persediaan per barang" description="Jumlah tersisa dan nilainya dengan harga beli.">
            {inventory.length === 0 ? (
              <StateMessage kind="empty">
                Belum ada persediaan barang koperasi.{canRecord && ' Catat lewat "Belanja stok".'}
              </StateMessage>
            ) : (
              <RowList>
                {inventory.map((i) => (
                  <li key={i.productId} className="flex items-center justify-between gap-3 px-4 py-3 md:px-5">
                    <span className="min-w-0">
                      <span className="block text-body font-semibold">{i.productName}</span>
                      <span className="text-caption text-ink-muted tabular-nums">{i.remaining} tersisa</span>
                    </span>
                    <span className="shrink-0 text-body font-bold tabular-nums">{formatRupiah(i.value)}</span>
                  </li>
                ))}
              </RowList>
            )}
          </Section>
        </>
      )}

      <PurchaseDialog open={purchaseOpen} onOpenChange={setPurchaseOpen} onSaved={load} />
      <ServiceExpenseDialog open={expenseOpen} onOpenChange={setExpenseOpen} onSaved={load} />
    </div>
  )
}
