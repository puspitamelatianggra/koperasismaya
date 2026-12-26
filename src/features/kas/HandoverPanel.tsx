import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { StateMessage } from "@/components/StateMessage"
import { StatusText } from "@/components/StatusText"
import { SummaryList, SummaryRow } from "@/components/SummaryList"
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

  if (error) return <StateMessage kind="error" onRetry={load}>{error}</StateMessage>
  if (!preview) return <StateMessage kind="loading">Menghitung…</StateMessage>

  if (preview.already) {
    return (
      <p className="text-body">
        <StatusText tone="success">Serah terima tanggal ini sudah dicatat.</StatusText>
      </p>
    )
  }
  if (!preview.closed) {
    return <p className="text-body text-ink-muted">Tutup kas tanggal ini dulu, lalu catat serah terima ke bendahara.</p>
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="-mx-4 border-y border-line md:-mx-5">
        <SummaryList>
          <SummaryRow label="Uang di laci" value={preview.drawer} tone="muted" />
          <SummaryRow
            sign="−"
            label="Tetap di laci"
            hint="Uang kembalian"
            value={Math.min(preview.openingCash, preview.drawer)}
            tone="muted"
          />
          <SummaryRow sign="=" label="Diserahkan ke bendahara" value={preview.amount} tone="total" highlight />
        </SummaryList>
      </div>
      <Button onClick={handleSave} disabled={saving || preview.amount <= 0} className="w-full sm:w-auto sm:self-start">
        {saving ? "Menyimpan…" : "Uang sudah diserahkan"}
      </Button>
    </div>
  )
}
