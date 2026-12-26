import { useEffect, useState } from "react"
import { Wallet } from "lucide-react"
import { FormField } from "@/components/FormField"
import { PageHeader } from "@/components/PageHeader"
import { StatTile } from "@/components/StatTile"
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
      <>
        <PageHeader title="Kas" />
        <p className="text-body text-ink-muted">
          Anda tidak terjadwal hari ini. Catatan dan tutup kas dikerjakan petugas jaga.
        </p>
      </>
    )
  }

  return (
    <>
      <PageHeader title="Kas" />
      <div className="flex flex-col gap-6">
        {overviewError && <p className="text-body text-error">{overviewError}</p>}
        {overview && (
          <dl className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
            <StatTile
              primary
              label="Uang di laci sekarang"
              value={formatRupiah(overview.drawer)}
              note={overview.todayClosed ? "Kas hari ini sudah ditutup" : "Kas hari ini belum ditutup"}
            />
            <StatTile label="Penjualan hari ini" value={formatRupiah(overview.salesToday)} />
            <StatTile
              label="Menunggu diterima bendahara"
              value={formatRupiah(overview.pendingHandover)}
              note={
                overview.pendingHandoverCount > 0
                  ? `${overview.pendingHandoverCount} serah terima belum dikonfirmasi`
                  : "Semua sudah diterima"
              }
            />
            {overview.treasurer !== null ? (
              <StatTile
                label="Kas bendahara"
                value={formatRupiah(overview.treasurer)}
                note={
                  overview.unsettledDifferences
                    ? `${overview.unsettledDifferences} selisih kas belum selesai`
                    : "Tidak ada selisih yang tertunda"
                }
              />
            ) : (
              <StatTile label="Penjualan bulan ini" value={formatRupiah(overview.salesMonth)} />
            )}
          </dl>
        )}

        {roles.includes("bendahara") && (
          <div>
            <Button variant="outline" onClick={() => setFillOpen(true)}>
              <Wallet className="size-[1.25em]" aria-hidden />
              Isi uang kembalian laci
            </Button>
          </div>
        )}

        <Tabs label="Bagian kas" items={tabs} value={activeTab} onChange={setTab} />

        <div role="tabpanel" className="flex flex-col gap-4">
          {activeTab === "tutup" && canClose && (
            <>
              <p className="text-caption text-ink-muted">
                Hitung uang di laci setelah semua catatan hari itu masuk. Setelah ditutup, catatan tanggal itu tidak bisa
                ditambah lagi.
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
            </>
          )}

          {activeTab === "serah" && (
            <>
              {roles.includes("bendahara") && (
                <p className="text-caption text-ink-muted">
                  Tekan "Sudah diterima" setelah uangnya ada di tangan Anda. Baru saat itu uang tercatat masuk kas
                  bendahara.
                </p>
              )}
              <HandoversList canConfirm={roles.includes("bendahara")} refreshKey={refreshKey} />
              {canClose && (
                <div className="flex flex-col gap-3 rounded-[16px] bg-surface p-4">
                  <h3 className="text-body font-medium">Serah terima yang tertunda</h3>
                  <p className="text-caption text-ink-muted">
                    Kalau saat tutup kas uang belum diserahkan, catat di sini setelah diserahkan.
                  </p>
                  <HandoverPanel date={isKetua ? closingDate : today} refreshKey={refreshKey} />
                </div>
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
                <p className="text-caption text-ink-muted">
                  Salah catat? Batalkan lalu catat ulang, selama kas hari ini belum ditutup. Setelah itu, minta bendahara
                  atau sekretaris.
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

        {roles.includes("bendahara") && (
          <FillDrawerDialog
            open={fillOpen}
            defaultAmount={openingCash ?? 20000}
            onOpenChange={setFillOpen}
            onSaved={refresh}
          />
        )}
      </div>
    </>
  )
}
