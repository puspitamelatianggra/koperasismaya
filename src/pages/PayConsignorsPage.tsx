import { PageHeader } from "@/components/PageHeader"
import { PayablesPanel } from "@/features/titipan/PayablesPanel"

export function PayConsignorsPage() {
  return (
    <>
      <PageHeader title="Setor ke penitip">
        Uang hasil makanan titipan diserahkan ke penitipnya hari ini, dari uang laci. Jumlahnya dihitung otomatis dari yang terjual.
      </PageHeader>
      <PayablesPanel payableSchedules={["daily"]} onlySchedule="daily" />
    </>
  )
}
