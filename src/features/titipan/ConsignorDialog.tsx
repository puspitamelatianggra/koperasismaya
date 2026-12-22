import { useEffect, useState, type FormEvent, type ReactNode } from "react"
import { toast } from "sonner"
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
import { Textarea } from "@/components/ui/textarea"
import { toUserMessage } from "@/lib/errors"
import { formatDateTime } from "@/lib/format"
import {
  createConsignor,
  listConsignorHistory,
  setConsignorActive,
  updateConsignor,
} from "./api"
import {
  AFFILIATIONS,
  AFFILIATION_LABELS,
  isAffiliation,
  type Consignor,
  type ConsignorChange,
  type ConsignorInput,
} from "./types"
import { validateConsignor, type ConsignorErrors } from "./validation"

type Props = {
  open: boolean
  /** null berarti menambah penitip baru. */
  consignor: Consignor | null
  onOpenChange: (open: boolean) => void
  onSaved: (consignor: Consignor) => void
}

const EMPTY: ConsignorInput = { name: "", phone: "", affiliation: "", paymentAccount: "", notes: "" }

function toInput(c: Consignor | null): ConsignorInput {
  if (!c) return EMPTY
  return {
    name: c.name,
    phone: c.phone ?? "",
    affiliation: c.affiliation,
    paymentAccount: c.paymentAccount ?? "",
    notes: c.notes ?? "",
  }
}

export function ConsignorDialog({ open, consignor, onOpenChange, onSaved }: Props) {
  const [input, setInput] = useState<ConsignorInput>(EMPTY)
  const [errors, setErrors] = useState<ConsignorErrors>({})
  const [saving, setSaving] = useState(false)
  const [history, setHistory] = useState<ConsignorChange[] | null>(null)

  useEffect(() => {
    if (!open) return
    setInput(toInput(consignor))
    setErrors({})
    setHistory(null)
    if (consignor) {
      listConsignorHistory(consignor.id)
        .then(setHistory)
        .catch(() => setHistory([]))
    }
  }, [open, consignor])

  function set<K extends keyof ConsignorInput>(key: K, value: ConsignorInput[K]) {
    setInput((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = validateConsignor(input)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    setSaving(true)
    try {
      const saved = consignor
        ? await updateConsignor(consignor.id, result.value)
        : await createConsignor(result.value)
      toast.success(consignor ? "Data penitip disimpan." : `${saved.name} ditambahkan.`)
      onSaved(saved)
      onOpenChange(false)
    } catch (error) {
      toast.error(toUserMessage(error))
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleActive() {
    if (!consignor) return
    setSaving(true)
    try {
      const saved = await setConsignorActive(consignor.id, !consignor.isActive)
      toast.success(saved.isActive ? `${saved.name} aktif lagi.` : `${saved.name} ditandai tidak aktif.`)
      onSaved(saved)
      onOpenChange(false)
    } catch (error) {
      toast.error(toUserMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-subtitle">{consignor ? "Ubah penitip" : "Tambah penitip"}</DialogTitle>
          <DialogDescription>Kolom bertanda * wajib diisi.</DialogDescription>
        </DialogHeader>

        <form id="consignor-form" onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <Field label="Nama *" error={errors.name}>
            <Input value={input.name} onChange={(e) => set("name", e.target.value)} aria-invalid={!!errors.name} />
          </Field>

          <Field label="Asal *" error={errors.affiliation}>
            <Select
              value={input.affiliation}
              onValueChange={(v) => set("affiliation", isAffiliation(v) ? v : "")}
            >
              <SelectTrigger className="w-full" aria-invalid={!!errors.affiliation}>
                <SelectValue placeholder="Pilih asal" />
              </SelectTrigger>
              <SelectContent>
                {AFFILIATIONS.map((a) => (
                  <SelectItem key={a} value={a}>
                    {AFFILIATION_LABELS[a]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Nomor HP/WhatsApp" error={errors.phone}>
            <Input
              type="tel"
              inputMode="tel"
              value={input.phone}
              onChange={(e) => set("phone", e.target.value)}
              aria-invalid={!!errors.phone}
            />
          </Field>

          <Field label="Rekening atau e-wallet" hint="Contoh: BRI 1234567890 a.n. Sri" error={errors.paymentAccount}>
            <Input
              value={input.paymentAccount}
              onChange={(e) => set("paymentAccount", e.target.value)}
              aria-invalid={!!errors.paymentAccount}
            />
          </Field>

          <Field label="Catatan" error={errors.notes}>
            <Textarea value={input.notes} onChange={(e) => set("notes", e.target.value)} aria-invalid={!!errors.notes} />
          </Field>
        </form>

        {consignor && (
          <section className="flex flex-col gap-2 border-t border-line pt-4">
            <h3 className="text-body font-medium">Riwayat perubahan</h3>
            {history === null ? (
              <p className="text-caption text-ink-muted">Memuat…</p>
            ) : history.length === 0 ? (
              <p className="text-caption text-ink-muted">Riwayat tidak bisa dimuat.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {history.map((h) => (
                  <li key={h.id} className="text-caption">
                    <span className="tabular-nums text-ink-muted">{formatDateTime(h.changedAt)}</span>
                    {" · "}
                    {h.changedByName}{" "}
                    {h.action === "insert"
                      ? "menambahkan penitip"
                      : h.changedFields.length > 0
                        ? `mengubah ${h.changedFields.join(", ")}`
                        : "menyimpan tanpa perubahan"}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          {consignor ? (
            <Button type="button" variant="outline" onClick={handleToggleActive} disabled={saving}>
              {consignor.isActive ? "Tandai tidak aktif" : "Aktifkan lagi"}
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" form="consignor-form" disabled={saving}>
            {saving ? "Menyimpan…" : "Simpan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-body font-medium">{label}</span>
      {children}
      {hint && !error && <span className="text-caption text-ink-muted">{hint}</span>}
      {error && <span className="text-caption text-error">{error}</span>}
    </label>
  )
}
