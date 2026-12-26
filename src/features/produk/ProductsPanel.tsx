import { useCallback, useEffect, useState } from "react"
import { Plus } from "lucide-react"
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

  return (
    <div className="flex flex-col gap-4">
      {canEdit && (
        <div>
          <Button onClick={() => open(null)}>
            <Plus className="size-[1.25em]" aria-hidden />
            Tambah produk
          </Button>
        </div>
      )}

      {state.status === "loading" && <p className="text-body text-ink-muted">Memuat daftar produk…</p>}

      {state.status === "error" && (
        <div className="flex flex-col items-start gap-3 rounded-[16px] border border-line bg-card p-4">
          <p className="text-body text-error">{state.message}</p>
          <Button variant="outline" onClick={load}>
            Coba lagi
          </Button>
        </div>
      )}

      {state.status === "ready" && state.products.length === 0 && (
        <p className="rounded-[16px] border border-line bg-surface p-4 text-body text-ink-muted">
          Belum ada produk.
        </p>
      )}

      {state.status === "ready" && state.products.length > 0 && (
        <div className="rounded-[16px] border border-line bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produk</TableHead>
                <TableHead className="hidden md:table-cell">Pemilik</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Harga setor</TableHead>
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
                      className="text-left font-medium underline-offset-4 hover:underline"
                      onClick={(e) => {
                        e.stopPropagation()
                        open(p)
                      }}
                    >
                      {p.name}
                    </button>
                    <span className="block text-caption text-ink-muted">
                      <span className="tabular-nums">{p.sku}</span> · {KIND_LABELS[p.kind]}
                      {!p.isActive && " · Tidak aktif"}
                      <span className="md:hidden"> · {p.consignorName ?? OWNER_LABELS[p.ownerType]}</span>
                    </span>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {p.consignorName ?? OWNER_LABELS[p.ownerType]}
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">
                    {p.consignPrice !== null ? formatRupiah(p.consignPrice) : "—"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatRupiah(p.salePrice)}</TableCell>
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
