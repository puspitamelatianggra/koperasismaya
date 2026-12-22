import { supabase } from "@/lib/supabase"
import { isRole, type Profile } from "./types"

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

/** Mengembalikan null kalau akun belum punya profil atau peran. */
export async function fetchProfile(userId: string): Promise<Profile | null> {
  const [profileResult, rolesResult] = await Promise.all([
    supabase.from("profiles").select("id, full_name").eq("id", userId).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", userId),
  ])

  if (profileResult.error) throw profileResult.error
  if (rolesResult.error) throw rolesResult.error

  const roles = rolesResult.data.map((row) => String(row.role)).filter(isRole)
  if (!profileResult.data || roles.length === 0) return null

  return {
    id: String(profileResult.data.id),
    fullName: String(profileResult.data.full_name),
    roles,
  }
}
