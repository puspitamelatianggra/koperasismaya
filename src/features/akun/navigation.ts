import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  Package,
  Store,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react"
import type { Role } from "./types"

export type NavItem = {
  path: string
  label: string
  icon: LucideIcon
  roles: Role[]
}

// Menu mengikuti ui-context.md. Ini hanya tampilan; pengamanan ada di RLS.
const MANAGERS: Role[] = ["ketua", "sekretaris", "bendahara"]

export const NAV_ITEMS: NavItem[] = [
  { path: "/hari-ini", label: "Hari ini", icon: ClipboardList, roles: ["petugas"] },
  { path: "/barang", label: "Barang", icon: Package, roles: ["petugas"] },
  { path: "/ringkasan", label: "Ringkasan", icon: LayoutDashboard, roles: MANAGERS },
  { path: "/produk", label: "Produk", icon: Package, roles: MANAGERS },
  { path: "/penitip", label: "Penitip", icon: Users, roles: MANAGERS },
  { path: "/kas", label: "Kas", icon: Wallet, roles: ["petugas", ...MANAGERS] },
  { path: "/buku-besar", label: "Buku besar", icon: BookOpen, roles: [...MANAGERS, "pimpinan"] },
  { path: "/usaha", label: "Usaha", icon: Store, roles: MANAGERS },
  { path: "/jadwal", label: "Jadwal", icon: CalendarDays, roles: MANAGERS },
  { path: "/akun", label: "Akun", icon: UserRound, roles: ["petugas", ...MANAGERS, "pimpinan"] },
]

export function navItemsFor(roles: Role[]): NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.some((role) => roles.includes(role)))
}
