import { Page, Section } from "@/components/Page"
import type { Profile } from "@/features/akun/types"
import { ConsignorsPanel } from "@/features/titipan/ConsignorsPanel"
import { PayablesPanel } from "@/features/titipan/PayablesPanel"

export function ConsignorsPage({ profile }: { profile: Profile }) {
  const isBendahara = profile.roles.includes("bendahara")
  return (
    <Page title="Penitip" description="Orang yang menitipkan barang untuk dijual di koperasi, dan uang hak mereka.">
      <div className="flex flex-col gap-10">
        <Section
          title="Utang ke penitip"
          description="Harian disetor petugas dari laci. Mingguan, dua mingguan, dan bulanan dibayar bendahara dari kas bendahara."
        >
          <PayablesPanel payableSchedules={isBendahara ? ["weekly", "biweekly", "monthly"] : []} />
        </Section>
        <Section title="Data penitip" description="Ketuk nama penitip untuk mengubah datanya.">
          <ConsignorsPanel />
        </Section>
      </div>
    </Page>
  )
}
