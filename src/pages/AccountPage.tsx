import { PageHeader } from "@/components/PageHeader"
import { AccountPanel } from "@/features/akun/AccountPanel"
import type { Profile } from "@/features/akun/types"

export function AccountPage({ profile }: { profile: Profile }) {
  return (
    <>
      <PageHeader title="Akun" />
      <AccountPanel profile={profile} />
    </>
  )
}
