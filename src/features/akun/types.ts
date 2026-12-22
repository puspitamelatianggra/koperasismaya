export const ROLES = ["petugas", "bendahara", "sekretaris", "ketua", "pimpinan"] as const

export type Role = (typeof ROLES)[number]

export const ROLE_LABELS: Record<Role, string> = {
  petugas: "Petugas",
  bendahara: "Bendahara",
  sekretaris: "Sekretaris",
  ketua: "Ketua",
  pimpinan: "Pimpinan",
}

export type Profile = {
  id: string
  fullName: string
  roles: Role[]
}

export type AuthState =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "no-role"; email: string }
  | { status: "error"; message: string }
  | { status: "signed-in"; profile: Profile }

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value)
}
