import { useState } from "react"
import { Page } from "@/components/Page"
import { Tabs, type TabItem } from "@/components/Tabs"
import type { Profile } from "@/features/akun/types"
import { ExportPanel } from "@/features/buku-besar/ExportPanel"
import { LedgerPanel } from "@/features/buku-besar/LedgerPanel"
import { ReportsPanel } from "@/features/buku-besar/ReportsPanel"

type Tab = "laporan" | "jurnal" | "ekspor"

/** Tiga bagian dalam tab, supaya laporan tidak tertimbun daftar jurnal yang panjang di HP. */
export function LedgerPage({ profile }: { profile: Profile }) {
  const canExport = profile.roles.some((r) => r === "ketua" || r === "sekretaris" || r === "bendahara")
  const tabs: TabItem<Tab>[] = [
    { value: "laporan", label: "Laporan" },
    { value: "jurnal", label: "Saldo & jurnal" },
    ...(canExport ? [{ value: "ekspor" as const, label: "Ekspor data" }] : []),
  ]
  const [tab, setTab] = useState<Tab>("laporan")

  return (
    <Page title="Buku besar" description="Laporan keuangan dan semua jurnal, dibuat otomatis dari setiap transaksi.">
      <div className="flex flex-col gap-6">
        <Tabs label="Bagian buku besar" items={tabs} value={tab} onChange={setTab} />
        <div role="tabpanel">
          {tab === "laporan" && <ReportsPanel />}
          {tab === "jurnal" && <LedgerPanel canRecordCapital={profile.roles.includes("bendahara")} />}
          {tab === "ekspor" && canExport && <ExportPanel />}
        </div>
      </div>
    </Page>
  )
}
