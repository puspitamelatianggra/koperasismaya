import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { RowList } from "@/components/Card"
import { StateMessage } from "@/components/StateMessage"
import { StatusText } from "@/components/StatusText"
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

  if (error) return <StateMessage kind="error" onRetry={load}>{error}</StateMessage>
  if (!records) return <StateMessage kind="loading">Memuat catatan…</StateMessage>
  if (records.length === 0) return <StateMessage kind="empty">Belum ada catatan pada tanggal ini.</StateMessage>

  return (
    <>
      <RowList>
        {records.map((r) => {
          const mayVoid = canCorrect && !r.voidReason && (!onlyOwnBy || r.createdBy === onlyOwnBy)
          return (
            <li key={`${r.kind}-${r.id}`} className="flex flex-col gap-2 px-4 py-4 md:px-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className={r.voidReason ? "text-body text-ink-muted line-through" : "text-body font-semibold"}>
                    {r.title}
                  </p>
                  <p className="text-caption text-ink-muted">
                    {r.createdByName} · <span className="tabular-nums">{formatDateTime(r.createdAt)}</span>
                  </p>
                  {r.voidReason && (
                    <p className="mt-1 text-caption">
                      <StatusText tone="warning">Dibatalkan: {r.voidReason}</StatusText>
                    </p>
                  )}
                </div>
                {r.amount !== null && (
                  <span
                    className={
                      r.voidReason
                        ? "shrink-0 text-body text-ink-muted tabular-nums line-through"
                        : "shrink-0 text-body font-bold tabular-nums"
                    }
                  >
                    {formatRupiah(r.amount)}
                  </span>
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
      </RowList>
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
          <DialogTitle>Batalkan catatan</DialogTitle>
          <DialogDescription>
            {record?.title}. Catatan tidak dihapus: dibuat koreksi dengan nama Anda dan alasannya.
            {record?.kind === "sale" ? " Stok dikembalikan." : ""}
          </DialogDescription>
        </DialogHeader>
        <label className="flex flex-col gap-2">
          <span className="text-body font-semibold">Alasan</span>
          <Input placeholder="Misalnya: salah jumlah" value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        {error && <p role="alert" className="text-caption font-medium text-error">{error}</p>}
        <DialogFooter>
          <Button variant="destructive" onClick={handleVoid} disabled={saving}>
            {saving ? "Menyimpan…" : "Batalkan catatan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
