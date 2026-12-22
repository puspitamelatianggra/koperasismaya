import { afterAll, beforeAll, describe, expect, it } from "vitest"
import type { SupabaseClient } from "@supabase/supabase-js"
import { signInAs } from "./helpers"

// Baris uji memakai awalan "UJI" dan ditandai tidak aktif di akhir,
// karena penitip tidak bisa dihapus.
const PREFIX = `UJI ${new Date().toISOString()}`

let petugas: { client: SupabaseClient; userId: string }
let ketua: { client: SupabaseClient; userId: string }
let bendahara: { client: SupabaseClient; userId: string } | null = null
// Akun bendahara opsional. Kalau belum dibuat, uji bendahara dilewati.
const hasBendahara = !!process.env.TEST_BENDAHARA_EMAIL
const createdIds: string[] = []

beforeAll(async () => {
  petugas = await signInAs("PETUGAS")
  ketua = await signInAs("KETUA")
  if (hasBendahara) bendahara = await signInAs("BENDAHARA")
})

afterAll(async () => {
  if (createdIds.length > 0) {
    await ketua.client.from("consignors").update({ is_active: false }).in("id", createdIds)
  }
  await Promise.all([petugas, ketua, bendahara].map((s) => s?.client.auth.signOut()))
})

async function insertAs(client: SupabaseClient, name: string, extra: Record<string, unknown> = {}) {
  const result = await client
    .from("consignors")
    .insert({ name: `${PREFIX} ${name}`, affiliation: "teacher", ...extra })
    .select("id, created_by, updated_by")
    .single()
  if (result.data) createdIds.push(String(result.data.id))
  return result
}

describe("data penitip", () => {
  it("ketua menambah penitip; pencatat diisi database, bukan dari aplikasi", async () => {
    const { data, error } = await insertAs(ketua.client, "Bu Sri", {
      phone: "0812 3456 7890",
      created_by: petugas.userId,
    })
    expect(error).toBeNull()
    expect(data?.created_by).toBe(ketua.userId)
    expect(data?.updated_by).toBe(ketua.userId)
  })

  it("setiap perubahan tercatat di riwayat beserta pengubahnya", async () => {
    const { data: created } = await insertAs(ketua.client, "Pak Budi")
    const id = String(created?.id)

    const update = await ketua.client
      .from("consignors")
      .update({ payment_account: "BRI 123 a.n. Budi" })
      .eq("id", id)
      .select("updated_by")
      .single()
    expect(update.error).toBeNull()
    expect(update.data?.updated_by).toBe(ketua.userId)

    const history = await ketua.client
      .from("consignor_history")
      .select("action, changed_by, old_data, new_data")
      .eq("consignor_id", id)
      .order("changed_at")
    expect(history.data?.map((h) => h.action)).toEqual(["insert", "update"])
    expect(history.data?.[1]?.changed_by).toBe(ketua.userId)
    expect(history.data?.[1]?.old_data?.payment_account).toBeNull()
    expect(history.data?.[1]?.new_data?.payment_account).toBe("BRI 123 a.n. Budi")
  })

  it.skipIf(!hasBendahara)("bendahara bisa menambah penitip", async () => {
    if (!bendahara) throw new Error("Akun bendahara belum masuk")
    const { error } = await insertAs(bendahara.client, "Bu Ani")
    expect(error).toBeNull()
  })

  it("nomor HP yang bukan angka ditolak database", async () => {
    const { error } = await insertAs(ketua.client, "HP salah", { phone: "abc" })
    expect(error?.code).toBe("23514")
  })

  it("petugas tidak bisa melihat daftar penitip", async () => {
    const { data, error } = await petugas.client.from("consignors").select("id").in("id", createdIds)
    expect(error).toBeNull()
    expect(data).toEqual([])
  })

  it("petugas ditolak database saat menambah penitip", async () => {
    const { error } = await insertAs(petugas.client, "Dari petugas")
    expect(error?.code).toBe("42501")
  })

  it("petugas tidak bisa mengubah penitip", async () => {
    const id = createdIds[0]
    await petugas.client.from("consignors").update({ name: "Diubah petugas" }).eq("id", id)
    const { data } = await ketua.client.from("consignors").select("name").eq("id", id).single()
    expect(data?.name).toBe(`${PREFIX} Bu Sri`)
  })

  it("penitip tidak bisa dihapus, juga oleh ketua", async () => {
    const { error } = await ketua.client.from("consignors").delete().eq("id", createdIds[0])
    expect(error?.code).toBe("42501")
  })

  it("riwayat tidak bisa ditulis atau diubah dari aplikasi", async () => {
    const { error } = await ketua.client.from("consignor_history").insert({
      consignor_id: createdIds[0],
      action: "update",
      new_data: {},
      changed_by: ketua.userId,
    })
    expect(error?.code).toBe("42501")
  })
})
