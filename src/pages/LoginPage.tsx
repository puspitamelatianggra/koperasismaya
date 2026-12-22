import { LoginForm } from "@/features/akun/LoginForm"

export function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-4 py-8">
      <h1 className="text-title font-semibold">Koperasi Sekolah</h1>
      <p className="mt-2 mb-8 text-body text-ink-muted">Masuk dengan akun dari ketua koperasi.</p>
      <LoginForm />
    </main>
  )
}
