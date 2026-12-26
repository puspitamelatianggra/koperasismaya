import { useCallback, useEffect, useState } from "react"
import { CircleCheck } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { toUserMessage } from "@/lib/errors"
import { formatRupiah } from "@/lib/format"
import { getHandoverPreview, recordHandover, type HandoverPreview } from "./api"

/** Petugas: serah terima uang ke bendahara setelah tutup kas. */
export function HandoverPanel({ date, refreshKey }: { date: string; refreshKey?: number }) {
  const [preview, setPreview] = useState<HandoverPreview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    getHandoverPreview(date)
      .then((p) => {
        setPreview(p)
        setError(null)
      })
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [date])

  useEffect(load, [load, refreshKey])

  async function handleSave() {
    setSaving(true)
    try {
      const { amount } = await recordHandover(date)
      toast.success(`Serah terima ${formatRupiah(amount)} dicatat. Bendahara akan mengonfirmasi.`)
      load()
    } catch (e) {
      setError(toUserMessage(e))
    } finally {
      setSaving(false)
    }
  }

  if (error) return <p className="text-body text-error">{error}</p>
  if (!preview) return null

  if (preview.already) {
    return (
      <p className="flex items-center gap-2 text-body">
        <CircleCheck className="size-[1.25em] text-success" aria-hidden />
        Serah terima tanggal ini sudah dicatat.
      </p>
    )
  }
  if (!preview.closed) {
    return <p className="text-body text-ink-muted">Tutup kas tanggal ini dulu, lalu catat serah terima ke bendahara.</p>
  }

  return (
    <div className="flex flex-col gap-3 rounded-[16px] border border-line bg-card p-4">
      <dl className="flex flex-col gap-2">
        <div className="flex justify-between gap-3">
          <dt className="text-body text-ink-muted">Uang di laci</dt>
          <dd className="text-body tabular-nums">{formatRupiah(preview.drawer)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-body text-ink-muted">Tetap di laci (kembalian)</dt>
          <dd className="text-body tabular-nums">{formatRupiah(Math.min(preview.openingCash, preview.drawer))}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-body font-medium">Diserahkan ke bendahara</dt>
          <dd className="text-subtitle font-semibold tabular-nums"><span className="stabilo">{formatRupiah(preview.amount)}</span></dd>
        </div>
      </dl>
      <Button onClick={handleSave} disabled={saving || preview.amount <= 0}>
        {saving ? "Menyimpan…" : "Uang sudah diserahkan"}
      </Button>
    </div>
  )
}
