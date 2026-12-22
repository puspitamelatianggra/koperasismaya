import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { signInAs, signInIfConfigured, type TestSession } from "./helpers"

let petugas: TestSession
let ketua: TestSession
let bendahara: TestSession | null

beforeAll(async () => {
  petugas = await signInAs("PETUGAS")
  ketua = await signInAs("KETUA")
  bendahara = await signInIfConfigured("BENDAHARA")
})

afterAll(async () => {
  await Promise.all([petugas, ketua, bendahara].map((s) => s?.client.auth.signOut()))
})

async function balanceOf(session: TestSession, code: string): Promise<number> {
  const { data, error } = await session.client.from("account_balances").select("balance").eq("code", code).single()
  if (error) throw new Error(error.message)
  return Number(data.balance)
}

describe("mesin jurnal", () => {
  it.skipIf(!process.env.TEST_BENDAHARA_EMAIL)(
    "bendahara mencatat modal awal: kas bendahara dan modal bertambah sama besar",
    async () => {
      if (!bendahara) throw new Error("bendahara belum masuk")
      const kasBefore = await balanceOf(ketua, "1102")
      const modalBefore = await balanceOf(ketua, "3101")

      const { data: entryId, error } = await bendahara.client.rpc("record_capital", {
        p_amount: 500_000,
        p_description: "UJI modal awal",
      })
      expect(error).toBeNull()

      expect(await balanceOf(ketua, "1102")).toBe(kasBefore + 500_000)
      expect(await balanceOf(ketua, "3101")).toBe(modalBefore + 500_000)

      const { data: lines } = await ketua.client
        .from("journal_lines")
        .select("account_code, debit, credit")
        .eq("entry_id", entryId)
        .order("debit", { ascending: false })
      expect(lines).toEqual([
        { account_code: "1102", debit: 500_000, credit: 0 },
        { account_code: "3101", debit: 0, credit: 500_000 },
      ])
    },
  )

  it("selain bendahara ditolak saat mencatat modal", async () => {
    const asKetua = await ketua.client.rpc("record_capital", { p_amount: 1000, p_description: "UJI" })
    expect(asKetua.error?.code).toBe("42501")
    const asPetugas = await petugas.client.rpc("record_capital", { p_amount: 1000, p_description: "UJI" })
    expect(asPetugas.error?.code).toBe("42501")
  })

  it("jurnal tidak bisa dibuat langsung dari aplikasi, termasuk lewat post_journal", async () => {
    const rpc = await ketua.client.rpc("post_journal", {
      p_entry_date: "2026-01-01",
      p_description: "UJI tidak seimbang",
      p_source_type: "test",
      p_source_id: null,
      p_lines: [{ account: "1101", debit: 1000 }, { account: "3101", credit: 900 }],
    })
    expect(rpc.error).not.toBeNull()

    const insert = await ketua.client
      .from("journal_entries")
      .insert({ description: "UJI", source_type: "test", created_by: ketua.userId })
    expect(insert.error?.code).toBe("42501")
  })

  it("jurnal tidak bisa diubah atau dihapus", async () => {
    const { data } = await ketua.client.from("journal_entries").select("id").limit(1)
    const id = data?.[0]?.id
    if (!id) return // belum ada jurnal sama sekali; aturan diuji di tests/sql/journal_rules.sql
    const update = await ketua.client.from("journal_entries").update({ description: "diubah" }).eq("id", id)
    expect(update.error?.code).toBe("42501")
    const del = await ketua.client.from("journal_lines").delete().eq("entry_id", id)
    expect(del.error?.code).toBe("42501")
  })

  it("petugas tidak bisa melihat buku besar", async () => {
    const { data } = await petugas.client.from("journal_entries").select("id").limit(5)
    expect(data).toEqual([])
    const balances = await petugas.client.from("account_balances").select("balance").eq("code", "1102").single()
    expect(balances.data?.balance).toBe(0)
  })
})
