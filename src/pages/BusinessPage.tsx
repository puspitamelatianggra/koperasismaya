import { PageHeader } from "@/components/PageHeader"
import type { Profile } from "@/features/akun/types"
import { BusinessPanel } from "@/features/usaha/BusinessPanel"

export function BusinessPage({ profile }: { profile: Profile }) {
  return (
    <>
      <PageHeader title="Usaha sendiri">Barang yang dibeli dengan modal koperasi, dan jasa print/fotokopi.</PageHeader>
      <BusinessPanel canRecord={profile.roles.includes("bendahara")} />
    </>
  )
}
