import { Page } from "@/components/Page"
import { FeePanel } from "@/features/akun/FeePanel"
import { SchedulePanel } from "@/features/akun/SchedulePanel"
import type { Profile } from "@/features/akun/types"

export function SchedulePage({ profile }: { profile: Profile }) {
  const canEdit = profile.roles.includes("ketua") || profile.roles.includes("sekretaris")
  return (
    <Page
      title="Jadwal jaga"
      description={
        canEdit
          ? "Ketuk tanggal untuk mengisi petugas utama dan pengganti."
          : "Hanya ketua dan sekretaris yang bisa mengubah jadwal."
      }
    >
      <div className="grid items-start gap-10 @5xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <SchedulePanel canEdit={canEdit} />
        <FeePanel canPay={profile.roles.includes("bendahara")} />
      </div>
    </Page>
  )
}
