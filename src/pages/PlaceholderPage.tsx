import { Page } from "@/components/Page"
import { StateMessage } from "@/components/StateMessage"

export function PlaceholderPage({ title, unit }: { title: string; unit: number }) {
  return (
    <Page title={title} width="narrow">
      <StateMessage kind="empty">Halaman ini belum dibuat. Dijadwalkan di unit {unit}.</StateMessage>
    </Page>
  )
}
