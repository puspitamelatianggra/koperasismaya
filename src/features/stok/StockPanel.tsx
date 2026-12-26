import { useCallback, useEffect, useState } from "react"
import { ClipboardCheck, PackageMinus, PackagePlus } from "lucide-react"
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
    <div className="flex flex-col gap-4">
      {canRecord && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button className="w-full sm:w-auto" onClick={() => setDialogOpen(true)} disabled={!lines}>
            <PackagePlus className="size-[1.25em]" aria-hidden />
            Barang masuk
          </Button>
          <Button variant="outline" className="w-full sm:w-auto" onClick={() => setOutOpen(true)} disabled={!lines}>
            <PackageMinus className="size-[1.25em]" aria-hidden />
            Barang keluar
          </Button>
          <Button variant="outline" className="w-full sm:w-auto" onClick={() => setCountOpen(true)} disabled={!lines}>
            <ClipboardCheck className="size-[1.25em]" aria-hidden />
            Cek stok fisik
          </Button>
        </div>
      )}

      {error && <p className="text-body text-error">{error}</p>}
      {!lines && !error && <p className="text-body text-ink-muted">Memuat stok…</p>}
      {lines && goods.length === 0 && (
        <p className="rounded-[16px] border border-line bg-surface p-4 text-body text-ink-muted">
          Belum ada produk. Ketua atau sekretaris menambahkannya di menu Produk.
        </p>
      )}

      {goods.length > 0 && (
        <ul className="flex flex-col rounded-[16px] border border-line bg-card">
          {goods.map((l) => (
            <li key={l.product.id} className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0">
              <div className="min-w-0">
                <p className="truncate text-body font-medium">{l.product.name}</p>
                <p className="truncate text-caption text-ink-muted">
                  {KIND_LABELS[l.product.kind]} · {l.product.consignorName ?? "Koperasi"} ·{" "}
                  <span className="tabular-nums">{formatRupiah(l.currentSalePrice)}</span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-subtitle font-semibold tabular-nums">{l.onHand}</p>
                <p className="text-caption text-ink-muted">stok</p>
              </div>
            </li>
          ))}
        </ul>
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
