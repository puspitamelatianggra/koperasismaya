import { useCallback, useEffect, useState } from "react"
import { Plus } from "lucide-react"
import { StateMessage } from "@/components/StateMessage"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { toUserMessage } from "@/lib/errors"
import { formatRupiah } from "@/lib/format"
import { cn } from "@/lib/utils"
import { listProducts } from "./api"
import { ProductDialog } from "./ProductDialog"
import { KIND_LABELS, OWNER_LABELS, type Product } from "./types"

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; products: Product[] }

export function ProductsPanel({ canEdit }: { canEdit: boolean }) {
  const [state, setState] = useState<LoadState>({ status: "loading" })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selected, setSelected] = useState<Product | null>(null)

  const load = useCallback(() => {
    listProducts()
      .then((products) => setState({ status: "ready", products }))
      .catch((error: unknown) => setState({ status: "error", message: toUserMessage(error) }))
  }, [])

  useEffect(load, [load])

  function open(product: Product | null) {
    setSelected(product)
    setDialogOpen(true)
  }

  const count = state.status === "ready" ? state.products.length : null

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body text-ink-muted" aria-live="polite">
          {count !== null && (
            <>
              <b className="text-ink tabular-nums">{count}</b> produk terdaftar
            </>
          )}
        </p>
        {canEdit && (
          <Button onClick={() => open(null)} className="w-full @sm:w-auto">
            <Plus aria-hidden />
            Tambah produk
          </Button>
        )}
      </div>

      {state.status === "loading" && <StateMessage kind="loading">Memuat daftar produk…</StateMessage>}

      {state.status === "error" && (
        <StateMessage kind="error" onRetry={load}>
          {state.message}
        </StateMessage>
      )}

      {state.status === "ready" && state.products.length === 0 && (
        <StateMessage kind="empty">
          {canEdit ? 'Belum ada produk. Tekan "Tambah produk" untuk mendaftarkan yang pertama.' : "Belum ada produk."}
        </StateMessage>
      )}

      {state.status === "ready" && state.products.length > 0 && (
        <div className="overflow-hidden rounded-[14px] border border-line bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Produk</TableHead>
                <TableHead className="hidden @2xl:table-cell">Pemilik</TableHead>
                <TableHead className="hidden text-right @lg:table-cell">Harga setor</TableHead>
                <TableHead className="text-right">Harga jual</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.products.map((p) => (
                <TableRow
                  key={p.id}
                  onClick={() => open(p)}
                  className={cn("cursor-pointer", !p.isActive && "text-ink-muted")}
                >
                  <TableCell>
                    <button
                      type="button"
                      className="min-h-6 text-left font-semibold text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary"
                      onClick={(e) => {
                        e.stopPropagation()
                        open(p)
                      }}
                    >
                      {p.name}
                    </button>
                    <span className="block text-caption text-ink-muted">
                      <span className="tabular-nums">{p.sku}</span> · {KIND_LABELS[p.kind]}
                      {!p.isActive && <b className="font-semibold"> · Tidak aktif</b>}
                      <span className="@2xl:hidden"> · {p.consignorName ?? OWNER_LABELS[p.ownerType]}</span>
                    </span>
                  </TableCell>
                  <TableCell className="hidden @2xl:table-cell">
                    {p.consignorName ?? OWNER_LABELS[p.ownerType]}
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums @lg:table-cell">
                    {p.consignPrice !== null ? formatRupiah(p.consignPrice) : <span className="text-ink-muted">Tidak ada</span>}
                  </TableCell>
                  <TableCell className="text-right font-semibold whitespace-nowrap tabular-nums">
                    {formatRupiah(p.salePrice)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <ProductDialog
        open={dialogOpen}
        product={selected}
        canEdit={canEdit}
        onOpenChange={setDialogOpen}
        onSaved={load}
      />
    </div>
  )
}
