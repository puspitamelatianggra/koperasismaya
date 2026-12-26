import { Button } from "@/components/ui/button"
import { signOut } from "@/features/akun/api"

type Props = { title: string; message: string; showSignOut?: boolean }

export function StatusPage({ title, message, showSignOut = false }: Props) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-4 px-4">
      <p className="text-caption font-bold text-ink-muted">Koperasi Sekolah</p>
      <h1 className="text-title font-extrabold tracking-[-0.02em]">{title}</h1>
      <p role="status" className="text-body text-ink-muted">
        {message}
      </p>
      {showSignOut && (
        <Button variant="outline" onClick={() => void signOut()}>
          Keluar
        </Button>
      )}
    </main>
  )
}
