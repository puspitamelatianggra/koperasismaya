import { PageHeader } from "@/components/PageHeader"
import { ConsignorsPanel } from "@/features/titipan/ConsignorsPanel"

export function ConsignorsPage() {
  return (
    <>
      <PageHeader title="Penitip">Orang yang menitipkan barang untuk dijual di koperasi.</PageHeader>
      <ConsignorsPanel />
    </>
  )
}
