import type { ReactNode } from "react"
import { BrowserRouter, Navigate, Route, Routes } from "react-router"
import { Toaster } from "@/components/ui/sonner"
import { AppShell } from "@/components/AppShell"
import { AuthProvider, useAuth } from "@/features/akun/AuthProvider"
import { navItemsFor } from "@/features/akun/navigation"
import type { Profile } from "@/features/akun/types"
import { AccountPage } from "@/pages/AccountPage"
import { ConsignorsPage } from "@/pages/ConsignorsPage"
import { GoodsPage } from "@/pages/GoodsPage"
import { LedgerPage } from "@/pages/LedgerPage"
import { LoginPage } from "@/pages/LoginPage"
import { PlaceholderPage } from "@/pages/PlaceholderPage"
import { ProductsPage } from "@/pages/ProductsPage"
import { SchedulePage } from "@/pages/SchedulePage"
import { StatusPage } from "@/pages/StatusPage"
import { TodayPage } from "@/pages/TodayPage"

// Halaman yang sudah dibangun. Menu yang belum ada di sini memakai
// PLACEHOLDERS (unit pembangunnya sesuai progress-tracker.md).
const PAGES: Record<string, (profile: Profile) => ReactNode> = {
  "/akun": (profile) => <AccountPage profile={profile} />,
  "/penitip": () => <ConsignorsPage />,
  "/produk": (profile) => <ProductsPage profile={profile} />,
  "/jadwal": (profile) => <SchedulePage profile={profile} />,
  "/hari-ini": (profile) => <TodayPage profile={profile} />,
  "/barang": () => <GoodsPage />,
  "/buku-besar": (profile) => <LedgerPage profile={profile} />,
}

const PLACEHOLDERS: Record<string, { title: string; unit: number }> = {
  "/ringkasan": { title: "Ringkasan", unit: 17 },
  "/kas": { title: "Kas", unit: 10 },
  "/usaha": { title: "Usaha", unit: 14 },
}

function SignedInRoutes({ profile }: { profile: Profile }) {
  const items = navItemsFor(profile.roles)
  const home = items[0]?.path ?? "/akun"

  return (
    <AppShell items={items} userName={profile.fullName}>
      <Routes>
        {items.map((item) => {
          const page = PAGES[item.path]
          const placeholder = PLACEHOLDERS[item.path]
          return (
            <Route
              key={item.path}
              path={item.path}
              element={
                page ? (
                  page(profile)
                ) : (
                  <PlaceholderPage title={placeholder?.title ?? item.label} unit={placeholder?.unit ?? 0} />
                )
              }
            />
          )
        })}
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
