import { useCallback, useEffect, useState } from "react"
import { CircleAlert, CircleCheck } from "lucide-react"
import { toast } from "sonner"
import { FormField } from "@/components/FormField"
import { RupiahInput } from "@/components/RupiahInput"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { toUserMessage } from "@/lib/errors"
import { formatRupiah } from "@/lib/format"
import { closeCash, getClosingPreview, type ClosingPreview } from "./api"

/** Tutup kas: jumlah seharusnya, uang di laci, selisih, keterangan. */
export function CashClosingPanel({ date, canRecord, onClosed }: { date: string; canRecord: boolean; onClosed?: () => void }) {
  const [preview, setPreview] = useState<ClosingPreview | null>(null)
  const [counted, setCounted] = useState<number | null>(null)
  const [note, setNote] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    getClosingPreview(date)
      .then((p) => {
        setPreview(p)
        setError(null)
      })
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [date])

  useEffect(load, [load])

  if (error) return <p className="text-body text-error">{error}</p>
  if (!preview) return <p className="text-body text-ink-muted">Menghitung…</p>

  if (preview.closed) {
    return (
      <p className="flex items-center gap-2 rounded-[16px] border border-line bg-card p-4 text-body">
        <CircleCheck className="size-[1.25em] text-success" aria-hidden />
        Kas tanggal ini sudah ditutup.
      </p>
    )
  }

  const difference = counted === null ? null : counted - preview.expected

  async function handleClose() {
    if (counted === null) return setError("Isi jumlah uang di laci.")
    if (difference !== 0 && !note.trim()) return setError("Ada selisih. Isi keterangan.")
    setSaving(true)
    try {
      const result = await closeCash(date, counted, note.trim())
      toast.success(
        result.difference === 0
          ? "Kas ditutup. Uang cocok."
          : `Kas ditutup dengan selisih ${formatRupiah(result.difference)}.`,
      )
      load()
      onClosed?.()
    } catch (e) {
      setError(toUserMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-body text-ink-muted">Hitungan uang yang seharusnya ada di laci:</p>
      <dl className="flex flex-col rounded-[16px] border border-line bg-card">
        <Row label="Uang di laci pagi (kembalian)" value={formatRupiah(preview.openingBalance)} muted />
        <Row label="+ Uang dari penjualan" value={formatRupiah(preview.salesToday)} muted />
        <Row label="− Sudah disetor ke penitip" value={formatRupiah(preview.paidToConsignors)} muted />
        {preview.other !== 0 && (
          <Row
            label={preview.other > 0 ? "+ Uang kembalian dari bendahara" : "− Uang lain yang keluar"}
            value={formatRupiah(Math.abs(preview.other))}
            muted
          />
        )}
        <Row label="= Seharusnya di laci" value={formatRupiah(preview.expected)} strong />
      </dl>
      {preview.paidToConsignors === 0 && preview.salesToday > 0 && (
        <p className="text-caption text-ink-muted">
          Belum ada setoran ke penitip hari ini. Kalau penitip makanan sudah dibayar dari laci, catat dulu di "Setor ke
          penitip" supaya hitungannya cocok.
        </p>
      )}

      <FormField label="Uang yang ada di laci sekarang" hint="Hitung semua uang di laci, termasuk uang kembalian.">
        <RupiahInput value={counted} onChange={setCounted} />
      </FormField>

      {difference !== null && (
        <p
          className={
            difference === 0
              ? "flex items-center gap-2 text-body font-medium text-success"
              : "flex items-center gap-2 text-body font-medium text-warning"
          }
        >
          {difference === 0 ? (
            <CircleCheck className="size-[1.25em]" aria-hidden />
          ) : (
            <CircleAlert className="size-[1.25em]" aria-hidden />
          )}
          {difference === 0
            ? "Cocok, tidak ada selisih."
            : `Selisih ${difference > 0 ? "lebih" : "kurang"} ${formatRupiah(Math.abs(difference))}`}
        </p>
      )}

      {difference !== null && difference !== 0 && (
        <FormField label="Keterangan selisih">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Misalnya: kembalian salah, ada pembeli belum bayar" />
        </FormField>
      )}

      {error && <p className="text-caption text-error">{error}</p>}

      <Button onClick={handleClose} disabled={!canRecord || saving || counted === null}>
        {saving ? "Menyimpan…" : "Tutup kas"}
      </Button>
    </div>
  )
}

function Row({ label, value, muted, strong }: { label: string; value: string; muted?: boolean; strong?: boolean }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 border-b border-line px-4 py-3 last:border-b-0">
      <dt className={muted ? "text-body text-ink-muted" : "text-body"}>{label}</dt>
      <dd className={strong ? "text-subtitle font-semibold tabular-nums" : "text-body tabular-nums"}>{strong ? <span className="stabilo">{value}</span> : value}</dd>
    </div>
  )
}
