import { createClient, type SupabaseClient } from "@supabase/supabase-js"

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`${name} belum diisi. Lihat .env.example dan isi .env.test.local.`)
  }
  return value
}

export type TestRole = "PETUGAS" | "KETUA" | "BENDAHARA"

/** Klien Supabase yang sudah masuk sebagai akun uji untuk peran tertentu. */
export async function signInAs(role: TestRole): Promise<{ client: SupabaseClient; userId: string }> {
  const client = createClient(
    requireEnv("VITE_SUPABASE_URL"),
    requireEnv("VITE_SUPABASE_PUBLISHABLE_KEY"),
    { auth: { persistSession: false, autoRefreshToken: false } },
  )
  const { data, error } = await client.auth.signInWithPassword({
    email: requireEnv(`TEST_${role}_EMAIL`),
    password: requireEnv(`TEST_${role}_PASSWORD`),
  })
  if (error) throw new Error(`Gagal masuk sebagai ${role}: ${error.message}`)
  return { client, userId: data.user.id }
}
