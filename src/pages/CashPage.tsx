import { useEffect, useState } from "react"
import { Wallet } from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Profile } from "@/features/akun/types"
import { useOnShiftToday } from "@/features/akun/useOnShift"
import { useSetting } from "@/features/akun/settings"
import { CashClosingPanel } from "@/features/kas/CashClosingPanel"
import { ClosingsList } from "@/features/kas/ClosingsList"
import { CorrectionsList } from "@/features/kas/CorrectionsList"
import { FillDrawerDialog } from "@/features/kas/FillDrawerDialog"
import { HandoverPanel } from "@/features/kas/HandoverPanel"
import { HandoversList } from "@/features/kas/HandoversList"
import { todayJakarta } from "@/lib/format"

export function CashPage({ profile }: { profile: Profile }) {
  const roles = profile.roles
  const isPetugas = roles.includes("petugas")
  const isManager = roles.some((r) => r === "ketua" || r === "sekretaris" || r === "bendahara")
  const canCorrectAfterClosing = roles.includes("bendahara") || roles.includes("sekretaris")
  const onShift = useOnShiftToday()
  const openingCash = useSetting("opening_cash")
  const today = todayJakarta()
  const [refreshKey, setRefreshKey] = useState(0)
  const [selectedDate, setSelectedDate] = useState(today)
  const [fillOpen, setFillOpen] = useState(false)
  const [closedToday, setClosedToday] = useState(false)
  const refresh = () => setRefreshKey((k) => k + 1)

  useEffect(() => setClosedToday(false), [refreshKey])

  return (
    <>
      <PageHeader title="Kas" />
      <div className="flex flex-col gap-8">
        {isPetugas && onShift && (
          <>
            <section className="flex flex-col gap-3">
              <h2 className="text-subtitle font-semibold">Tutup kas hari ini</h2>
              <CashClosingPanel
                key={refreshKey}
                canRecord={onShift === true}
                onClosed={() => {
                  setClosedToday(true)
                  refresh()
                }}
              />
            </section>
            <section className="flex flex-col gap-3">
              <h2 className="text-subtitle font-semibold">Serah terima ke bendahara</h2>
              <HandoverPanel refreshKey={refreshKey} />
            </section>
            <section className="flex flex-col gap-3">
              <h2 className="text-subtitle font-semibold">Catatan saya hari ini</h2>
              <p className="text-caption text-ink-muted">
                Salah catat? Batalkan sebelum tutup kas, lalu catat ulang. Setelah tutup kas, minta bendahara atau sekretaris.
              </p>
              <CorrectionsList
                key={`own-${refreshKey}`}
                date={today}
                onlyOwnBy={profile.id}
                canCorrect={!closedToday}
                onChanged={refresh}
              />
            </section>
          </>
        )}

        {isPetugas && onShift === false && !isManager && (
          <p className="text-body text-ink-muted">Anda tidak terjadwal hari ini. Tutup kas dilakukan petugas jaga.</p>
        )}

        {isManager && (
          <>
            {roles.includes("bendahara") && (
              <div>
                <Button variant="outline" onClick={() => setFillOpen(true)}>
                  <Wallet className="size-[1.25em]" aria-hidden />
                  Isi uang kembalian laci
                </Button>
              </div>
            )}

            <section className="flex flex-col gap-3">
              <h2 className="text-subtitle font-semibold">Serah terima</h2>
              <HandoversList canConfirm={roles.includes("bendahara")} refreshKey={refreshKey} />
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-subtitle font-semibold">Riwayat tutup kas</h2>
              <ClosingsList
                canResolve
                refreshKey={refreshKey}
                onSelectDate={(d) => setSelectedDate(d)}
              />
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="text-subtitle font-semibold">Catatan per tanggal</h2>
              <Input
                type="date"
                className="w-full sm:w-60"
                value={selectedDate}
                max={today}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              />
              <CorrectionsList
                key={`${selectedDate}-${refreshKey}`}
                date={selectedDate}
                canCorrect={canCorrectAfterClosing}
                onChanged={refresh}
              />
            </section>

            <FillDrawerDialog
              open={fillOpen}
              defaultAmount={openingCash ?? 20000}
              onOpenChange={setFillOpen}
              onSaved={refresh}
            />
          </>
        )}
      </div>
    </>
  )
}
