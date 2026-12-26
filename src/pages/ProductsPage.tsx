import { Page } from "@/components/Page"
import type { Profile } from "@/features/akun/types"
import { ProductsPanel } from "@/features/produk/ProductsPanel"

export function ProductsPage({ profile }: { profile: Profile }) {
  const canEdit = profile.roles.includes("ketua") || profile.roles.includes("sekretaris")
  return (
    <Page
      title="Produk"
      description={
        canEdit
          ? "Barang titipan, barang milik koperasi, dan jasa. Ketuk nama produk untuk mengubah harga atau datanya."
          : "Barang titipan, barang milik koperasi, dan jasa. Ketuk nama produk untuk melihat rinciannya."
      }
    >
      <ProductsPanel canEdit={canEdit} />
    </Page>
  )
}
