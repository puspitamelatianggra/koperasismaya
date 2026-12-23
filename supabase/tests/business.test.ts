import { afterAll, beforeAll, describe, expect, it } from "vitest"
import {
  createTestProduct,
  ensureOnShiftToday,
  signInAs,
  signInIfConfigured,
  testPrefix,
  type TestSession,
} from "./helpers"

const HAS_BENDAHARA = !!process.env.TEST_BENDAHARA_EMAIL
const PREFIX = testPrefix()
let petugas: TestSession
let ketua: TestSession
let bendahara: TestSession | null
let snackId: string

beforeAll(async () => {
  petugas = await signInAs("PETUGAS")
  ketua = await signInAs("KETUA")
  bendahara = await signInIfConfigured("BENDAHARA")
  await ensureOnShiftToday(ketua, petugas.userId)
  snackId = await createTestProduct(ketua, {
    name: `${PREFIX} Keripik koperasi`,
    kind: "stationery",
    owner_type: "cooperative",
    sale_price: 5000,
  })
})

afterAll(async () => {
  await Promise.all([petugas, ketua, bendahara].map((s) => s?.client.auth.signOut()))
})

describe("usaha sendiri", () => {
  it("selain bendahara ditolak saat belanja stok dan mencatat biaya bahan", async () => {
    const purchase = await ketua.client.rpc("record_stock_purchase", {
      p_product_id: snackId,
      p_quantity: 1,
      p_unit_price: 1000,
    })
    expect(purchase.error?.code).toBe("42501")
    const expense = await petugas.client.rpc("record_service_expense", { p_description: "Kertas", p_amount: 1000 })
    expect(expense.error?.code).toBe("42501")
  })

  it.skipIf(!HAS_BENDAHARA)(
    "beli 20 @3.000, jual 10 @5.000: laba kotor 20.000, sisa persediaan 30.000",
    async () => {
      if (!bendahara) throw new Error("bendahara belum masuk")
      await bendahara.client.rpc("record_capital", { p_amount: 100_000, p_description: "UJI modal usaha" })

      const { data: purchase, error } = await bendahara.client.rpc("record_stock_purchase", {
        p_product_id: snackId,
        p_quantity: 20,
        p_unit_price: 3000,
        p_note: "Toko uji",
      })
      expect(error).toBeNull()
      expect(purchase.total).toBe(60_000)

      const { data: sale } = await petugas.client.rpc("record_sale", { p_items: [{ product_id: snackId, quantity: 10 }] })
      expect(sale.total).toBe(50_000)

      const { data: saleRow } = await ketua.client.from("sales").select("journal_entry_id").eq("id", sale.sale_id).single()
      const { data: lines } = await ketua.client
        .from("journal_lines")
        .select("account_code, debit, credit")
        .eq("entry_id", saleRow?.journal_entry_id)
      const net = (code: string) =>
        (lines ?? []).filter((l) => l.account_code === code).reduce((s, l) => s + l.debit - l.credit, 0)
      const salesIncome = -net("4102")
      const cogs = net("5101")
      expect(salesIncome).toBe(50_000)
      expect(cogs).toBe(30_000)
      expect(salesIncome - cogs).toBe(20_000)

      const { data: batches } = await ketua.client
        .from("stock_batches")
        .select("remaining, purchase_price")
        .eq("product_id", snackId)
      const inventory = (batches ?? []).reduce((s, b) => s + b.remaining * b.purchase_price, 0)
      expect(inventory).toBe(30_000)
    },
  )

  it.skipIf(!HAS_BENDAHARA)("biaya bahan jasa tercatat sebagai beban", async () => {
    if (!bendahara) throw new Error("bendahara belum masuk")
    const { data: id, error } = await bendahara.client.rpc("record_service_expense", {
      p_description: "UJI kertas HVS",
      p_amount: 45_000,
    })
    expect(error).toBeNull()
    const { data: expense } = await ketua.client.from("service_expenses").select("journal_entry_id").eq("id", id).single()
    const { data: lines } = await ketua.client
      .from("journal_lines")
      .select("account_code, debit, credit")
      .eq("entry_id", expense?.journal_entry_id)
    expect(lines).toEqual(
      expect.arrayContaining([
        { account_code: "5202", debit: 45_000, credit: 0 },
        { account_code: "1102", debit: 0, credit: 45_000 },
      ]),
    )
  })

  it("titipan tidak bisa dibeli lewat belanja stok", async () => {
    if (!bendahara) return
    const { data: consignor } = await ketua.client
      .from("consignors")
      .insert({ name: `${PREFIX} Penitip`, affiliation: "external" })
      .select("id")
      .single()
    const titipan = await createTestProduct(ketua, {
      name: `${PREFIX} Titipan`,
      kind: "stationery",
      owner_type: "consignor",
      consignor_id: consignor?.id,
      consign_price: 1000,
      sale_price: 1500,
      payment_schedule: "weekly",
    })
    const { error } = await bendahara.client.rpc("record_stock_purchase", {
      p_product_id: titipan,
      p_quantity: 1,
      p_unit_price: 1000,
    })
    expect(error?.message).toContain("milik koperasi")
  })
})
