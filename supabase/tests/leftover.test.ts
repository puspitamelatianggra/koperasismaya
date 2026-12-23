import { afterAll, beforeAll, describe, expect, it } from "vitest"
import {
  createTestConsignor,
  createTestProduct,
  ensureOnShiftToday,
  signInAs,
  stockOf,
  testPrefix,
  type TestSession,
} from "./helpers"

const PREFIX = testPrefix()
let petugas: TestSession
let ketua: TestSession
let consignorId: string
let risolesId: string
let donatId: string

beforeAll(async () => {
  petugas = await signInAs("PETUGAS")
  ketua = await signInAs("KETUA")
  await ensureOnShiftToday(ketua, petugas.userId)
  consignorId = await createTestConsignor(ketua.client, `${PREFIX} Bu Sri`)
  const food = (name: string) => ({
    name: `${PREFIX} ${name}`,
    kind: "food" as const,
    owner_type: "consignor" as const,
    consignor_id: consignorId,
    consign_price: 1500,
    sale_price: 2000,
    payment_schedule: "daily" as const,
  })
  risolesId = await createTestProduct(ketua, food("Risoles"))
  donatId = await createTestProduct(ketua, food("Donat"))
})

afterAll(async () => {
  await Promise.all([petugas, ketua].map((s) => s?.client.auth.signOut()))
})

const count = (items: { product_id: string; leftover: number; damaged?: number }[]) =>
  petugas.client.rpc("record_leftover_count", { p_items: items })

describe("hitung sisa makanan", () => {
  it("risoles masuk 20, sisa 3: kas +34.000, utang penitip +25.500, pendapatan +8.500", async () => {
    await petugas.client.rpc("record_consignment_receipt", { p_product_id: risolesId, p_quantity: 20 })

    const { data, error } = await count([{ product_id: risolesId, leftover: 3 }])
    expect(error).toBeNull()
    expect(data.total).toBe(34_000)

    const { data: sale } = await ketua.client.from("sales").select("journal_entry_id, sale_method").eq("id", data.sale_id).single()
    expect(sale?.sale_method).toBe("leftover_count")
    const { data: lines } = await ketua.client
      .from("journal_lines")
      .select("account_code, debit, credit, consignor_id")
      .eq("entry_id", sale?.journal_entry_id)
    const net = (code: string) =>
      (lines ?? []).filter((l) => l.account_code === code).reduce((s, l) => s + l.debit - l.credit, 0)
    expect(net("1101")).toBe(34_000)
    expect(net("2101")).toBe(-25_500)
    expect(net("4101")).toBe(-8_500)

    // Sisa dibawa pulang penitip: stok kembali 0.
    expect(await stockOf(petugas, risolesId)).toBe(0)
  })

  it("rusak dikembalikan ke penitip dan tidak dibayar", async () => {
    await petugas.client.rpc("record_consignment_receipt", { p_product_id: donatId, p_quantity: 10 })
    const { data, error } = await count([{ product_id: donatId, leftover: 2, damaged: 1 }])
    expect(error).toBeNull()
    expect(data.total).toBe(7 * 2000)

    const { data: movements } = await ketua.client
      .from("stock_movements")
      .select("movement_type, quantity")
      .eq("product_id", donatId)
      .neq("movement_type", "received")
    const byType = Object.fromEntries((movements ?? []).map((m) => [m.movement_type, m.quantity]))
    expect(byType).toEqual({ sold: -7, damaged: -1, returned: -2 })
    expect(await stockOf(petugas, donatId)).toBe(0)
  })

  it("sisa lebih banyak dari stok ditolak dan tidak ada yang tersimpan", async () => {
    await petugas.client.rpc("record_consignment_receipt", { p_product_id: risolesId, p_quantity: 5 })
    const { error } = await count([{ product_id: risolesId, leftover: 4, damaged: 2 }])
    expect(error?.message).toContain("lebih banyak dari stok")
    expect(await stockOf(petugas, risolesId)).toBe(5)
  })

  it("semua habis terjual: sisa 0", async () => {
    const { data, error } = await count([{ product_id: risolesId, leftover: 0 }])
    expect(error).toBeNull()
    expect(data.total).toBe(5 * 2000)
  })

  it("guru tidak terjadwal ditolak", async () => {
    const { error } = await ketua.client.rpc("record_leftover_count", { p_items: [{ product_id: risolesId, leftover: 0 }] })
    expect(error?.message).toContain("tidak terjadwal")
  })
})
