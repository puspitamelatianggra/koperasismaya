import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { createTestConsignor, signInAs, testPrefix, type TestSession } from "./helpers"

const PREFIX = testPrefix()
let petugas: TestSession
let ketua: TestSession
let consignorId: string
const productIds: string[] = []

beforeAll(async () => {
  petugas = await signInAs("PETUGAS")
  ketua = await signInAs("KETUA")
  consignorId = await createTestConsignor(ketua.client, `${PREFIX} Penitip produk`)
})

afterAll(async () => {
  if (productIds.length) {
    await ketua.client.from("products").update({ is_active: false }).in("id", productIds)
  }
  await ketua.client.from("consignors").update({ is_active: false }).eq("id", consignorId)
  await Promise.all([petugas, ketua].map((s) => s?.client.auth.signOut()))
})

const COLUMNS = "id, sku, kind, created_by, sale_price, consign_price"

async function insertProduct(session: TestSession, fields: Record<string, unknown>) {
  const result = await session.client
    .from("products")
    .insert({ name: `${PREFIX} ${String(fields.name ?? "Produk")}`, ...fields })
    .select(COLUMNS)
    .single()
  if (result.data) productIds.push(String(result.data.id))
  return result
}

const risoles = () => ({
  name: "Risoles",
  kind: "food",
  owner_type: "consignor",
  consignor_id: consignorId,
  consign_price: 1500,
  sale_price: 2000,
  payment_schedule: "daily",
})

describe("produk dan SKU", () => {
  it("ketua menambah produk titipan dan SKU muncul otomatis per jenis", async () => {
    const { data, error } = await insertProduct(ketua, { ...risoles(), sku: "PALSU-1" })
    expect(error).toBeNull()
    expect(data?.sku).toMatch(/^MKN-\d{3,}$/)
    expect(data?.created_by).toBe(ketua.userId)
  })

  it("produk milik koperasi dan jasa bisa didaftarkan dengan awalan SKU sendiri", async () => {
    const atk = await insertProduct(ketua, {
      name: "Pulpen",
      kind: "stationery",
      owner_type: "cooperative",
      sale_price: 3000,
    })
    expect(atk.data?.sku).toMatch(/^ATK-\d{3,}$/)

    const print = await insertProduct(ketua, {
      name: "Print",
      kind: "service",
      owner_type: "cooperative",
      sale_price: 500,
    })
    expect(print.data?.sku).toMatch(/^JSA-\d{3,}$/)
  })

  it("SKU tidak dipakai ulang: dua produk sejenis dapat SKU berbeda", async () => {
    const a = await insertProduct(ketua, { ...risoles(), name: "Risoles A" })
    const b = await insertProduct(ketua, { ...risoles(), name: "Risoles B" })
    expect(a.data?.sku).not.toBe(b.data?.sku)
  })

  it("jasa tidak bisa menjadi titipan", async () => {
    const { error } = await insertProduct(ketua, { ...risoles(), kind: "service" })
    expect(error?.code).toBe("23514")
  })

  it("titipan tanpa harga setor ditolak", async () => {
    const { error } = await insertProduct(ketua, { ...risoles(), consign_price: null })
    expect(error?.code).toBe("23514")
  })

  it("harga setor di atas harga jual ditolak", async () => {
    const { error } = await insertProduct(ketua, { ...risoles(), consign_price: 2500 })
    expect(error?.code).toBe("23514")
  })

  it("SKU dan jenis tidak bisa diubah", async () => {
    const id = productIds[0]
    const sku = await ketua.client.from("products").update({ sku: "MKN-999" }).eq("id", id)
    expect(sku.error?.code).toBe("P0001")
    const kind = await ketua.client.from("products").update({ kind: "drink" }).eq("id", id)
    expect(kind.error?.code).toBe("P0001")
  })

  it("perubahan harga tercatat dengan nama pengubah, harga lama dan baru", async () => {
    const id = productIds[0]
    const update = await ketua.client
      .from("products")
      .update({ sale_price: 2500, consign_price: 1800 })
      .eq("id", id)
    expect(update.error).toBeNull()

    const { data } = await ketua.client
      .from("product_price_history")
      .select("old_sale_price, new_sale_price, old_consign_price, new_consign_price, changed_by")
      .eq("product_id", id)
      .order("changed_at")
    expect(data).toHaveLength(2)
    expect(data?.[1]).toMatchObject({
      old_sale_price: 2000,
      new_sale_price: 2500,
      old_consign_price: 1500,
      new_consign_price: 1800,
      changed_by: ketua.userId,
    })
  })

  it("petugas bisa melihat produk dan nama penitip, tetapi tidak nomor HP penitip", async () => {
    const products = await petugas.client.from("products").select("id").in("id", productIds)
    expect(products.data?.length).toBe(productIds.length)

    const names = await petugas.client.from("consignor_names").select("name").eq("id", consignorId)
    expect(names.data?.[0]?.name).toBe(`${PREFIX} Penitip produk`)

    const full = await petugas.client.from("consignors").select("phone").eq("id", consignorId)
    expect(full.data).toEqual([])
  })

  it("petugas ditolak saat menambah produk", async () => {
    const { error } = await insertProduct(petugas, risoles())
    expect(error?.code).toBe("42501")
  })

  it("petugas tidak bisa mengubah harga", async () => {
    const id = productIds[0]
    await petugas.client.from("products").update({ sale_price: 100 }).eq("id", id)
    const { data } = await ketua.client.from("products").select("sale_price").eq("id", id).single()
    expect(data?.sale_price).toBe(2500)
  })

  it("produk tidak bisa dihapus", async () => {
    const { error } = await ketua.client.from("products").delete().eq("id", productIds[0])
    expect(error?.code).toBe("42501")
  })
})
