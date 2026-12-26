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
import { Textarea } from "@/components/ui/textarea"
import { toUserMessage } from "@/lib/errors"
import { formatDate, formatRupiah } from "@/lib/format"
import { listClosings, resolveDifference, type ClosingStatus } from "./api"

type Props = { canResolve: boolean; onSelectDate?: (date: string) => void; refreshKey?: number }

/** Riwayat tutup kas untuk pengelola. Selisih belum selesai ditandai. */
export function ClosingsList({ canResolve, onSelectDate, refreshKey }: Props) {
  const [closings, setClosings] = useState<ClosingStatus[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [target, setTarget] = useState<ClosingStatus | null>(null)

  const load = useCallback(() => {
    listClosings()
      .then((c) => {
        setClosings(c)
        setError(null)
      })
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [])

  useEffect(load, [load, refreshKey])

  if (error) return <StateMessage kind="error" onRetry={load}>{error}</StateMessage>
  if (!closings) return <StateMessage kind="loading">Memuat riwayat tutup kas…</StateMessage>
  if (closings.length === 0) return <StateMessage kind="empty">Belum ada tutup kas.</StateMessage>

  return (
    <>
      <p className="text-caption text-ink-muted">Ketuk tanggal untuk melihat catatan hari itu.</p>
      <RowList>
        {closings.map((c) => (
          <li key={c.id} className="flex flex-col gap-2 px-4 py-4 md:px-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <button
                type="button"
                className="min-h-11 text-left text-body font-bold text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary"
                onClick={() => onSelectDate?.(c.closingDate)}
              >
                {formatDate(c.closingDate)}
              </button>
              <span className="text-right">
                <span className="block text-caption text-ink-muted">Uang dihitung</span>
                <span className="text-figure font-bold tabular-nums">{formatRupiah(c.countedAmount)}</span>
              </span>
            </div>
            {c.difference === 0 ? (
              <p className="text-caption">
                <StatusText tone="success">Cocok</StatusText>
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                <p className="text-caption">
                  <StatusText tone={c.isSettled ? "success" : "warning"}>
                    Selisih <span className="tabular-nums">{formatRupiah(c.difference)}</span> ·{" "}
                    {c.isSettled ? "selesai" : "belum selesai"}
                  </StatusText>
                </p>
                {c.note && (
                  <p className="text-caption text-ink-muted">
                    <span className="font-semibold">Keterangan petugas:</span> {c.note}
                  </p>
                )}
                {c.resolution && (
                  <p className="text-caption text-ink-muted">
                    <span className="font-semibold">Penjelasan:</span> {c.resolution}
                  </p>
                )}
                {canResolve && !c.isSettled && (
                  <div className="pt-1">
                    <Button variant="outline" onClick={() => setTarget(c)}>
                      Tandai selesai
                    </Button>
                  </div>
                )}
              </div>
            )}
          </li>
        ))}
      </RowList>
      <ResolveDialog closing={target} onClose={() => setTarget(null)} onDone={load} />
    </>
  )
}

function ResolveDialog({ closing, onClose, onDone }: { closing: ClosingStatus | null; onClose: () => void; onDone: () => void }) {
  const [text, setText] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setText("")
    setError(null)
  }, [closing])

  async function handleSave() {
    if (!closing) return
    if (!text.trim()) return setError("Isi penjelasan.")
    setSaving(true)
    try {
      await resolveDifference(closing.id, text.trim())
      toast.success("Selisih ditandai selesai.")
      onDone()
      onClose()
    } catch (e) {
      setError(toUserMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={closing !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Selisih sudah terjelaskan</DialogTitle>
          <DialogDescription>
            Kalau selisih karena salah catat, batalkan catatannya saja: selisih akan dihitung ulang. Pakai ini kalau
            penyebabnya sudah jelas dan tidak ada catatan yang salah.
          </DialogDescription>
        </DialogHeader>
        <label className="flex flex-col gap-2">
          <span className="text-body font-semibold">Penjelasan</span>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        {error && <p role="alert" className="text-caption font-medium text-error">{error}</p>}
        <DialogFooter>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Menyimpan…" : "Simpan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
