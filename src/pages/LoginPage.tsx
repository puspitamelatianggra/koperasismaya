import { LoginForm } from "@/features/akun/LoginForm"

export function LoginPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <h1 className="text-title font-extrabold tracking-[-0.02em]">Koperasi Sekolah</h1>
        <p className="mt-2 mb-8 text-body text-ink-muted">
          Pencatatan barang, penjualan, dan kas harian. Masuk dengan akun yang dibuat ketua koperasi.
        </p>
        <div className="rounded-[20px] border border-line bg-card p-5 sm:p-7">
          <LoginForm />
        </div>
      </div>
    </main>
  )
}
