import { PageHeader } from "@/components/PageHeader"

export function PlaceholderPage({ title, unit }: { title: string; unit: number }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="rounded-[8px] border border-line bg-surface p-4 text-body text-ink-muted">
        Halaman ini belum dibuat. Dijadwalkan di unit {unit}.
      </div>
    </>
  )
}
