import { BrowserRouter, Navigate, Route, Routes } from "react-router"
import { Toaster } from "@/components/ui/sonner"
import { AppShell } from "@/components/AppShell"
import { AuthProvider, useAuth } from "@/features/akun/AuthProvider"
import { navItemsFor } from "@/features/akun/navigation"
import type { Profile } from "@/features/akun/types"
import { AccountPage } from "@/pages/AccountPage"
import { ConsignorsPage } from "@/pages/ConsignorsPage"
import { LoginPage } from "@/pages/LoginPage"
import { PlaceholderPage } from "@/pages/PlaceholderPage"
import { StatusPage } from "@/pages/StatusPage"

// Unit tempat setiap halaman dibangun, sesuai progress-tracker.md.
const PLACEHOLDERS: Record<string, { title: string; unit: number }> = {
  "/hari-ini": { title: "Hari ini", unit: 5 },
  "/barang": { title: "Barang", unit: 5 },
  "/ringkasan": { title: "Ringkasan", unit: 17 },
  "/produk": { title: "Produk", unit: 3 },
  "/kas": { title: "Kas", unit: 10 },
  "/buku-besar": { title: "Buku besar", unit: 6 },
  "/usaha": { title: "Usaha", unit: 14 },
  "/jadwal": { title: "Jadwal", unit: 4 },
}

function SignedInRoutes({ profile }: { profile: Profile }) {
  const items = navItemsFor(profile.roles)
  const home = items[0]?.path ?? "/akun"

  return (
    <AppShell items={items} userName={profile.fullName}>
      <Routes>
        {items.map((item) =>
          item.path === "/akun" ? (
            <Route key={item.path} path="/akun" element={<AccountPage profile={profile} />} />
          ) : item.path === "/penitip" ? (
            <Route key={item.path} path="/penitip" element={<ConsignorsPage />} />
          ) : (
            <Route
              key={item.path}
              path={item.path}
              element={
                <PlaceholderPage
                  title={PLACEHOLDERS[item.path]?.title ?? item.label}
                  unit={PLACEHOLDERS[item.path]?.unit ?? 0}
                />
              }
            />
          ),
        )}
        <Route path="*" element={<Navigate to={home} replace />} />
      </Routes>
    </AppShell>
  )
}

function AppRoutes() {
  const auth = useAuth()

  switch (auth.status) {
    case "loading":
      return <StatusPage title="Memuat…" message="Menghubungkan ke server." />
    case "error":
      return <StatusPage title="Gagal memuat akun" message={auth.message} showSignOut />
    case "no-role":
      return (
        <StatusPage
          title="Akun belum punya peran"
          message={`Akun ${auth.email} sudah terdaftar, tetapi belum diberi peran. Minta ketua mengaturnya.`}
          showSignOut
        />
      )
    case "signed-out":
      return (
        <Routes>
          <Route path="/masuk" element={<LoginPage />} />
          <Route path="*" element={<Navigate to="/masuk" replace />} />
        </Routes>
      )
    case "signed-in":
      return <SignedInRoutes profile={auth.profile} />
  }
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
      <Toaster position="top-center" />
    </BrowserRouter>
  )
}
