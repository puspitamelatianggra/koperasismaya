import { useState } from "react"
import { Wallet } from "lucide-react"
import { FormField } from "@/components/FormField"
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
  const onShift = useOnShiftToday()
  const isPetugas = roles.includes("petugas")
  const isKetua = roles.includes("ketua")
  const canClose = isKetua || (isPetugas && onShift === true)
  const isManager = roles.some((r) => r === "ketua" || r === "sekretaris" || r === "bendahara")
  const canCorrectAfterClosing = roles.includes("bendahara") || roles.includes("sekretaris")
  const openingCash = useSetting("opening_cash")
  const today = todayJakarta()
  const [refreshKey, setRefreshKey] = useState(0)
  const [closingDate, setClosingDate] = useState(today)
  const [selectedDate, setSelectedDate] = useState(today)
  const [fillOpen, setFillOpen] = useState(false)
  const refresh = () => setRefreshKey((k) => k + 1)

  return (
    <>
      <PageHeader title="Kas" />
      <div className="flex flex-col gap-8">
        {isPetugas && onShift && (
          <section className="flex flex-col gap-3">
            <h2 className="text-subtitle font-semibold">Catatan saya hari ini</h2>
            <p className="text-caption text-ink-muted">
              Salah catat? Batalkan lalu catat ulang, selama kas hari ini belum ditutup. Setelah itu, minta bendahara atau
              sekretaris.
            </p>
            <CorrectionsList
              key={`own-${refreshKey}`}
              date={today}
              onlyOwnBy={profile.id}
              canCorrect
              onChanged={refresh}
            />
          </section>
        )}

        {isPetugas && onShift === false && !isManager && (
          <p className="text-body text-ink-muted">
            Anda tidak terjadwal hari ini. Catatan dan tutup kas dikerjakan petugas jaga.
          </p>
        )}

        {canClose && (
          <section className="flex flex-col gap-4 rounded-[16px] bg-surface p-4 sm:p-5">
            <h2 className="text-subtitle font-semibold">Tutup kas</h2>
            <p className="text-caption text-ink-muted">
              Hitung uang di laci setelah semua catatan hari itu masuk. Bisa oleh petugas jaga atau ketua. Setelah
              ditutup, catatan tanggal itu tidak bisa ditambah lagi.
            </p>
            {isKetua && (
              <FormField label="Tanggal" hint="Ketua bisa menutup tanggal lalu yang terlewat.">
                <Input
                  type="date"
                  className="w-full bg-card sm:w-60"
                  value={closingDate}
                  max={today}
                  onChange={(e) => e.target.value && setClosingDate(e.target.value)}
                />
              </FormField>
            )}
            <div className="rounded-[16px] bg-card p-4">
              <CashClosingPanel key={`${isKetua ? closingDate : today}-${refreshKey}`} date={isKetua ? closingDate : today} canRecord onClosed={refresh} />
            </div>
            <div className="flex flex-col gap-3 rounded-[16px] bg-card p-4">
              <h3 className="text-body font-medium">Serah terima ke bendahara</h3>
              <HandoverPanel date={isKetua ? closingDate : today} refreshKey={refreshKey} />
            </div>
          </section>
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
              <ClosingsList canResolve refreshKey={refreshKey} onSelectDate={(d) => setSelectedDate(d)} />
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
