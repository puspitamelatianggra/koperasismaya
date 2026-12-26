import { LoginForm } from "@/features/akun/LoginForm"

export function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface px-4 py-8">
      <div className="w-full max-w-sm rounded-[24px] bg-card p-6 sm:p-8">
      <h1 className="text-title font-semibold">Koperasi Sekolah</h1>
      <p className="mt-2 mb-8 text-body text-ink-muted">Masuk dengan akun dari ketua koperasi.</p>
      <LoginForm />
      </div>
    </main>
  )
}
