import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toUserMessage } from "@/lib/errors"
import { formatRupiah, todayJakarta } from "@/lib/format"
import { getFeeSummary, payShiftFees, type FeeRow } from "./fees"
import { useSetting } from "./settings"

/** Fee petugas per bulan: hari jaga selesai x nominal. */
export function FeePanel({ canPay }: { canPay: boolean }) {
  const [month, setMonth] = useState(todayJakarta().slice(0, 7))
  const [rows, setRows] = useState<FeeRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const nominal = useSetting("shift_fee")

  const load = useCallback(() => {
    getFeeSummary(`${month}-01`)
      .then((r) => {
        setRows(r)
        setError(null)
      })
      .catch((e: unknown) => setError(toUserMessage(e)))
  }, [month])

  useEffect(load, [load])

  async function handlePay(row: FeeRow) {
    setBusy(row.userId)
    try {
      const { amount } = await payShiftFees(row.userId)
      toast.success(`Fee ${row.fullName} ${formatRupiah(amount)} dibayar.`)
      load()
    } catch (e) {
      toast.error(toUserMessage(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-subtitle font-semibold">Fee petugas</h2>
        <Input
          type="month"
          aria-label="Bulan"
          className="w-full sm:w-48"
          value={month}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
        />
      </div>
      {nominal === 0 && (
        <p className="text-caption text-warning">Nominal fee per hari jaga belum diatur. Ketua mengaturnya di halaman Akun.</p>
      )}
      {nominal !== null && nominal > 0 && (
        <p className="text-caption text-ink-muted">
          Nominal sekarang <span className="tabular-nums">{formatRupiah(nominal)}</span> per hari jaga yang sudah tutup kas.
        </p>
      )}
      {error && <p className="text-body text-error">{error}</p>}
      {rows && rows.length === 0 && <p className="text-body text-ink-muted">Belum ada hari jaga yang selesai.</p>}
      {rows && rows.length > 0 && (
        <ul className="flex flex-col rounded-[16px] border border-line bg-card">
          {rows.map((r) => (
            <li key={r.userId} className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 last:border-b-0">
              <div>
                <p className="text-body font-medium">{r.fullName}</p>
                <p className="text-caption text-ink-muted">
                  <span className="tabular-nums">{r.days}</span> hari bulan ini ·{" "}
                  <span className="tabular-nums">{formatRupiah(r.monthAmount)}</span>
                </p>
                <p className="text-caption text-ink-muted">
                  Belum dibayar <span className="tabular-nums">{formatRupiah(r.outstanding)}</span>
                </p>
              </div>
              {canPay && r.outstanding > 0 && (
                <Button variant="outline" disabled={busy === r.userId} onClick={() => handlePay(r)}>
                  Bayar {formatRupiah(r.outstanding)}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
