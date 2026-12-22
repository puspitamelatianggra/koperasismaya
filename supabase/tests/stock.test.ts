import { afterAll, beforeAll, describe, expect, it } from "vitest"
import {
  clearShiftToday,
  createTestConsignor,
  createTestProduct,
  ensureOnShiftToday,
  schoolToday,
  signInAs,
  stockOf,
  testPrefix,
  type TestSession,
} from "./helpers"

const PREFIX = testPrefix()
let petugas: TestSession
let ketua: TestSession
let risolesId: string

beforeAll(async () => {
  petugas = await signInAs("PETUGAS")
  ketua = await signInAs("KETUA")
  await ensureOnShiftToday(ketua, petugas.userId)
  const consignorId = await createTestConsignor(ketua.client, `${PREFIX} Bu Sri`)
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
  await ensureOnShiftToday(ketua, petugas.userId)
  await Promise.all([petugas, ketua].map((s) => s?.client.auth.signOut()))
})

const receive = (s: TestSession, productId: string, qty: number) =>
  s.client.rpc("record_consignment_receipt", { p_product_id: productId, p_quantity: qty })

describe("barang masuk dan stok", () => {
  it("memasukkan 20 risoles menambah stok 20, dengan nama dan waktu pencatat", async () => {
    const { error } = await receive(petugas, risolesId, 20)
    expect(error).toBeNull()
    expect(await stockOf(petugas, risolesId)).toBe(20)

    const { data } = await petugas.client
      .from("stock_movements")
      .select("movement_type, quantity, created_by, movement_date, created_at")
      .eq("product_id", risolesId)
    expect(data).toHaveLength(1)
    expect(data?.[0]).toMatchObject({
      movement_type: "received",
      quantity: 20,
      created_by: petugas.userId,
      movement_date: schoolToday(),
    })
    expect(data?.[0]?.created_at).toBeTruthy()
  })

  it("harga disalin ke batch; dua batch dengan harga berbeda tersimpan pada satu SKU", async () => {
    await ketua.client.from("products").update({ sale_price: 2500, consign_price: 1800 }).eq("id", risolesId)
    const { error } = await receive(petugas, risolesId, 10)
    expect(error).toBeNull()

    const { data } = await petugas.client
      .from("stock_batches")
      .select("quantity_received, remaining, sale_price, consign_price")
      .eq("product_id", risolesId)
      .order("created_at")
    expect(data).toEqual([
      { quantity_received: 20, remaining: 20, sale_price: 2000, consign_price: 1500 },
      { quantity_received: 10, remaining: 10, sale_price: 2500, consign_price: 1800 },
    ])
    expect(await stockOf(petugas, risolesId)).toBe(30)
  })

  it("harga yang tampil adalah harga batch terlama yang masih ada stoknya", async () => {
    const { data } = await petugas.client
      .from("product_stock")
      .select("current_sale_price, current_consign_price")
      .eq("product_id", risolesId)
      .single()
    expect(data).toEqual({ current_sale_price: 2000, current_consign_price: 1500 })
  })

  it("stok tidak bisa diketik langsung", async () => {
    const insert = await petugas.client
      .from("stock_batches")
      .insert({ product_id: risolesId, quantity_received: 5, remaining: 5, sale_price: 1, created_by: petugas.userId })
    expect(insert.error?.code).toBe("42501")

    const update = await ketua.client.from("stock_batches").update({ remaining: 999 }).eq("product_id", risolesId)
    expect(update.error?.code).toBe("42501")

    const movement = await ketua.client.from("stock_movements").delete().eq("product_id", risolesId)
    expect(movement.error?.code).toBe("42501")
  })

  it("jumlah 0 atau minus ditolak", async () => {
    expect((await receive(petugas, risolesId, 0)).error?.code).toBe("P0001")
    expect((await receive(petugas, risolesId, -5)).error?.code).toBe("P0001")
  })

  it("jasa dan barang milik koperasi tidak dicatat lewat barang masuk titipan", async () => {
    const print = await createTestProduct(ketua, {
      name: `${PREFIX} Print`,
      kind: "service",
      owner_type: "cooperative",
      sale_price: 500,
    })
    expect((await receive(petugas, print, 10)).error?.message).toContain("Jasa")

    const pulpen = await createTestProduct(ketua, {
      name: `${PREFIX} Pulpen`,
      kind: "stationery",
      owner_type: "cooperative",
      sale_price: 3000,
    })
    expect((await receive(petugas, pulpen, 10)).error?.code).toBe("P0001")
  })

  it("guru yang tidak terjadwal ditolak database saat mencatat", async () => {
    const asKetua = await receive(ketua, risolesId, 5)
    expect(asKetua.error?.message).toContain("tidak terjadwal")

    await clearShiftToday(ketua)
    const asPetugas = await receive(petugas, risolesId, 5)
    expect(asPetugas.error?.message).toContain("tidak terjadwal")
    expect(await stockOf(petugas, risolesId)).toBe(30)
  })
})
