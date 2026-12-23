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
import { toUserMessage } from "@/lib/errors"
import { formatRupiah } from "@/lib/format"
import { uploadReceiptPhoto } from "@/features/titipan/payments"
import { recordServiceExpense } from "./api"

type Props = { open: boolean; onOpenChange: (o: boolean) => void; onSaved: () => void }

export function ServiceExpenseDialog({ open, onOpenChange, onSaved }: Props) {
  const [description, setDescription] = useState("")
  const [amount, setAmount] = useState<number | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setDescription("")
      setAmount(null)
      setFile(null)
      setError(null)
    }
  }, [open])

  async function handleSave() {
    if (!description.trim()) return setError("Isi nama bahan.")
    if (!amount) return setError("Isi jumlah biaya.")
    setSaving(true)
    setError(null)
    try {
      const path = file ? await uploadReceiptPhoto(file, "nota-bahan-jasa") : null
      await recordServiceExpense(description.trim(), amount, path)
      toast.success(`Biaya ${formatRupiah(amount)} dicatat.`)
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
          <DialogTitle className="text-subtitle">Biaya bahan jasa</DialogTitle>
          <DialogDescription>Kertas, tinta, dan bahan lain untuk print dan fotokopi.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <FormField label="Bahan">
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Kertas HVS 1 rim" />
          </FormField>
          <FormField label="Jumlah biaya">
            <RupiahInput value={amount} onChange={setAmount} />
          </FormField>
          <PhotoInput file={file} onChange={setFile} label="Foto nota" />
          {error && <p className="text-caption text-error">{error}</p>}
        </div>
        <DialogFooter>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Menyimpan…" : "Simpan biaya"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
