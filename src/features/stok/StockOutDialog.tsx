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
import { STOCK_OUT_LABELS, recordStockOut, type StockLine, type StockOutType } from "./api"

type Props = { open: boolean; lines: StockLine[]; onOpenChange: (open: boolean) => void; onSaved: () => void }

const HINTS: Record<StockOutType, string> = {
  lost: "Titipan hilang tetap dibayar ke penitip sebesar harga setor dan menjadi beban koperasi.",
  damaged: "Titipan rusak dikembalikan ke penitip dan tidak dibayar. Barang koperasi rusak menjadi beban.",
  returned: "Barang titipan yang diambil kembali oleh penitip.",
}

export function StockOutDialog({ open, lines, onOpenChange, onSaved }: Props) {
  const [productId, setProductId] = useState("")
  const [type, setType] = useState<StockOutType>("lost")
  const [quantity, setQuantity] = useState("")
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const options = lines.filter((l) => l.product.kind !== "service" && l.onHand > 0)
  const selected = options.find((l) => l.product.id === productId) ?? null
  const types: StockOutType[] =
    selected?.product.ownerType === "cooperative" ? ["lost", "damaged"] : ["lost", "damaged", "returned"]

  useEffect(() => {
    if (open) {
      setProductId("")
      setType("lost")
      setQuantity("")
      setReason("")
      setError(null)
    }
  }, [open])

  async function handleSave() {
    const qty = Number(quantity)
    if (!selected) return setError("Pilih produk.")
    if (!Number.isInteger(qty) || qty <= 0) return setError("Isi jumlah.")
    if (qty > selected.onHand) return setError(`Stok hanya ${selected.onHand}.`)
    if (!reason.trim()) return setError("Isi alasannya.")
    setSaving(true)
    try {
      await recordStockOut(selected.product.id, type, qty, reason.trim())
      toast.success(`${qty} ${selected.product.name} dicatat ${STOCK_OUT_LABELS[type].toLowerCase()}.`)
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
          <DialogTitle className="text-subtitle">Barang keluar</DialogTitle>
          <DialogDescription>Barang yang hilang, rusak, atau diambil kembali penitip.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <FormField label="Produk">
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Pilih produk" />
              </SelectTrigger>
              <SelectContent>
                {options.map((l) => (
                  <SelectItem key={l.product.id} value={l.product.id}>
                    {l.product.name} (stok {l.onHand})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField label="Jenis" hint={HINTS[type]}>
            <Select value={type} onValueChange={(v) => setType(v as StockOutType)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {types.map((t) => (
                  <SelectItem key={t} value={t}>
                    {STOCK_OUT_LABELS[t]}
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
          <FormField label="Alasan">
            <Input value={reason} onChange={(e) => setReason(e.target.value)} />
          </FormField>
          {error && <p className="text-caption text-error">{error}</p>}
        </div>
        <DialogFooter>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Menyimpan…" : "Simpan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
