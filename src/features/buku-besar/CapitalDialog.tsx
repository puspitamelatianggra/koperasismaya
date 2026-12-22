import { useEffect, useState } from "react"
import { toast } from "sonner"
import { FormField } from "@/components/FormField"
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
import { recordCapital } from "./api"

type Props = { open: boolean; onOpenChange: (open: boolean) => void; onSaved: () => void }

export function CapitalDialog({ open, onOpenChange, onSaved }: Props) {
  const [amount, setAmount] = useState<number | null>(null)
  const [description, setDescription] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setAmount(null)
      setDescription("")
      setError(null)
    }
  }, [open])

  async function handleSave() {
    if (!amount || amount <= 0) return setError("Isi jumlah modal.")
    if (!description.trim()) return setError("Isi sumber modal, misalnya iuran anggota.")
    setSaving(true)
    try {
      await recordCapital(amount, description.trim())
      toast.success(`Modal ${formatRupiah(amount)} dicatat.`)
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
          <DialogTitle className="text-subtitle">Catat modal</DialogTitle>
          <DialogDescription>
            Uang modal yang diterima bendahara. Masuk ke kas bendahara dan akun modal.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <FormField label="Jumlah">
            <RupiahInput value={amount} onChange={setAmount} />
          </FormField>
          <FormField label="Sumber atau keterangan">
            <Input value={description} onChange={(e) => setDescription(e.target.value)} />
          </FormField>
          {error && <p className="text-caption text-error">{error}</p>}
        </div>
        <DialogFooter>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Menyimpan…" : "Simpan modal"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
