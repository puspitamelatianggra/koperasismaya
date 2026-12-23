import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { signInAs, type TestSession } from "./helpers"

let petugas: TestSession
let ketua: TestSession

beforeAll(async () => {
  petugas = await signInAs("PETUGAS")
  ketua = await signInAs("KETUA")
})

afterAll(async () => {
  await Promise.all([petugas, ketua].map((s) => s?.client.auth.signOut()))
})

describe("fee petugas", () => {
  it("nominal fee ada di pengaturan dan hanya ketua yang bisa mengubahnya", async () => {
    const { data } = await petugas.client.from("settings").select("value").eq("key", "shift_fee").single()
    expect(data?.value).toBeGreaterThanOrEqual(0)

    const byPetugas = await petugas.client.from("settings").update({ value: 999_999 }).eq("key", "shift_fee").select("key")
    expect(byPetugas.data ?? []).toEqual([])
    const after = await ketua.client.from("settings").select("value").eq("key", "shift_fee").single()
    expect(after.data?.value).not.toBe(999_999)
  })

  it("petugas hanya melihat fee-nya sendiri", async () => {
    const { data, error } = await petugas.client.rpc("fee_summary", { p_month: null })
    expect(error).toBeNull()
    expect((data as { user_id: string }[]).every((r) => r.user_id === petugas.userId)).toBe(true)
  })

  it("selain bendahara ditolak saat membayar fee", async () => {
    const byKetua = await ketua.client.rpc("pay_shift_fees", { p_user_id: petugas.userId })
    expect(byKetua.error?.code).toBe("42501")
    const byPetugas = await petugas.client.rpc("pay_shift_fees", { p_user_id: petugas.userId })
    expect(byPetugas.error?.code).toBe("42501")
  })

  it("fee tidak bisa ditulis langsung", async () => {
    const { error } = await petugas.client
      .from("shift_fees")
      .insert({ closing_id: crypto.randomUUID(), user_id: petugas.userId, fee_date: "2099-01-01", amount: 1 })
    expect(error?.code).toBe("42501")
  })
})
