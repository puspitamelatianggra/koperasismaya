import { createClient, type SupabaseClient } from "@supabase/supabase-js"

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`${name} belum diisi. Lihat .env.example dan isi .env.test.local.`)
  }
  return value
}

export type TestRole = "PETUGAS" | "KETUA" | "BENDAHARA" | "PIMPINAN"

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

/** Tanggal hari ini WIB, sama dengan public.school_today(). */
export function schoolToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date())
}

/** Memastikan petugas uji terjadwal hari ini (dipakai uji pencatatan harian). */
export async function ensureOnShiftToday(ketua: TestSession, petugasId: string): Promise<void> {
  const today = schoolToday()
  const existing = await ketua.client.from("shifts").select("id, main_user_id").eq("shift_date", today).maybeSingle()
  if (existing.error) throw new Error(existing.error.message)
  const result = existing.data
    ? await ketua.client.from("shifts").update({ main_user_id: petugasId, backup_user_id: null }).eq("id", existing.data.id)
    : await ketua.client.from("shifts").insert({ shift_date: today, main_user_id: petugasId })
  if (result.error) throw new Error(`Gagal mengatur jadwal hari ini: ${result.error.message}`)
}

/** Menghapus jadwal hari ini (untuk menguji penolakan guru tidak terjadwal). */
export async function clearShiftToday(ketua: TestSession): Promise<void> {
  const { error } = await ketua.client.from("shifts").delete().eq("shift_date", schoolToday())
  if (error) throw new Error(error.message)
}

type ProductFields = {
  name: string
  kind: "food" | "drink" | "stationery" | "service"
  owner_type: "consignor" | "cooperative"
  consignor_id?: string | null
  consign_price?: number | null
  sale_price: number
  payment_schedule?: "daily" | "weekly" | null
}

export async function createTestProduct(ketua: TestSession, fields: ProductFields): Promise<string> {
  const { data, error } = await ketua.client.from("products").insert(fields).select("id").single()
  if (error) throw new Error(`Gagal membuat produk uji: ${error.message}`)
  return String(data.id)
}

export async function stockOf(session: TestSession, productId: string): Promise<number> {
  const { data, error } = await session.client
    .from("product_stock")
    .select("on_hand")
    .eq("product_id", productId)
    .single()
  if (error) throw new Error(error.message)
  return Number(data.on_hand)
}
