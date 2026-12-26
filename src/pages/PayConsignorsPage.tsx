import { Page } from "@/components/Page"
import { PayablesPanel } from "@/features/titipan/PayablesPanel"

export function PayConsignorsPage() {
  return (
    <Page
      title="Setor ke penitip"
      description="Uang hasil makanan titipan diserahkan ke penitipnya hari ini, dari uang laci. Jumlahnya dihitung otomatis dari yang terjual."
      width="narrow"
    >
      <PayablesPanel payableSchedules={["daily"]} onlySchedule="daily" />
    </Page>
  )
}
