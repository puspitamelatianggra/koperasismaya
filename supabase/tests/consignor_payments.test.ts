import { afterAll, beforeAll, describe, expect, it } from "vitest"
import {
  createTestConsignor,
  createTestProduct,
  ensureOnShiftToday,
  signInAs,
  signInIfConfigured,
  testPrefix,
  type TestSession,
} from "./helpers"

const PREFIX = testPrefix()
let petugas: TestSession
let ketua: TestSession
let bendahara: TestSession | null
let consignorId: string
let risolesId: string
let tisuId: string

beforeAll(async () => {
  petugas = await signInAs("PETUGAS")
  ketua = await signInAs("KETUA")
  bendahara = await signInIfConfigured("BENDAHARA")
  await ensureOnShiftToday(ketua, petugas.userId)
  consignorId = await createTestConsignor(ketua.client, `${PREFIX} Bu Sri`)
  risolesId = await createTestProduct(ketua, {
    name: `${PREFIX} Risoles`,
    kind: "food",
    owner_type: "consignor",
    consignor_id: consignorId,
    consign_price: 1500,
    sale_price: 2000,
    payment_schedule: "daily",
  })
  tisuId = await createTestProduct(ketua, {
    name: `${PREFIX} Tisu`,
    kind: "stationery",
    owner_type: "consignor",
    consignor_id: consignorId,
    consign_price: 4000,
    sale_price: 5000,
    payment_schedule: "weekly",
  })
})

afterAll(async () => {
  await Promise.all([petugas, ketua, bendahara].map((s) => s?.client.auth.signOut()))
})

async function outstanding(session: TestSession, schedule: "daily" | "weekly") {
  const { data, error } = await session.client.rpc("list_consignor_payables")
  if (error) throw new Error(error.message)
  const row = (data as { consignor_id: string; payment_schedule: string; outstanding: number }[]).find(
    (r) => r.consignor_id === consignorId && r.payment_schedule === schedule,
  )
  return row?.outstanding ?? 0
}

describe("bayar penitip", () => {
  it("utang harian penitip dihitung dari barang terjual: 17 risoles x 1.500 = 25.500", async () => {
    await petugas.client.rpc("record_consignment_receipt", { p_product_id: risolesId, p_quantity: 20 })
    await petugas.client.rpc("record_leftover_count", { p_items: [{ product_id: risolesId, leftover: 3 }] })
    expect(await outstanding(petugas, "daily")).toBe(25_500)
  })

  it("petugas membayar: utang menjadi 0, jurnal utang penitip ke kas laci", async () => {
    const { data, error } = await petugas.client.rpc("pay_consignor", {
      p_consignor_id: consignorId,
      p_schedule: "daily",
    })
    expect(error).toBeNull()
    expect(data.amount).toBe(25_500)
    expect(await outstanding(petugas, "daily")).toBe(0)

    const { data: payment } = await ketua.client
      .from("consignor_payments")
      .select("journal_entry_id, created_by, paid_from")
      .eq("id", data.payment_id)
      .single()
    expect(payment).toMatchObject({ created_by: petugas.userId, paid_from: "drawer" })
    const { data: lines } = await ketua.client
      .from("journal_lines")
      .select("account_code, debit, credit, consignor_id")
      .eq("entry_id", payment?.journal_entry_id)
    expect(lines).toEqual(
      expect.arrayContaining([
        { account_code: "2101", debit: 25_500, credit: 0, consignor_id: consignorId },
        { account_code: "1101", debit: 0, credit: 25_500, consignor_id: null },
      ]),
    )
  })

  it("tidak bisa dibayar dua kali", async () => {
    const { error } = await petugas.client.rpc("pay_consignor", { p_consignor_id: consignorId, p_schedule: "daily" })
    expect(error?.message).toContain("Tidak ada utang")
  })

  it("petugas tidak melihat dan tidak bisa membayar utang mingguan", async () => {
    await petugas.client.rpc("record_consignment_receipt", { p_product_id: tisuId, p_quantity: 5 })
    await petugas.client.rpc("record_sale", { p_items: [{ product_id: tisuId, quantity: 2 }] })

    expect(await outstanding(petugas, "weekly")).toBe(0)
    expect(await outstanding(ketua, "weekly")).toBe(8_000)

    const { error } = await petugas.client.rpc("pay_consignor", { p_consignor_id: consignorId, p_schedule: "weekly" })
    expect(error?.code).toBe("42501")
  })

  it("ketua bukan bendahara, jadi tidak bisa membayar mingguan", async () => {
    const { error } = await ketua.client.rpc("pay_consignor", { p_consignor_id: consignorId, p_schedule: "weekly" })
    expect(error?.code).toBe("42501")
  })

  it.skipIf(!process.env.TEST_BENDAHARA_EMAIL)("bendahara membayar mingguan dari kas bendahara", async () => {
    if (!bendahara) throw new Error("bendahara belum masuk")
    await bendahara.client.rpc("record_capital", { p_amount: 100_000, p_description: "UJI modal bayar" })
    const { data, error } = await bendahara.client.rpc("pay_consignor", {
      p_consignor_id: consignorId,
      p_schedule: "weekly",
    })
    expect(error).toBeNull()
    expect(data.amount).toBe(8_000)
    expect(await outstanding(ketua, "weekly")).toBe(0)
  })
})
