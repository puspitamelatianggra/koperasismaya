import { useCallback, useEffect, useState } from "react"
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
import { toUserMessage } from "@/lib/errors"
import { formatDateTime, formatRupiah } from "@/lib/format"
import { listDayRecords, voidReceipt, voidSale, type DayRecord } from "./api"

type Props = {
  date: string
  /** Petugas hanya boleh membatalkan catatannya sendiri. */
  onlyOwnBy?: string
  canCorrect: boolean
  onChanged?: () => void
}

/** Daftar catatan satu hari dengan tombol batalkan (koreksi). */
export function CorrectionsList({ date, onlyOwnBy, canCorrect, onChanged }: Props) {
  const [records, setRecords] = useState<DayRecord[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [target, setTarget] = useState<DayRecord | null>(null)

  const load = useCallback(() => {
    listDayRecords(date)
      .then((r) => {
        setRecords(r)
        setError(null)
      })
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [date])

  useEffect(load, [load])

  if (error) return <p className="text-body text-error">{error}</p>
  if (!records) return <p className="text-body text-ink-muted">Memuat catatan…</p>
  if (records.length === 0) return <p className="text-body text-ink-muted">Belum ada catatan.</p>

  return (
    <>
      <ul className="flex flex-col rounded-[16px] border border-line bg-card">
        {records.map((r) => {
          const mayVoid = canCorrect && !r.voidReason && (!onlyOwnBy || r.createdBy === onlyOwnBy)
          return (
            <li key={`${r.kind}-${r.id}`} className="flex flex-col gap-2 border-b border-line px-4 py-3 last:border-b-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className={r.voidReason ? "text-body text-ink-muted line-through" : "text-body"}>{r.title}</p>
                  <p className="text-caption text-ink-muted">
                    {r.createdByName} · <span className="tabular-nums">{formatDateTime(r.createdAt)}</span>
                  </p>
                  {r.voidReason && <p className="text-caption text-warning">Dibatalkan: {r.voidReason}</p>}
                </div>
                {r.amount !== null && (
                  <span className="shrink-0 text-body tabular-nums">{formatRupiah(r.amount)}</span>
                )}
              </div>
              {mayVoid && (
                <div>
                  <Button variant="outline" onClick={() => setTarget(r)}>
                    Batalkan
                  </Button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <VoidDialog
        record={target}
        onClose={() => setTarget(null)}
        onDone={() => {
          load()
          onChanged?.()
        }}
      />
    </>
  )
}

function VoidDialog({ record, onClose, onDone }: { record: DayRecord | null; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setReason("")
    setError(null)
  }, [record])

  async function handleVoid() {
    if (!record) return
    if (!reason.trim()) return setError("Isi alasan koreksi.")
    setSaving(true)
    try {
      if (record.kind === "sale") await voidSale(record.id, reason.trim())
      else await voidReceipt(record.id, reason.trim())
      toast.success("Catatan dibatalkan. Jejaknya tetap tersimpan.")
      onDone()
      onClose()
    } catch (e) {
      setError(toUserMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={record !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-subtitle">Batalkan catatan</DialogTitle>
          <DialogDescription>
            {record?.title}. Catatan tidak dihapus: dibuat koreksi dengan nama Anda dan alasannya.
            {record?.kind === "sale" ? " Stok dikembalikan." : ""}
          </DialogDescription>
        </DialogHeader>
        <Input placeholder="Alasan, misalnya salah jumlah" value={reason} onChange={(e) => setReason(e.target.value)} />
        {error && <p className="text-caption text-error">{error}</p>}
        <DialogFooter>
          <Button onClick={handleVoid} disabled={saving}>
            {saving ? "Menyimpan…" : "Batalkan catatan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
