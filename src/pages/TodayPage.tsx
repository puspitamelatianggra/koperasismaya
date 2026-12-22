import { PageHeader } from "@/components/PageHeader"
import { TodayShiftCard } from "@/features/akun/TodayShiftCard"
import type { Profile } from "@/features/akun/types"
import { useOnShiftToday } from "@/features/akun/useOnShift"
import { TodayReceipts } from "@/features/stok/TodayReceipts"

export function TodayPage({ profile }: { profile: Profile }) {
  const onShift = useOnShiftToday()
  return (
    <>
      <PageHeader title="Hari ini" />
      <div className="flex flex-col gap-6">
        <TodayShiftCard userId={profile.id} onShift={onShift} />
        <TodayReceipts />
      </div>
    </>
  )
}
