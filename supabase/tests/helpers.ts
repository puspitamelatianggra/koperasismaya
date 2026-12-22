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

/** Awalan nama untuk baris uji. Data tidak bisa dihapus, jadi diberi tanda. */
export function testPrefix(): string {
  return `UJI ${new Date().toISOString()}`
}

export async function createTestConsignor(client: SupabaseClient, name: string): Promise<string> {
  const { data, error } = await client
    .from("consignors")
    .insert({ name, affiliation: "teacher" })
    .select("id")
    .single()
  if (error) throw new Error(`Gagal membuat penitip uji: ${error.message}`)
  return String(data.id)
}

export type TestSession = { client: SupabaseClient; userId: string }

/** Masuk sebagai peran opsional; null kalau akunnya belum diisi di .env.test.local. */
export async function signInIfConfigured(role: TestRole): Promise<TestSession | null> {
  if (!process.env[`TEST_${role}_EMAIL`]) return null
  return signInAs(role)
}
