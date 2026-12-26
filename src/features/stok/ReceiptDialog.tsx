import { useEffect, useState } from "react"
import { toast } from "sonner"
import { FormField } from "@/components/FormField"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toUserMessage } from "@/lib/errors"
import { formatRupiah } from "@/lib/format"
import { recordConsignmentReceipt, type StockLine } from "./api"

type Props = {
  open: boolean
  lines: StockLine[]
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}

/** Barang masuk titipan: pilih produk, penitip dan harga tampil otomatis, isi jumlah. */
export function ReceiptDialog({ open, lines, onOpenChange, onSaved }: Props) {
  const [productId, setProductId] = useState("")
  const [quantity, setQuantity] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const options = lines.filter((l) => l.product.ownerType === "consignor" && l.product.kind !== "service")
  const selected = options.find((l) => l.product.id === productId) ?? null

  useEffect(() => {
    if (open) {
      setProductId("")
      setQuantity("")
      setError(null)
    }
  }, [open])

  async function handleSave() {
    const qty = Number(quantity)
    if (!selected) return setError("Pilih produk.")
    if (!Number.isInteger(qty) || qty <= 0) return setError("Isi jumlah barang, angka bulat lebih dari 0.")
    setSaving(true)
    try {
      await recordConsignmentReceipt(selected.product.id, qty)
      toast.success(`${qty} ${selected.product.name} masuk.`)
      onSaved()
      onOpenChange(false)
    } catch (e) {
      setError(toUserMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-subtitle">Barang masuk</DialogTitle>
          <DialogDescription>Barang titipan yang diantar penitip hari ini.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <FormField label="Produk">
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={options.length ? "Pilih produk" : "Belum ada produk titipan"} />
              </SelectTrigger>
              <SelectContent>
                {options.map((l) => (
                  <SelectItem key={l.product.id} value={l.product.id}>
                    {l.product.name} · {l.product.consignorName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          {selected && (
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-[14px] bg-page p-4 text-body">
              <dt className="text-ink-muted">Penitip</dt>
              <dd className="text-right font-semibold">{selected.product.consignorName}</dd>
              <dt className="text-ink-muted">Harga jual</dt>
              <dd className="text-right font-semibold tabular-nums">{formatRupiah(selected.product.salePrice)}</dd>
              <dt className="text-ink-muted">Harga setor</dt>
              <dd className="text-right font-semibold tabular-nums">
                {selected.product.consignPrice !== null ? formatRupiah(selected.product.consignPrice) : "Tidak ada"}
              </dd>
              <dt className="text-ink-muted">Stok sekarang</dt>
              <dd className="text-right font-semibold tabular-nums">{selected.onHand}</dd>
            </dl>
          )}

          <FormField label="Jumlah">
            <Input
              inputMode="numeric"
              className="text-right tabular-nums"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value.replace(/[^0-9]/g, ""))}
            />
          </FormField>

          {error && (
            <p role="alert" className="text-caption text-error">
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button className="w-full sm:w-auto" onClick={handleSave} disabled={saving}>
            {saving ? "Menyimpan…" : "Simpan barang masuk"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
