import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { RowList } from "@/components/Card"
import { Section } from "@/components/Page"
import { StateMessage } from "@/components/StateMessage"
import { StatusText } from "@/components/StatusText"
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
    <Section
      title="Fee petugas"
      description={
        nominal !== null && nominal > 0 ? (
          <>
            <span className="tabular-nums">{formatRupiah(nominal)}</span> per hari jaga yang sudah tutup kas.
          </>
        ) : undefined
      }
      actions={
        <label className="flex w-full flex-col gap-1.5 @sm:w-48">
          <span className="text-caption font-semibold">Bulan</span>
          <Input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        </label>
      }
    >
      {nominal === 0 && (
        <p className="text-caption">
          <StatusText tone="warning">
            Nominal fee per hari jaga belum diatur. Ketua mengaturnya di halaman Akun.
          </StatusText>
        </p>
      )}
      {error && <StateMessage kind="error" onRetry={load}>{error}</StateMessage>}
      {!rows && !error && <StateMessage kind="loading">Menghitung fee…</StateMessage>}
      {rows && rows.length === 0 && <StateMessage kind="empty">Belum ada hari jaga yang selesai bulan ini.</StateMessage>}
      {rows && rows.length > 0 && (
        <RowList>
          {rows.map((r) => (
            <li key={r.userId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-4 md:px-5">
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="text-body font-bold">{r.fullName}</p>
                <p className="text-caption text-ink-muted">
                  <span className="tabular-nums">{r.days}</span> hari bulan ini ·{" "}
                  <span className="tabular-nums">{formatRupiah(r.monthAmount)}</span>
                </p>
                <p className="text-caption">
                  {r.outstanding > 0 ? (
                    <>
                      Belum dibayar <b className="tabular-nums">{formatRupiah(r.outstanding)}</b>
                    </>
                  ) : (
                    <StatusText tone="success">Sudah dibayar semua</StatusText>
                  )}
                </p>
              </div>
              {canPay && r.outstanding > 0 && (
                <Button disabled={busy === r.userId} onClick={() => handlePay(r)}>
                  Bayar {formatRupiah(r.outstanding)}
                </Button>
              )}
            </li>
          ))}
        </RowList>
      )}
    </Section>
  )
}
