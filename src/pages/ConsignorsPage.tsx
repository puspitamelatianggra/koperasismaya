import { PageHeader } from "@/components/PageHeader"
import type { Profile } from "@/features/akun/types"
import { ConsignorsPanel } from "@/features/titipan/ConsignorsPanel"
import { PayablesPanel } from "@/features/titipan/PayablesPanel"

export function ConsignorsPage({ profile }: { profile: Profile }) {
  const isBendahara = profile.roles.includes("bendahara")
  return (
    <>
      <PageHeader title="Penitip">Orang yang menitipkan barang untuk dijual di koperasi.</PageHeader>
      <div className="flex flex-col gap-8">
        <section className="flex flex-col gap-3">
          <h2 className="text-subtitle font-semibold">Utang ke penitip</h2>
          <p className="text-caption text-ink-muted">
            Harian dibayar petugas dari laci. Mingguan dibayar bendahara dari kas bendahara.
          </p>
          <PayablesPanel payableSchedules={isBendahara ? ["weekly"] : []} />
        </section>
        <section className="flex flex-col gap-3">
          <h2 className="text-subtitle font-semibold">Data penitip</h2>
          <ConsignorsPanel />
        </section>
      </div>
    </>
  )
}
