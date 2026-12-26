import { useState } from "react"
import { LogOut } from "lucide-react"
import { toast } from "sonner"
import { Card } from "@/components/Card"
import { SummaryList } from "@/components/SummaryList"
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
    <div className="flex flex-col gap-4">
      <Card flush>
        <SummaryList>
          <div className="flex flex-col gap-0.5 px-4 py-3 md:px-5">
            <dt className="text-caption font-semibold text-ink-muted">Nama</dt>
            <dd className="text-body font-bold">{profile.fullName}</dd>
          </div>
          <div className="flex flex-col gap-0.5 px-4 py-3 md:px-5">
            <dt className="text-caption font-semibold text-ink-muted">Peran</dt>
            <dd className="text-body">{profile.roles.map((r) => ROLE_LABELS[r]).join(", ")}</dd>
          </div>
        </SummaryList>
      </Card>
      <div>
        <Button variant="outline" onClick={handleSignOut} disabled={busy} className="w-full @sm:w-auto">
          <LogOut aria-hidden />
          {busy ? "Keluar…" : "Keluar"}
        </Button>
      </div>
    </div>
  )
}
