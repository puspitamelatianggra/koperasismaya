import { PageHeader } from "@/components/PageHeader"
import { FeePanel } from "@/features/akun/FeePanel"
import { SchedulePanel } from "@/features/akun/SchedulePanel"
import type { Profile } from "@/features/akun/types"

export function SchedulePage({ profile }: { profile: Profile }) {
  const canEdit = profile.roles.includes("ketua") || profile.roles.includes("sekretaris")
  return (
    <>
      <PageHeader title="Jadwal jaga">
        {canEdit ? "Ketuk tanggal untuk mengisi petugas utama dan pengganti." : "Hanya ketua dan sekretaris yang bisa mengubah jadwal."}
      </PageHeader>
      <div className="flex flex-col gap-10">
        <SchedulePanel canEdit={canEdit} />
        <FeePanel canPay={profile.roles.includes("bendahara")} />
      </div>
    </>
  )
}
