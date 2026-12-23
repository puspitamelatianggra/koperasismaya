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
let pulpenId: string
let printId: string
let risolesId: string

beforeAll(async () => {
  petugas = await signInAs("PETUGAS")
  ketua = await signInAs("KETUA")
  await ensureOnShiftToday(ketua, petugas.userId)
  consignorId = await createTestConsignor(ketua.client, `${PREFIX} Pak Budi`)
  pulpenId = await createTestProduct(ketua, {
    name: `${PREFIX} Pulpen titipan`,
    kind: "stationery",
    owner_type: "consignor",
    consignor_id: consignorId,
    consign_price: 2000,
    sale_price: 2500,
    payment_schedule: "weekly",
  })
  printId = await createTestProduct(ketua, {
    name: `${PREFIX} Print`,
    kind: "service",
    owner_type: "cooperative",
    sale_price: 500,
  })
  risolesId = await createTestProduct(ketua, {
    name: `${PREFIX} Risoles`,
    kind: "food",
    owner_type: "consignor",
    consignor_id: consignorId,
    consign_price: 1500,
    sale_price: 2000,
    payment_schedule: "daily",
  })
})

afterAll(async () => {
  await Promise.all([petugas, ketua].map((s) => s?.client.auth.signOut()))
})

const sell = (items: { product_id: string; quantity: number }[]) =>
  petugas.client.rpc("record_sale", { p_items: items })

async function journalLinesOfSale(saleId: string) {
  const { data: sale } = await ketua.client.from("sales").select("journal_entry_id").eq("id", saleId).single()
  const { data } = await ketua.client
    .from("journal_lines")
    .select("account_code, debit, credit, consignor_id")
    .eq("entry_id", sale?.journal_entry_id)
  return data ?? []
}

function sumBy(lines: { account_code: string; debit: number; credit: number }[], code: string) {
  return lines.filter((l) => l.account_code === code).reduce((s, l) => s + l.debit - l.credit, 0)
}

describe("catat penjualan", () => {
  it("jasa print 10 @500: kas +5.000, pendapatan jasa +5.000, tanpa stok dan tanpa utang penitip", async () => {
    const { data, error } = await sell([{ product_id: printId, quantity: 10 }])
    expect(error).toBeNull()
    expect(data.total).toBe(5000)

    const lines = await journalLinesOfSale(data.sale_id)
    expect(sumBy(lines, "1101")).toBe(5000)
    expect(sumBy(lines, "4103")).toBe(-5000)
    expect(sumBy(lines, "2101")).toBe(0)

    const movements = await ketua.client.from("stock_movements").select("id").eq("product_id", printId)
    expect(movements.data).toEqual([])
  })

  it("batch lama terjual dulu; satu penjualan bisa terbagi ke dua batch dengan harga berbeda", async () => {
    await petugas.client.rpc("record_consignment_receipt", { p_product_id: pulpenId, p_quantity: 2 })
    await ketua.client.from("products").update({ sale_price: 3000, consign_price: 2400 }).eq("id", pulpenId)
    await petugas.client.rpc("record_consignment_receipt", { p_product_id: pulpenId, p_quantity: 5 })

    const { data, error } = await sell([{ product_id: pulpenId, quantity: 3 }])
    expect(error).toBeNull()
    // 2 x 2.500 (batch lama) + 1 x 3.000 (batch baru)
    expect(data.total).toBe(8000)

    const { data: saleLines } = await ketua.client
      .from("sale_lines")
      .select("quantity, unit_price, consign_price")
      .eq("sale_id", data.sale_id)
      .order("id")
    expect(saleLines).toEqual([
      { quantity: 2, unit_price: 2500, consign_price: 2000 },
      { quantity: 1, unit_price: 3000, consign_price: 2400 },
    ])

    const lines = await journalLinesOfSale(data.sale_id)
    expect(sumBy(lines, "1101")).toBe(8000)
    expect(sumBy(lines, "2101")).toBe(-(2 * 2000 + 2400))
    expect(sumBy(lines, "4101")).toBe(-(8000 - 6400))
    expect(lines.filter((l) => l.account_code === "2101").every((l) => l.consignor_id === consignorId)).toBe(true)
    expect(await stockOf(petugas, pulpenId)).toBe(4)
  })

  it("stok tidak bisa minus: menjual melebihi stok ditolak dan tidak ada yang tersimpan", async () => {
    const { error } = await sell([
      { product_id: printId, quantity: 1 },
      { product_id: pulpenId, quantity: 99 },
    ])
    expect(error?.message).toContain("tidak cukup")
    expect(await stockOf(petugas, pulpenId)).toBe(4)
  })

  it("makanan tidak dijual per pembelian", async () => {
    const { error } = await sell([{ product_id: risolesId, quantity: 1 }])
    expect(error?.message).toContain("hitung sisa")
  })

  it("penjualan tidak bisa diubah atau dihapus", async () => {
    const { data } = await petugas.client.from("sales").select("id").limit(1).single()
    const update = await ketua.client.from("sales").update({ total_amount: 1 }).eq("id", data?.id)
    expect(update.error?.code).toBe("42501")
  })
})
