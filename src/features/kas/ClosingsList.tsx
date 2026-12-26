import { useCallback, useEffect, useState } from "react"
import { CircleAlert, CircleCheck } from "lucide-react"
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

  if (error) return <p className="text-body text-error">{error}</p>
  if (!closings) return <p className="text-body text-ink-muted">Memuat…</p>
  if (closings.length === 0) return <p className="text-body text-ink-muted">Belum ada tutup kas.</p>

  return (
    <>
      <ul className="flex flex-col rounded-[16px] border border-line bg-card">
        {closings.map((c) => (
          <li key={c.id} className="flex flex-col gap-2 border-b border-line px-4 py-3 last:border-b-0">
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                className="text-left text-body font-medium underline-offset-4 hover:underline"
                onClick={() => onSelectDate?.(c.closingDate)}
              >
                {formatDate(c.closingDate)}
              </button>
              <span className="text-body tabular-nums">{formatRupiah(c.countedAmount)}</span>
            </div>
            {c.difference === 0 ? (
              <p className="flex items-center gap-1 text-caption text-success">
                <CircleCheck className="size-[1em]" aria-hidden /> Cocok
              </p>
            ) : (
              <div className="flex flex-col gap-1">
                <p className={`flex items-center gap-1 text-caption ${c.isSettled ? "text-ink-muted" : "text-warning"}`}>
                  <CircleAlert className="size-[1em]" aria-hidden />
                  Selisih <span className="tabular-nums">{formatRupiah(c.difference)}</span> ·{" "}
                  {c.isSettled ? "selesai" : "belum selesai"}
                </p>
                {c.note && <p className="text-caption text-ink-muted">Keterangan petugas: {c.note}</p>}
                {c.resolution && <p className="text-caption text-ink-muted">Penjelasan: {c.resolution}</p>}
                {canResolve && !c.isSettled && (
                  <div>
                    <Button variant="outline" onClick={() => setTarget(c)}>
                      Tandai selesai
                    </Button>
                  </div>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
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
          <DialogTitle className="text-subtitle">Selisih sudah terjelaskan</DialogTitle>
          <DialogDescription>
            Kalau selisih karena salah catat, batalkan catatannya saja: selisih akan dihitung ulang. Pakai ini kalau
            penyebabnya sudah jelas dan tidak ada catatan yang salah.
          </DialogDescription>
        </DialogHeader>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Penjelasan" />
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
