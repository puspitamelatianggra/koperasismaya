import { useCallback, useEffect, useState } from "react"
import { ClipboardCheck, PackageMinus, PackagePlus } from "lucide-react"
import { RowList } from "@/components/Card"
import { StateMessage } from "@/components/StateMessage"
import { Button } from "@/components/ui/button"
import { toUserMessage } from "@/lib/errors"
import { formatRupiah } from "@/lib/format"
import { KIND_LABELS } from "@/features/produk/types"
import { listStock, type StockLine } from "./api"
import { ReceiptDialog } from "./ReceiptDialog"
import { StockCountDialog } from "./StockCountDialog"
import { StockOutDialog } from "./StockOutDialog"

/** Daftar stok untuk petugas, dengan tombol barang masuk. */
export function StockPanel({ canRecord }: { canRecord: boolean }) {
  const [lines, setLines] = useState<StockLine[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [outOpen, setOutOpen] = useState(false)
  const [countOpen, setCountOpen] = useState(false)

  const load = useCallback(() => {
    listStock()
      .then((l) => {
        setLines(l)
        setError(null)
      })
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [])

  useEffect(load, [load])

  const goods = lines?.filter((l) => l.product.kind !== "service") ?? []

  return (
    <div className="flex flex-col gap-6">
      {canRecord && (
        <div className="grid gap-2 @sm:grid-cols-2 @xl:grid-cols-3">
          <Button className="@sm:col-span-2 @xl:col-span-1" onClick={() => setDialogOpen(true)} disabled={!lines}>
            <PackagePlus aria-hidden />
            Barang masuk
          </Button>
          <Button variant="outline" onClick={() => setOutOpen(true)} disabled={!lines}>
            <PackageMinus aria-hidden />
            Barang keluar
          </Button>
          <Button variant="outline" onClick={() => setCountOpen(true)} disabled={!lines}>
            <ClipboardCheck aria-hidden />
            Cek stok fisik
          </Button>
        </div>
      )}

      {error && <StateMessage kind="error" onRetry={load}>{error}</StateMessage>}
      {!lines && !error && <StateMessage kind="loading">Memuat stok…</StateMessage>}
      {lines && goods.length === 0 && (
        <StateMessage kind="empty">Belum ada produk. Ketua atau sekretaris menambahkannya di menu Produk.</StateMessage>
      )}

      {goods.length > 0 && (
        <RowList>
          {goods.map((l) => (
            <li key={l.product.id} className="flex items-center justify-between gap-4 px-4 py-3 md:px-5">
              <div className="min-w-0">
                <p className="text-body font-semibold">{l.product.name}</p>
                <p className="text-caption text-ink-muted">
                  {KIND_LABELS[l.product.kind]} · {l.product.consignorName ?? "Koperasi"} ·{" "}
                  <span className="tabular-nums">{formatRupiah(l.currentSalePrice)}</span>
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className={l.onHand === 0 ? "text-figure font-bold text-ink-muted tabular-nums" : "text-figure font-bold tabular-nums"}>
                  {l.onHand}
                </p>
                <p className="text-caption text-ink-muted">{l.onHand === 0 ? "habis" : "stok"}</p>
              </div>
            </li>
          ))}
        </RowList>
      )}

      {lines && (
        <>
          <ReceiptDialog open={dialogOpen} lines={lines} onOpenChange={setDialogOpen} onSaved={load} />
          <StockOutDialog open={outOpen} lines={lines} onOpenChange={setOutOpen} onSaved={load} />
          <StockCountDialog open={countOpen} lines={lines} onOpenChange={setCountOpen} onSaved={load} />
        </>
      )}
    </div>
  )
}
