import { PageHeader } from "@/components/PageHeader"
import type { Profile } from "@/features/akun/types"
import { LedgerPanel } from "@/features/buku-besar/LedgerPanel"

export function LedgerPage({ profile }: { profile: Profile }) {
  return (
    <>
      <PageHeader title="Buku besar">Semua jurnal dibuat otomatis dari setiap transaksi.</PageHeader>
      <LedgerPanel canRecordCapital={profile.roles.includes("bendahara")} />
    </>
  )
}
