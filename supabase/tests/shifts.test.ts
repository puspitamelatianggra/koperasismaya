import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { signInAs, type TestSession } from "./helpers"

let petugas: TestSession
let ketua: TestSession

// Tanggal jauh di masa depan supaya tidak bentrok dengan jadwal lain.
const date = (() => {
  const d = new Date(Date.UTC(2100, 0, 1))
  d.setUTCDate(d.getUTCDate() + Math.floor(Math.random() * 300_000))
  return d.toISOString().slice(0, 10)
})()

beforeAll(async () => {
  petugas = await signInAs("PETUGAS")
  ketua = await signInAs("KETUA")
})

afterAll(async () => {
  await ketua.client.from("shifts").delete().eq("shift_date", date)
  await Promise.all([petugas, ketua].map((s) => s?.client.auth.signOut()))
})

describe("jadwal jaga", () => {
  it("ketua mengisi petugas utama; pencatat diisi database", async () => {
    const { data, error } = await ketua.client
      .from("shifts")
      .insert({ shift_date: date, main_user_id: petugas.userId, created_by: petugas.userId })
      .select("created_by")
      .single()
    expect(error).toBeNull()
    expect(data?.created_by).toBe(ketua.userId)
  })

  it("is_on_shift benar untuk petugas terjadwal dan salah untuk guru lain", async () => {
    const mine = await petugas.client.rpc("is_on_shift", { on_date: date })
    expect(mine.data).toBe(true)
    const other = await ketua.client.rpc("is_on_shift", { on_date: date })
    expect(other.data).toBe(false)
  })

  it("guru tanpa peran petugas tidak bisa dijadwalkan", async () => {
    const { error } = await ketua.client
      .from("shifts")
      .update({ main_user_id: ketua.userId })
      .eq("shift_date", date)
    expect(error?.code).toBe("P0001")
  })

  it("utama dan pengganti tidak boleh orang yang sama", async () => {
    const { error } = await ketua.client
      .from("shifts")
      .update({ backup_user_id: petugas.userId })
      .eq("shift_date", date)
    expect(error?.code).toBe("23514")
  })

  it("petugas bisa melihat jadwal tetapi ditolak saat mengubahnya", async () => {
    const view = await petugas.client.from("shifts").select("id").eq("shift_date", date)
    expect(view.data).toHaveLength(1)

    const insert = await petugas.client.from("shifts").insert({ shift_date: "2099-01-01", main_user_id: petugas.userId })
    expect(insert.error?.code).toBe("42501")

    await petugas.client.from("shifts").delete().eq("shift_date", date)
    const still = await ketua.client.from("shifts").select("id").eq("shift_date", date)
    expect(still.data).toHaveLength(1)
  })

  it("setiap perubahan dan penghapusan jadwal tercatat", async () => {
    await ketua.client.from("shifts").delete().eq("shift_date", date)
    const { data } = await ketua.client
      .from("shift_history")
      .select("action, changed_by, new_main_user_id")
      .eq("shift_date", date)
      .order("changed_at")
    expect(data?.map((h) => h.action)).toEqual(["insert", "delete"])
    expect(data?.every((h) => h.changed_by === ketua.userId)).toBe(true)
  })

  it("riwayat jadwal tidak bisa ditulis dari aplikasi", async () => {
    const { error } = await ketua.client
      .from("shift_history")
      .insert({ shift_date: date, action: "insert", changed_by: ketua.userId })
    expect(error?.code).toBe("42501")
  })
})
