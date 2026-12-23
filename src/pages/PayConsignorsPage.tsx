import { PageHeader } from "@/components/PageHeader"
import { PayablesPanel } from "@/features/titipan/PayablesPanel"

export function PayConsignorsPage() {
  return (
    <>
      <PageHeader title="Bayar penitip harian">
        Makanan harian dibayar hari ini dari uang laci, setelah hitung sisa.
      </PageHeader>
      <PayablesPanel payableSchedules={["daily"]} onlySchedule="daily" />
    </>
  )
}
