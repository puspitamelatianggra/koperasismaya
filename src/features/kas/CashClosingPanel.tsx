import { useCallback, useEffect, useState } from "react"
import { CircleAlert, CircleCheck } from "lucide-react"
import { toast } from "sonner"
import { Card } from "@/components/Card"
import { FormField } from "@/components/FormField"
import { RupiahInput } from "@/components/RupiahInput"
import { StateMessage } from "@/components/StateMessage"
import { StatusText } from "@/components/StatusText"
import { SummaryList, SummaryRow } from "@/components/SummaryList"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { toUserMessage } from "@/lib/errors"
import { formatRupiah } from "@/lib/format"
import { cn } from "@/lib/utils"
import { closeCash, getClosingPreview, type CloseResult, type ClosingPreview } from "./api"

/** Tutup kas: jumlah seharusnya, uang di laci, selisih, keterangan. */
export function CashClosingPanel({ date, canRecord, onClosed }: { date: string; canRecord: boolean; onClosed?: () => void }) {
  const [preview, setPreview] = useState<ClosingPreview | null>(null)
  const [counted, setCounted] = useState<number | null>(null)
  const [note, setNote] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [handover, setHandover] = useState(true)
  const [result, setResult] = useState<CloseResult | null>(null)

  const load = useCallback(() => {
    getClosingPreview(date)
      .then((p) => {
        setPreview(p)
        setLoadError(null)
      })
      .catch((e: unknown) => setLoadError(toUserMessage(e)))
  }, [date])

  useEffect(load, [load])

  if (loadError) return <StateMessage kind="error" onRetry={load}>{loadError}</StateMessage>
  if (!preview) return <StateMessage kind="loading">Menghitung uang yang seharusnya ada…</StateMessage>

  if (result) {
    return (
      <Card flush>
        <p className="flex items-center gap-2 border-b border-line px-4 py-4 text-body font-bold md:px-5">
          <CircleCheck className="size-[1.4em] shrink-0 text-success" aria-hidden />
          Kas sudah ditutup. Uangnya sekarang ada di sini:
        </p>
        <SummaryList>
          <SummaryRow label="Tetap di laci" hint="Uang kembalian besok" value={result.staysInDrawer} />
          <SummaryRow
            label={result.handover > 0 ? "Diserahkan ke bendahara" : "Belum diserahkan ke bendahara"}
            value={result.handover}
            tone="total"
            highlight={result.handover > 0}
          />
        </SummaryList>
        {result.handover > 0 && (
          <p className="border-t border-line px-4 py-3 text-caption text-ink-muted md:px-5">
            Bendahara menekan "Sudah diterima" di tab Serah terima setelah menerima uangnya.
          </p>
        )}
      </Card>
    )
  }

  if (preview.closed) {
    return (
      <div className="flex flex-col gap-1 rounded-[14px] border border-line bg-card p-4 md:p-5">
        <p className="text-body">
          <StatusText tone="success">Kas tanggal ini sudah ditutup.</StatusText>
        </p>
        <p className="text-body text-ink-muted">Lihat tab Serah terima untuk uang yang diserahkan ke bendahara.</p>
      </div>
    )
  }

  const difference = counted === null ? null : counted - preview.expected
  const handoverAmount = counted === null ? 0 : Math.max(counted - preview.openingCash, 0)

  async function handleClose() {
    if (counted === null) return setError("Isi jumlah uang di laci.")
    if (difference !== 0 && !note.trim()) return setError("Ada selisih. Isi keterangan.")
    setSaving(true)
    try {
      const closed = await closeCash(date, counted, note.trim(), handover)
      toast.success(
        closed.difference === 0
          ? "Kas ditutup. Uang cocok."
          : `Kas ditutup dengan selisih ${formatRupiah(closed.difference)}.`,
      )
      setResult(closed)
      onClosed?.()
    } catch (e) {
      setError(toUserMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Card title="Seharusnya di laci" description="Dihitung sistem dari catatan hari itu." flush>
        <SummaryList>
          <SummaryRow label="Uang di laci pagi" hint="Uang kembalian" value={preview.openingBalance} tone="muted" />
          <SummaryRow sign="+" label="Uang dari penjualan" value={preview.salesToday} tone="muted" />
          <SummaryRow sign="−" label="Sudah disetor ke penitip" value={preview.paidToConsignors} tone="muted" />
          {preview.other !== 0 && (
            <SummaryRow
              sign={preview.other > 0 ? "+" : "−"}
              label={preview.other > 0 ? "Uang kembalian dari bendahara" : "Uang lain yang keluar"}
              value={Math.abs(preview.other)}
              tone="muted"
            />
          )}
          <SummaryRow sign="=" label="Seharusnya di laci" value={preview.expected} tone="total" highlight />
        </SummaryList>
      </Card>

      {preview.paidToConsignors === 0 && preview.salesToday > 0 && (
        <p className="flex items-start gap-2 rounded-[14px] bg-attention px-4 py-3 text-body">
          <CircleAlert className="mt-0.5 size-[1.2em] shrink-0 text-warning" aria-hidden />
          <span>
            Belum ada setoran ke penitip hari ini. Kalau penitip makanan sudah dibayar dari laci, catat dulu di "Setor
            ke penitip" supaya hitungannya cocok.
          </span>
        </p>
      )}

      <Card title="Hitung uang di laci">
        <div className="flex flex-col gap-4">
          <FormField label="Uang yang ada di laci sekarang" hint="Hitung semua uang di laci, termasuk uang kembalian.">
            <RupiahInput value={counted} onChange={setCounted} />
          </FormField>

          {difference !== null && (
            <p
              aria-live="polite"
              className={cn(
                "flex items-center gap-2 rounded-[10px] px-3 py-3 text-body font-bold",
                difference === 0 ? "bg-page text-success" : "bg-attention text-warning",
              )}
            >
              {difference === 0 ? (
                <CircleCheck className="size-[1.25em] shrink-0" aria-hidden />
              ) : (
                <CircleAlert className="size-[1.25em] shrink-0" aria-hidden />
              )}
              {difference === 0 ? (
                "Cocok, tidak ada selisih."
              ) : (
                <span>
                  Selisih {difference > 0 ? "lebih" : "kurang"}{" "}
                  <span className="tabular-nums">{formatRupiah(Math.abs(difference))}</span>
                </span>
              )}
            </p>
          )}

          {difference !== null && difference !== 0 && (
            <FormField label="Keterangan selisih">
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Misalnya: kembalian salah, ada pembeli belum bayar"
              />
            </FormField>
          )}
        </div>
      </Card>

      {counted !== null && (
        <label className="flex cursor-pointer items-start gap-3 rounded-[14px] border border-line bg-surface/60 p-4 hover:bg-surface md:p-5">
          <input
            type="checkbox"
            className="mt-0.5 size-6 shrink-0 accent-[var(--accent-primary)]"
            checked={handover}
            onChange={(e) => setHandover(e.target.checked)}
          />
          <span className="flex flex-col gap-1">
            <span className="text-body font-bold">Serahkan ke bendahara sekarang</span>
            <span className="text-body text-ink-muted">
              {handoverAmount > 0 ? (
                <>
                  <b className="tabular-nums text-ink">{formatRupiah(handoverAmount)}</b> diserahkan ke bendahara,{" "}
                  <span className="tabular-nums">{formatRupiah(Math.min(counted, preview.openingCash))}</span> tetap di
                  laci sebagai uang kembalian besok.
                </>
              ) : (
                "Uang di laci tidak lebih dari uang kembalian, jadi tidak ada yang diserahkan."
              )}
            </span>
          </span>
        </label>
      )}

      {error && (
        <p role="alert" className="flex items-start gap-1.5 text-body font-medium text-error">
          <CircleAlert className="mt-0.5 size-[1.2em] shrink-0" aria-hidden />
          {error}
        </p>
      )}

      <Button onClick={handleClose} disabled={!canRecord || saving || counted === null} className="w-full sm:w-auto sm:self-start">
        {saving
          ? "Menyimpan…"
          : handover && handoverAmount > 0
            ? `Tutup kas & serahkan ${formatRupiah(handoverAmount)}`
            : "Tutup kas"}
      </Button>
    </div>
  )
}
