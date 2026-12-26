import { useEffect, useState } from "react"
import { Wallet } from "lucide-react"
import { Card } from "@/components/Card"
import { FormField } from "@/components/FormField"
import { Page } from "@/components/Page"
import { StatTile } from "@/components/StatTile"
import { StateMessage } from "@/components/StateMessage"
import { DayClosedStatus } from "@/components/StatusText"
import { SummaryList, SummaryRow } from "@/components/SummaryList"
import { Tabs, type TabItem } from "@/components/Tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Profile } from "@/features/akun/types"
import { useOnShiftToday } from "@/features/akun/useOnShift"
import { useSetting } from "@/features/akun/settings"
import { getCashOverview, type CashOverview } from "@/features/kas/api"
import { CashClosingPanel } from "@/features/kas/CashClosingPanel"
import { ClosingsList } from "@/features/kas/ClosingsList"
import { CorrectionsList } from "@/features/kas/CorrectionsList"
import { FillDrawerDialog } from "@/features/kas/FillDrawerDialog"
import { HandoverPanel } from "@/features/kas/HandoverPanel"
import { HandoversList } from "@/features/kas/HandoversList"
import { toUserMessage } from "@/lib/errors"
import { formatRupiah, todayJakarta } from "@/lib/format"

type Tab = "tutup" | "serah" | "riwayat" | "catatan"

export function CashPage({ profile }: { profile: Profile }) {
  const roles = profile.roles
  const onShift = useOnShiftToday()
  const isPetugas = roles.includes("petugas")
  const isKetua = roles.includes("ketua")
  const isManager = roles.some((r) => r === "ketua" || r === "sekretaris" || r === "bendahara")
  const canClose = isKetua || (isPetugas && onShift === true)
  const canCorrectAfterClosing = roles.includes("bendahara") || roles.includes("sekretaris")
  const openingCash = useSetting("opening_cash")
  const today = todayJakarta()

  const [overview, setOverview] = useState<CashOverview | null>(null)
  const [overviewError, setOverviewError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [closingDate, setClosingDate] = useState(today)
  const [recordsDate, setRecordsDate] = useState(today)
  const [fillOpen, setFillOpen] = useState(false)
  const refresh = () => setRefreshKey((k) => k + 1)

  useEffect(() => {
    if (!isManager && onShift !== true) return
    getCashOverview()
      .then((o) => {
        setOverview(o)
        setOverviewError(null)
      })
      .catch((e: unknown) => setOverviewError(toUserMessage(e)))
  }, [refreshKey, isManager, onShift])

  const tabs: TabItem<Tab>[] = [
    ...(canClose ? [{ value: "tutup" as const, label: "Tutup kas" }] : []),
    { value: "serah", label: "Serah terima", count: overview?.pendingHandoverCount },
    ...(isManager
      ? [{ value: "riwayat" as const, label: "Riwayat tutup kas", count: overview?.unsettledDifferences ?? undefined }]
      : []),
    { value: "catatan", label: isManager ? "Catatan & koreksi" : "Catatan saya" },
  ]
  const [tab, setTab] = useState<Tab>(canClose ? "tutup" : "serah")
  const activeTab = tabs.some((t) => t.value === tab) ? tab : (tabs[0]?.value ?? "serah")

  if (!isManager && onShift === false) {
    return (
      <Page title="Kas" width="narrow">
        <StateMessage kind="empty">
          Anda tidak terjadwal hari ini. Catatan dan tutup kas dikerjakan petugas jaga.
        </StateMessage>
      </Page>
    )
  }

  return (
    <Page
      title="Kas"
      description="Uang di laci, tutup kas harian, dan serah terima ke bendahara."
      actions={
        roles.includes("bendahara") && (
          <Button variant="outline" onClick={() => setFillOpen(true)}>
            <Wallet aria-hidden />
            Isi uang kembalian laci
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-8">
        {overviewError && <StateMessage kind="error" onRetry={refresh}>{overviewError}</StateMessage>}
        {!overview && !overviewError && <StateMessage kind="loading">Memuat ringkasan kas…</StateMessage>}
        {overview && (
          <div className="grid gap-3 @2xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <dl className="grid">
              <StatTile
                primary
                highlight={false}
                label="Uang di laci sekarang"
                value={formatRupiah(overview.drawer)}
                note={<DayClosedStatus closed={overview.todayClosed} />}
                className="justify-center"
              />
            </dl>
            <Card flush>
              <SummaryList>
                <SummaryRow label="Penjualan hari ini" value={overview.salesToday} />
                <SummaryRow
                  label="Menunggu diterima bendahara"
                  hint={
                    overview.pendingHandoverCount > 0
                      ? `${overview.pendingHandoverCount} serah terima belum dikonfirmasi`
                      : "Semua sudah diterima"
                  }
                  value={overview.pendingHandover}
                />
                {overview.treasurer !== null ? (
                  <SummaryRow
                    label="Kas bendahara"
                    hint={
                      overview.unsettledDifferences
                        ? `${overview.unsettledDifferences} selisih kas belum selesai`
                        : "Tidak ada selisih yang tertunda"
                    }
                    value={overview.treasurer}
                  />
                ) : (
                  <SummaryRow label="Penjualan bulan ini" value={overview.salesMonth} />
                )}
              </SummaryList>
            </Card>
          </div>
        )}

        <div className="flex flex-col gap-5">
          <Tabs label="Bagian kas" items={tabs} value={activeTab} onChange={setTab} />

          <div role="tabpanel" className="flex flex-col gap-5">
            {activeTab === "tutup" && canClose && (
              <div className="flex max-w-2xl flex-col gap-5">
                <p className="text-body text-ink-muted">
                  Hitung uang di laci setelah semua catatan hari itu masuk. Setelah ditutup, catatan tanggal itu tidak
                  bisa ditambah lagi.
                </p>
                {isKetua && (
                  <FormField label="Tanggal" hint="Ketua bisa menutup tanggal lalu yang terlewat.">
                    <Input
                      type="date"
                      className="w-full sm:w-60"
                      value={closingDate}
                      max={today}
                      onChange={(e) => e.target.value && setClosingDate(e.target.value)}
                    />
                  </FormField>
                )}
                <CashClosingPanel
                  key={`${isKetua ? closingDate : today}-${refreshKey}`}
                  date={isKetua ? closingDate : today}
                  canRecord
                  onClosed={refresh}
                />
              </div>
            )}

            {activeTab === "serah" && (
              <>
                {roles.includes("bendahara") && (
                  <p className="text-body text-ink-muted">
                    Tekan "Sudah diterima" setelah uangnya ada di tangan Anda. Baru saat itu uang tercatat masuk kas
                    bendahara.
                  </p>
                )}
                <HandoversList canConfirm={roles.includes("bendahara")} refreshKey={refreshKey} />
                {canClose && (
                  <Card
                    title="Serah terima yang tertunda"
                    description="Kalau saat tutup kas uang belum diserahkan, catat di sini setelah diserahkan."
                    className="max-w-2xl"
                  >
                    <HandoverPanel date={isKetua ? closingDate : today} refreshKey={refreshKey} />
                  </Card>
                )}
              </>
            )}

            {activeTab === "riwayat" && isManager && (
              <ClosingsList
                canResolve
                refreshKey={refreshKey}
                onSelectDate={(d) => {
                  setRecordsDate(d)
                  setTab("catatan")
                }}
              />
            )}

            {activeTab === "catatan" && (
              <>
                {isManager ? (
                  <FormField label="Tanggal">
                    <Input
                      type="date"
                      className="w-full sm:w-60"
                      value={recordsDate}
                      max={today}
                      onChange={(e) => e.target.value && setRecordsDate(e.target.value)}
                    />
                  </FormField>
                ) : (
                  <p className="text-body text-ink-muted">
                    Salah catat? Batalkan lalu catat ulang, selama kas hari ini belum ditutup. Setelah itu, minta
                    bendahara atau sekretaris.
                  </p>
                )}
                <CorrectionsList
                  key={`${isManager ? recordsDate : today}-${refreshKey}`}
                  date={isManager ? recordsDate : today}
                  onlyOwnBy={isManager ? undefined : profile.id}
                  canCorrect={isManager ? canCorrectAfterClosing : true}
                  onChanged={refresh}
                />
              </>
            )}
          </div>
        </div>

        {roles.includes("bendahara") && (
          <FillDrawerDialog
            open={fillOpen}
            defaultAmount={openingCash ?? 20000}
            onOpenChange={setFillOpen}
            onSaved={refresh}
          />
        )}
      </div>
    </Page>
  )
}
