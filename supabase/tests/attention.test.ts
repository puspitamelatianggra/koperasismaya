import { afterAll, beforeAll, describe, expect, it } from "vitest"
import {
  createTestConsignor,
  createTestProduct,
  ensureOnShiftToday,
  signInAs,
  testPrefix,
  type TestSession,
} from "./helpers"

const PREFIX = testPrefix()
let petugas: TestSession
let ketua: TestSession
let productId: string

beforeAll(async () => {
  petugas = await signInAs("PETUGAS")
  ketua = await signInAs("KETUA")
  await ensureOnShiftToday(ketua, petugas.userId)
  const consignorId = await createTestConsignor(ketua.client, `${PREFIX} Bu Tini`)
  productId = await createTestProduct(ketua, {
    name: `${PREFIX} Penggaris`,
    kind: "stationery",
    owner_type: "consignor",
    consignor_id: consignorId,
    consign_price: 2000,
    sale_price: 3000,
    payment_schedule: "weekly",
  })
})

afterAll(async () => {
  await Promise.all([petugas, ketua].map((s) => s?.client.auth.signOut()))
})

async function attention() {
  const { data, error } = await ketua.client.rpc("needs_attention", { p_days: 14 })
  if (error) throw new Error(error.message)
  return data
}

describe("ringkasan ketua: perlu dicek", () => {
  it("perubahan harga muncul dengan harga lama, baru, dan pengubahnya", async () => {
    await ketua.client.from("products").update({ sale_price: 3500 }).eq("id", productId)
    const data = await attention()
    const change = data.price_changes.find((p: { product: string }) => p.product === `${PREFIX} Penggaris`)
    expect(change).toMatchObject({ old_sale: 3000, new_sale: 3500 })
    expect(change.by).toBeTruthy()
  })

  it("koreksi muncul dengan alasan dan nama pengoreksi", async () => {
    await petugas.client.rpc("record_consignment_receipt", { p_product_id: productId, p_quantity: 4 })
    const { data: sale } = await petugas.client.rpc("record_sale", { p_items: [{ product_id: productId, quantity: 1 }] })
    await petugas.client.rpc("void_sale", { p_sale_id: sale.sale_id, p_reason: `${PREFIX} salah barang` })

    const data = await attention()
    const correction = data.corrections.find((c: { reason: string }) => c.reason === `${PREFIX} salah barang`)
    // Harga sudah diubah ke 3.500 sebelum barang masuk, jadi batch dijual 3.500.
    expect(correction).toMatchObject({ kind: "sale", amount: 3500, after_closing: false })
  })

  it("selisih kas dan tutup kas terlewat ada di ringkasan", async () => {
    const data = await attention()
    expect(Array.isArray(data.cash_differences)).toBe(true)
    expect(Array.isArray(data.missed_closings)).toBe(true)
    expect(data.today).toHaveProperty("drawer")
  })

  it("hari jaga yang lewat tanpa tutup kas muncul sebagai terlewat", async () => {
    // Jadwal kemarin-kemarin (tanggal unik di masa lalu dekat) tanpa tutup kas.
    const d = new Date()
    d.setUTCDate(d.getUTCDate() - 10)
    const past = d.toISOString().slice(0, 10)
    const existing = await ketua.client.from("shifts").select("id").eq("shift_date", past).maybeSingle()
    if (!existing.data) {
      await ketua.client.from("shifts").insert({ shift_date: past, main_user_id: petugas.userId })
    }
    const closed = await ketua.client.from("cash_closings").select("id").eq("closing_date", past).maybeSingle()
    const data = await attention()
    const missed = data.missed_closings.some((m: { date: string }) => m.date === past)
    expect(missed).toBe(!closed.data)
  })

  it("petugas tidak bisa membuka ringkasan ketua", async () => {
    const { error } = await petugas.client.rpc("needs_attention", { p_days: 14 })
    expect(error?.code).toBe("42501")
  })
})
