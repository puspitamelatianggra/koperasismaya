import { PageHeader } from "@/components/PageHeader"
import { AccountPanel } from "@/features/akun/AccountPanel"
import { SettingsPanel } from "@/features/akun/SettingsPanel"
import type { Profile } from "@/features/akun/types"

export function AccountPage({ profile }: { profile: Profile }) {
  return (
    <>
      <PageHeader title="Akun" />
      <div className="flex flex-col gap-8">
        <AccountPanel profile={profile} />
        {profile.roles.some((r) => r !== "petugas") && <SettingsPanel canEdit={profile.roles.includes("ketua")} />}
      </div>
    </>
  )
}
