import { Page } from "@/components/Page"
import type { Profile } from "@/features/akun/types"
import { BusinessPanel } from "@/features/usaha/BusinessPanel"

export function BusinessPage({ profile }: { profile: Profile }) {
  return (
    <Page
      title="Usaha sendiri"
      description="Barang yang dibeli dengan modal koperasi, dan jasa print/fotokopi. Angka sejak awal pencatatan."
    >
      <BusinessPanel canRecord={profile.roles.includes("bendahara")} />
    </Page>
  )
}
