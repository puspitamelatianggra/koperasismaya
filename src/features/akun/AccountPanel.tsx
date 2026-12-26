import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { toUserMessage } from "@/lib/errors"
import { signOut } from "./api"
import { ROLE_LABELS, type Profile } from "./types"

export function AccountPanel({ profile }: { profile: Profile }) {
  const [busy, setBusy] = useState(false)

  async function handleSignOut() {
    setBusy(true)
    try {
      await signOut()
    } catch (error) {
      toast.error(toUserMessage(error))
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <dl className="flex flex-col gap-4 rounded-[16px] border border-line bg-card p-4">
        <div>
          <dt className="text-caption text-ink-muted">Nama</dt>
          <dd className="text-body">{profile.fullName}</dd>
        </div>
        <div>
          <dt className="text-caption text-ink-muted">Peran</dt>
          <dd className="text-body">{profile.roles.map((r) => ROLE_LABELS[r]).join(", ")}</dd>
        </div>
      </dl>
      <Button variant="outline" onClick={handleSignOut} disabled={busy}>
        Keluar
      </Button>
    </div>
  )
}
