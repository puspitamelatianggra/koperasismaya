import { PageHeader } from "@/components/PageHeader"
import type { Profile } from "@/features/akun/types"
import { ExportPanel } from "@/features/buku-besar/ExportPanel"
import { LedgerPanel } from "@/features/buku-besar/LedgerPanel"
import { ReportsPanel } from "@/features/buku-besar/ReportsPanel"

export function LedgerPage({ profile }: { profile: Profile }) {
  const canExport = profile.roles.some((r) => r === "ketua" || r === "sekretaris" || r === "bendahara")
  return (
    <>
      <PageHeader title="Buku besar">Semua jurnal dibuat otomatis dari setiap transaksi.</PageHeader>
      <div className="flex flex-col gap-8">
        <ReportsPanel />
        {canExport && <ExportPanel />}
        <LedgerPanel canRecordCapital={profile.roles.includes("bendahara")} />
      </div>
    </>
  )
}
