import { useCallback, useEffect, useState } from "react"
import { CircleCheck, Clock } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { toUserMessage } from "@/lib/errors"
import { formatDate, formatRupiah } from "@/lib/format"
import { confirmHandover, listHandovers, type Handover } from "./api"

/** Pengelola: daftar serah terima; bendahara mengonfirmasi. */
export function HandoversList({ canConfirm, refreshKey }: { canConfirm: boolean; refreshKey?: number }) {
  const [rows, setRows] = useState<Handover[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(() => {
    listHandovers()
      .then((r) => {
        setRows(r)
        setError(null)
      })
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [])

  useEffect(load, [load, refreshKey])

  async function handleConfirm(id: string) {
    setBusy(id)
    try {
      await confirmHandover(id)
      toast.success("Serah terima dikonfirmasi.")
      load()
    } catch (e) {
      toast.error(toUserMessage(e))
    } finally {
      setBusy(null)
    }
  }

  if (error) return <p className="text-body text-error">{error}</p>
  if (!rows) return <p className="text-body text-ink-muted">Memuat…</p>
  if (rows.length === 0) return <p className="text-body text-ink-muted">Belum ada serah terima.</p>

  return (
    <ul className="flex flex-col rounded-[16px] border border-line bg-card">
      {rows.map((h) => (
        <li key={h.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0">
          <div>
            <p className="text-body font-medium">{formatDate(h.handoverDate)}</p>
            <p className="text-caption text-ink-muted">Dari {h.createdByName}</p>
            {h.confirmedAt ? (
              <p className="flex items-center gap-1 text-caption text-success">
                <CircleCheck className="size-[1em]" aria-hidden /> Diterima bendahara
              </p>
            ) : (
              <p className="flex items-center gap-1 text-caption text-warning">
                <Clock className="size-[1em]" aria-hidden /> Menunggu konfirmasi
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-subtitle font-semibold tabular-nums">{formatRupiah(h.amount)}</span>
            {canConfirm && !h.confirmedAt && (
              <Button variant="outline" disabled={busy === h.id} onClick={() => handleConfirm(h.id)}>
                Sudah diterima
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}
