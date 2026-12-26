import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { RowList } from "@/components/Card"
import { StateMessage } from "@/components/StateMessage"
import { StatusText } from "@/components/StatusText"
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

  if (error) return <StateMessage kind="error" onRetry={load}>{error}</StateMessage>
  if (!rows) return <StateMessage kind="loading">Memuat serah terima…</StateMessage>
  if (rows.length === 0) {
    return <StateMessage kind="empty">Belum ada serah terima. Serah terima tercatat saat kas ditutup.</StateMessage>
  }

  return (
    <RowList>
      {rows.map((h) => (
        <li key={h.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-4 md:px-5">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-body font-bold">{formatDate(h.handoverDate)}</p>
            <p className="text-caption text-ink-muted">Dari {h.createdByName}</p>
            <p className="text-caption">
              {h.confirmedAt ? (
                <StatusText tone="success">Diterima bendahara</StatusText>
              ) : (
                <StatusText tone="pending">Menunggu konfirmasi</StatusText>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-figure font-bold tabular-nums">{formatRupiah(h.amount)}</span>
            {canConfirm && !h.confirmedAt && (
              <Button disabled={busy === h.id} onClick={() => handleConfirm(h.id)}>
                Sudah diterima
              </Button>
            )}
          </div>
        </li>
      ))}
    </RowList>
  )
}
