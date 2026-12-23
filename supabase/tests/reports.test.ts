import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { signInAs, signInIfConfigured, type TestSession } from "./helpers"

let petugas: TestSession
let ketua: TestSession
let pimpinan: TestSession | null

beforeAll(async () => {
  petugas = await signInAs("PETUGAS")
  ketua = await signInAs("KETUA")
  pimpinan = await signInIfConfigured("PIMPINAN")
})

afterAll(async () => {
  await Promise.all([petugas, ketua, pimpinan].map((s) => s?.client.auth.signOut()))
})

/** Hitung manual: semua baris jurnal kas laci dan kas bendahara. */
async function manualCash(session: TestSession): Promise<number> {
  let total = 0
  for (let from = 0; ; from += 1000) {
    const { data, error } = await session.client
      .from("journal_lines")
      .select("debit, credit")
      .in("account_code", ["1101", "1102"])
      .range(from, from + 999)
    if (error) throw new Error(error.message)
    total += data.reduce((s, l) => s + l.debit - l.credit, 0)
    if (data.length < 1000) return total
  }
}

describe("buku besar dan laporan", () => {
  it("saldo kas di laporan sama dengan hitung manual", async () => {
    const { data, error } = await ketua.client.rpc("ledger_report", { p_from: "2000-01-01", p_to: "2999-12-31" })
    expect(error).toBeNull()
    expect(Number(data.cash_closing)).toBe(await manualCash(ketua))
  })

  it("laporan seimbang: harta = utang + modal + laba", async () => {
    const { data } = await ketua.client.rpc("ledger_report", { p_from: "2000-01-01", p_to: "2999-12-31" })
    const sum = (type: string) =>
      (data.balances as { type: string; balance: number }[])
        .filter((b) => b.type === type)
        .reduce((s, b) => s + Number(b.balance), 0)
    expect(sum("asset")).toBe(sum("liability") + sum("equity") + Number(data.retained_profit))
  })

  it("laporan bisa dipilih per semester", async () => {
    const { data, error } = await ketua.client.rpc("ledger_report", { p_from: "2026-07-01", p_to: "2026-12-31" })
    expect(error).toBeNull()
    expect(data.from).toBe("2026-07-01")
    expect(data.to).toBe("2026-12-31")
  })

  it("petugas tidak bisa membuka laporan", async () => {
    const { error } = await petugas.client.rpc("ledger_report", { p_from: "2026-01-01", p_to: "2026-12-31" })
    expect(error?.code).toBe("42501")
  })

  it.skipIf(!process.env.TEST_PIMPINAN_EMAIL)("pimpinan bisa melihat laporan tetapi tidak mengubah data", async () => {
    if (!pimpinan) throw new Error("pimpinan belum masuk")
    const report = await pimpinan.client.rpc("ledger_report", { p_from: "2000-01-01", p_to: "2999-12-31" })
    expect(report.error).toBeNull()

    const product = await pimpinan.client
      .from("products")
      .insert({ name: "UJI pimpinan", kind: "service", owner_type: "cooperative", sale_price: 100 })
    expect(product.error?.code).toBe("42501")
    const consignor = await pimpinan.client.from("consignors").insert({ name: "UJI", affiliation: "external" })
    expect(consignor.error?.code).toBe("42501")
    const capital = await pimpinan.client.rpc("record_capital", { p_amount: 1000, p_description: "UJI" })
    expect(capital.error?.code).toBe("42501")
    const sale = await pimpinan.client.rpc("record_sale", { p_items: [] })
    expect(sale.error).not.toBeNull()
  })
})
