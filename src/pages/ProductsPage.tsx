import { PageHeader } from "@/components/PageHeader"
import type { Profile } from "@/features/akun/types"
import { ProductsPanel } from "@/features/produk/ProductsPanel"

export function ProductsPage({ profile }: { profile: Profile }) {
  const canEdit = profile.roles.includes("ketua") || profile.roles.includes("sekretaris")
  return (
    <>
      <PageHeader title="Produk">Barang titipan, barang milik koperasi, dan jasa.</PageHeader>
      <ProductsPanel canEdit={canEdit} />
    </>
  )
}
