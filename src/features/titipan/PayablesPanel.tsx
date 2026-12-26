import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { PhotoInput } from "@/components/PhotoInput"
import { StateMessage } from "@/components/StateMessage"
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
import { formatDateTime, formatRupiah } from "@/lib/format"
import type { PaymentSchedule } from "@/features/produk/types"
import { listPayables, payConsignor, uploadReceiptPhoto, type Payable } from "./payments"

type Props = {
  /** Jadwal yang boleh dibayar pengguna ini. */
  payableSchedules: PaymentSchedule[]
  /** Hanya tampilkan jadwal ini (petugas: harian). */
  onlySchedule?: PaymentSchedule
  showSettled?: boolean
}

const SCHEDULE_NAME: Record<PaymentSchedule, string> = {
  daily: "Harian",
  weekly: "Mingguan",
  biweekly: "Dua mingguan",
  monthly: "Bulanan",
}

/** Utang ke penitip, dihitung sistem, dengan tombol bayar. */
export function PayablesPanel({ payableSchedules, onlySchedule, showSettled = false }: Props) {
  const [rows, setRows] = useState<Payable[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [target, setTarget] = useState<Payable | null>(null)

  const load = useCallback(() => {
    listPayables()
      .then((r) => {
        setRows(r)
        setError(null)
      })
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [])

  useEffect(load, [load])

  if (error) return <StateMessage kind="error" onRetry={load}>{error}</StateMessage>
  if (!rows) return <StateMessage kind="loading">Menghitung utang penitip…</StateMessage>

  const visible = rows.filter(
    (r) => (!onlySchedule || r.schedule === onlySchedule) && (showSettled || r.outstanding > 0),
  )
  const total = visible.reduce((s, r) => s + r.outstanding, 0)

  if (visible.length === 0) {
    return <StateMessage kind="empty">Tidak ada utang penitip yang perlu dibayar.</StateMessage>
  }

  return (
    <>
      <ul className="flex flex-col divide-y divide-line rounded-[14px] border border-line bg-card">
        {visible.map((r) => (
          <li
            key={`${r.consignorId}-${r.schedule}`}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-4 md:px-5"
          >
            <div className="min-w-0">
              <p className="text-body font-bold">{r.consignorName}</p>
              <p className="text-caption text-ink-muted">
                {SCHEDULE_NAME[r.schedule]}
                {r.lastPaidAt && (
                  <>
                    {" · terakhir dibayar "}
                    <span className="tabular-nums">{formatDateTime(r.lastPaidAt)}</span>
                  </>
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-figure font-bold tabular-nums">{formatRupiah(r.outstanding)}</span>
              {payableSchedules.includes(r.schedule) && r.outstanding > 0 && (
                <Button onClick={() => setTarget(r)}>Bayar</Button>
              )}
            </div>
          </li>
        ))}
        <li className="flex items-baseline justify-between gap-3 bg-page/60 px-4 py-3 md:px-5">
          <span className="text-body font-bold">Total</span>
          <span className="text-figure font-extrabold tabular-nums">{formatRupiah(total)}</span>
        </li>
      </ul>
      <PayDialog payable={target} onClose={() => setTarget(null)} onPaid={load} />
    </>
  )
}

function PayDialog({ payable, onClose, onPaid }: { payable: Payable | null; onClose: () => void; onPaid: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [note, setNote] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setFile(null)
    setNote("")
    setError(null)
  }, [payable])

  async function handlePay() {
    if (!payable) return
    setSaving(true)
    setError(null)
    try {
      const proof = file ? await uploadReceiptPhoto(file, "bukti-bayar") : null
      const { amount } = await payConsignor(payable.consignorId, payable.schedule, proof, note)
      toast.success(`${payable.consignorName} dibayar ${formatRupiah(amount)}.`)
      onPaid()
      onClose()
    } catch (e) {
      setError(toUserMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={payable !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Bayar {payable?.consignorName}</DialogTitle>
          <DialogDescription>
            Jumlah dihitung sistem dari barang terjual. Serahkan uangnya, lalu simpan.
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-[14px] bg-page px-4 py-4">
          <p className="text-caption font-semibold text-ink-muted">
            {payable?.schedule === "daily" ? "Dibayar dari uang laci" : "Dibayar dari kas bendahara"}
          </p>
          <p className="text-display font-extrabold tracking-[-0.02em] tabular-nums">
            <span className="stabilo">{formatRupiah(payable?.outstanding ?? 0)}</span>
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <PhotoInput file={file} onChange={setFile} />
          <label className="flex flex-col gap-2">
            <span className="text-body font-semibold">Catatan (opsional)</span>
            <Input value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        </div>
        {error && <p role="alert" className="text-caption font-medium text-error">{error}</p>}
        <DialogFooter>
          <Button onClick={handlePay} disabled={saving}>
            {saving ? "Menyimpan…" : "Sudah dibayar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
