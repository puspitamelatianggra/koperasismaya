import { useEffect, useState } from "react"
import { toast } from "sonner"
import { FormField } from "@/components/FormField"
import { PhotoInput } from "@/components/PhotoInput"
import { RupiahInput } from "@/components/RupiahInput"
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
import { listProducts } from "@/features/produk/api"
import type { Product } from "@/features/produk/types"
import { uploadReceiptPhoto } from "@/features/titipan/payments"
import { recordStockPurchase } from "./api"

type Props = { open: boolean; onOpenChange: (o: boolean) => void; onSaved: () => void }

export function PurchaseDialog({ open, onOpenChange, onSaved }: Props) {
  const [products, setProducts] = useState<Product[]>([])
  const [productId, setProductId] = useState("")
  const [quantity, setQuantity] = useState("")
  const [unitPrice, setUnitPrice] = useState<number | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [note, setNote] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setProductId("")
    setQuantity("")
    setUnitPrice(null)
    setFile(null)
    setNote("")
    setError(null)
    listProducts()
      .then((p) => setProducts(p.filter((x) => x.isActive && x.ownerType === "cooperative" && x.kind !== "service")))
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [open])

  const qty = Number(quantity)
  const total = qty > 0 && unitPrice ? qty * unitPrice : 0
  const product = products.find((p) => p.id === productId)

  async function handleSave() {
    if (!product) return setError("Pilih produk.")
    if (!Number.isInteger(qty) || qty <= 0) return setError("Isi jumlah.")
    if (!unitPrice) return setError("Isi harga beli per barang.")
    setSaving(true)
    setError(null)
    try {
      const path = file ? await uploadReceiptPhoto(file, "nota-belanja") : null
      const { total: saved } = await recordStockPurchase(product.id, qty, unitPrice, path, note)
      toast.success(`Belanja ${product.name} ${formatRupiah(saved)} dicatat.`)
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
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-subtitle">Belanja stok</DialogTitle>
          <DialogDescription>Barang milik koperasi yang dibeli dengan uang kas bendahara.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <FormField label="Produk">
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={products.length ? "Pilih produk" : "Belum ada produk milik koperasi"} />
              </SelectTrigger>
              <SelectContent>
                {products.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} · jual {formatRupiah(p.salePrice)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label="Jumlah">
            <Input
              inputMode="numeric"
              className="text-right tabular-nums"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value.replace(/[^0-9]/g, ""))}
            />
          </FormField>
          <FormField label="Harga beli per barang">
            <RupiahInput value={unitPrice} onChange={setUnitPrice} />
          </FormField>
          {total > 0 && (
            <p className="text-body">
              Total belanja <span className="font-semibold tabular-nums">{formatRupiah(total)}</span>
            </p>
          )}
          <PhotoInput file={file} onChange={setFile} label="Foto nota belanja" />
          <Input placeholder="Catatan (opsional), misalnya nama toko" value={note} onChange={(e) => setNote(e.target.value)} />
          {error && <p className="text-caption text-error">{error}</p>}
        </div>
        <DialogFooter>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Menyimpan…" : "Simpan belanja"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
