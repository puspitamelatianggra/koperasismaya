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
let bukuId: string

beforeAll(async () => {
  petugas = await signInAs("PETUGAS")
  ketua = await signInAs("KETUA")
  await ensureOnShiftToday(ketua, petugas.userId)
  consignorId = await createTestConsignor(ketua.client, `${PREFIX} Pak Andi`)
  bukuId = await createTestProduct(ketua, {
    name: `${PREFIX} Buku tulis`,
    kind: "stationery",
    owner_type: "consignor",
    consignor_id: consignorId,
    consign_price: 3000,
    sale_price: 4000,
    payment_schedule: "weekly",
  })
  await petugas.client.rpc("record_consignment_receipt", { p_product_id: bukuId, p_quantity: 20 })
})

afterAll(async () => {
  await Promise.all([petugas, ketua].map((s) => s?.client.auth.signOut()))
})

const out = (type: string, qty: number, reason: string) =>
  petugas.client.rpc("record_stock_out", { p_product_id: bukuId, p_type: type, p_quantity: qty, p_reason: reason })

async function lastJournalLines(sourceType: string) {
  const { data: entry } = await ketua.client
    .from("journal_entries")
    .select("id")
    .eq("source_type", sourceType)
    .order("created_at", { ascending: false })
    .limit(1)
    .single()
  const { data } = await ketua.client
    .from("journal_lines")
    .select("account_code, debit, credit, consignor_id")
    .eq("entry_id", entry?.id)
  return data ?? []
}

describe("barang hilang, pengembalian, cek fisik", () => {
  it("titipan hilang: penitip tetap dibayar harga setor, nilainya jadi beban koperasi", async () => {
    const { error } = await out("lost", 2, "Tidak ada di rak")
    expect(error).toBeNull()
    expect(await stockOf(petugas, bukuId)).toBe(18)

    const lines = await lastJournalLines("stock_out")
    expect(lines).toEqual(
      expect.arrayContaining([
        { account_code: "5203", debit: 6000, credit: 0, consignor_id: null },
        { account_code: "2101", debit: 0, credit: 6000, consignor_id: consignorId },
      ]),
    )

    const { data: movement } = await ketua.client
      .from("stock_movements")
      .select("reason, created_by")
      .eq("product_id", bukuId)
      .eq("movement_type", "lost")
      .single()
    expect(movement).toEqual({ reason: "Tidak ada di rak", created_by: petugas.userId })
  })

  it("titipan rusak dan ditarik penitip: stok berkurang tanpa jurnal", async () => {
    const before = await ketua.client.from("journal_entries").select("id", { count: "exact", head: true })
    expect((await out("damaged", 1, "Sampul sobek")).error).toBeNull()
    expect((await out("returned", 2, "Diambil Pak Andi")).error).toBeNull()
    const after = await ketua.client.from("journal_entries").select("id", { count: "exact", head: true })
    expect(after.count).toBe(before.count)
    expect(await stockOf(petugas, bukuId)).toBe(15)
  })

  it("barang keluar wajib beralasan dan tidak boleh melebihi stok", async () => {
    expect((await out("lost", 1, " ")).error?.message).toContain("alasan")
    expect((await out("lost", 99, "x")).error?.message).toContain("tidak cukup")
    expect(await stockOf(petugas, bukuId)).toBe(15)
  })

  it("cek fisik kurang dicatat hilang, lebih dicatat penyesuaian; selisih wajib beralasan", async () => {
    const noReason = await petugas.client.rpc("record_stock_count", {
      p_items: [{ product_id: bukuId, counted: 14 }],
    })
    expect(noReason.error?.message).toContain("alasan")

    const less = await petugas.client.rpc("record_stock_count", {
      p_items: [{ product_id: bukuId, counted: 14, reason: "Tidak ketemu" }],
    })
    expect(less.error).toBeNull()
    expect(await stockOf(petugas, bukuId)).toBe(14)

    const more = await petugas.client.rpc("record_stock_count", {
      p_items: [{ product_id: bukuId, counted: 16, reason: "Terselip di laci" }],
    })
    expect(more.error).toBeNull()
    expect(await stockOf(petugas, bukuId)).toBe(16)

    const same = await petugas.client.rpc("record_stock_count", { p_items: [{ product_id: bukuId, counted: 16 }] })
    expect(same.data).toEqual({ changed: 0 })
  })

  it("guru tidak terjadwal ditolak", async () => {
    const { error } = await ketua.client.rpc("record_stock_out", {
      p_product_id: bukuId,
      p_type: "lost",
      p_quantity: 1,
      p_reason: "x",
    })
    expect(error?.message).toContain("tidak terjadwal")
  })
})
