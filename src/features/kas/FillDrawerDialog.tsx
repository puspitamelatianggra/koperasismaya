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
import { toUserMessage } from "@/lib/errors"
import { formatRupiah } from "@/lib/format"
import { fillDrawer } from "./api"

type Props = { open: boolean; defaultAmount: number; onOpenChange: (o: boolean) => void; onSaved: () => void }

export function FillDrawerDialog({ open, defaultAmount, onOpenChange, onSaved }: Props) {
  const [amount, setAmount] = useState<number | null>(defaultAmount)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setAmount(defaultAmount)
      setError(null)
    }
  }, [open, defaultAmount])

  async function handleSave() {
    if (!amount) return setError("Isi jumlah.")
    setSaving(true)
    try {
      await fillDrawer(amount)
      toast.success(`${formatRupiah(amount)} masuk ke laci.`)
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
          <DialogTitle className="text-subtitle">Isi uang kembalian laci</DialogTitle>
          <DialogDescription>
            Dilakukan sekali di awal, atau kalau uang kembalian di laci kurang. Uang pindah dari kas bendahara ke laci.
          </DialogDescription>
        </DialogHeader>
        <FormField label="Jumlah">
          <RupiahInput value={amount} onChange={setAmount} />
        </FormField>
        {error && <p className="text-caption text-error">{error}</p>}
        <DialogFooter>
          <Button onClick={handleSave} disabled={saving}>
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
