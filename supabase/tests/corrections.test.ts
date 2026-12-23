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
let pensilId: string

beforeAll(async () => {
  petugas = await signInAs("PETUGAS")
  ketua = await signInAs("KETUA")
  await ensureOnShiftToday(ketua, petugas.userId)
  const consignorId = await createTestConsignor(ketua.client, `${PREFIX} Bu Rina`)
  pensilId = await createTestProduct(ketua, {
    name: `${PREFIX} Pensil`,
    kind: "stationery",
    owner_type: "consignor",
    consignor_id: consignorId,
    consign_price: 1500,
    sale_price: 2000,
    payment_schedule: "weekly",
  })
})

afterAll(async () => {
  await Promise.all([petugas, ketua].map((s) => s?.client.auth.signOut()))
})

async function netOfEntries(entryIds: string[], code: string) {
  const { data } = await ketua.client
    .from("journal_lines")
    .select("debit, credit")
    .in("entry_id", entryIds)
    .eq("account_code", code)
  return (data ?? []).reduce((s, l) => s + l.debit - l.credit, 0)
}

describe("koreksi sebelum tutup kas", () => {
  it("petugas membatalkan penjualannya sendiri: jurnal dibalik, stok kembali, jejak tersimpan", async () => {
    await petugas.client.rpc("record_consignment_receipt", { p_product_id: pensilId, p_quantity: 10 })
    const { data: sale } = await petugas.client.rpc("record_sale", { p_items: [{ product_id: pensilId, quantity: 3 }] })
    expect(await stockOf(petugas, pensilId)).toBe(7)

    const { error } = await petugas.client.rpc("void_sale", { p_sale_id: sale.sale_id, p_reason: "Salah jumlah" })
    expect(error).toBeNull()
    expect(await stockOf(petugas, pensilId)).toBe(10)

    const { data: voidRow } = await ketua.client
      .from("sale_voids")
      .select("reason, created_by, after_closing, reversal_entry_id")
      .eq("sale_id", sale.sale_id)
      .single()
    expect(voidRow).toMatchObject({ reason: "Salah jumlah", created_by: petugas.userId, after_closing: false })

    const { data: original } = await ketua.client.from("sales").select("journal_entry_id").eq("id", sale.sale_id).single()
    const entries = [String(original?.journal_entry_id), String(voidRow?.reversal_entry_id)]
    expect(await netOfEntries(entries, "1101")).toBe(0)
    expect(await netOfEntries(entries, "2101")).toBe(0)

    // Penjualan asli tetap ada.
    const { data: still } = await ketua.client.from("sales").select("total_amount").eq("id", sale.sale_id).single()
    expect(still?.total_amount).toBe(6000)
  })

  it("penjualan tidak bisa dibatalkan dua kali", async () => {
    const { data: sale } = await petugas.client.rpc("record_sale", { p_items: [{ product_id: pensilId, quantity: 1 }] })
    await petugas.client.rpc("void_sale", { p_sale_id: sale.sale_id, p_reason: "Uji" })
    const again = await petugas.client.rpc("void_sale", { p_sale_id: sale.sale_id, p_reason: "Uji lagi" })
    expect(again.error?.message).toContain("sudah dibatalkan")
  })

  it("koreksi wajib beralasan", async () => {
    const { data: sale } = await petugas.client.rpc("record_sale", { p_items: [{ product_id: pensilId, quantity: 1 }] })
    const { error } = await petugas.client.rpc("void_sale", { p_sale_id: sale.sale_id, p_reason: "  " })
    expect(error?.message).toContain("alasan")
  })

  it("sebelum tutup kas, guru lain tidak bisa mengoreksi catatan petugas", async () => {
    const { data: sale } = await petugas.client.rpc("record_sale", { p_items: [{ product_id: pensilId, quantity: 1 }] })
    const { error } = await ketua.client.rpc("void_sale", { p_sale_id: sale.sale_id, p_reason: "Coba" })
    expect(error?.code).toBe("42501")
  })

  it("barang masuk yang belum tersentuh bisa dibatalkan; yang sudah terjual tidak", async () => {
    const { data: batchId } = await petugas.client.rpc("record_consignment_receipt", { p_product_id: pensilId, p_quantity: 5 })
    const before = await stockOf(petugas, pensilId)
    const ok = await petugas.client.rpc("void_receipt", { p_batch_id: batchId, p_reason: "Salah produk" })
    expect(ok.error).toBeNull()
    expect(await stockOf(petugas, pensilId)).toBe(before - 5)

    const { data: firstBatch } = await petugas.client
      .from("stock_batches")
      .select("id")
      .eq("product_id", pensilId)
      .order("created_at")
      .limit(1)
      .single()
    const touched = await petugas.client.rpc("void_receipt", { p_batch_id: firstBatch?.id, p_reason: "x" })
    expect(touched.error?.message).toContain("sudah terjual")
  })
})
