import { afterAll, beforeAll, describe, expect, it } from "vitest"
import {
  createTestProduct,
  ensureOnShiftToday,
  signInAs,
  signInIfConfigured,
  testPrefix,
  type TestSession,
} from "./helpers"

// Tutup kas hanya sekali sehari. Setelah uji ini berjalan, semua
// pencatatan hari ini ditolak sampai besok. Jalankan dengan:
//   TEST_CLOSE_TODAY=1 npm test
const RUN = process.env.TEST_CLOSE_TODAY === "1"
const PREFIX = testPrefix()

let petugas: TestSession
let ketua: TestSession
let bendahara: TestSession | null
let printId: string

beforeAll(async () => {
  if (!RUN) return
  petugas = await signInAs("PETUGAS")
  ketua = await signInAs("KETUA")
  bendahara = await signInIfConfigured("BENDAHARA")
  await ensureOnShiftToday(ketua, petugas.userId)
  printId = await createTestProduct(ketua, {
    name: `${PREFIX} Fotokopi`,
    kind: "service",
    owner_type: "cooperative",
    sale_price: 500,
  })
})

afterAll(async () => {
  if (!RUN) return
  await Promise.all([petugas, ketua, bendahara].map((s) => s?.client.auth.signOut()))
})

describe.skipIf(!RUN)("tutup kas", () => {
  let saleId: string
  let expected: number

  it("tutup kas: uang seharusnya = saldo kas laci; selisih punya keterangan", async () => {
    if (bendahara) await bendahara.client.rpc("fill_drawer", { p_amount: 20_000 })
    const { data: sale } = await petugas.client.rpc("record_sale", { p_items: [{ product_id: printId, quantity: 10 }] })
    saleId = sale.sale_id

    const { data: preview } = await ketua.client.rpc("cash_closing_preview", { p_date: null })
    expected = Number(preview.expected)
    expect(preview.closed).toBe(false)

    const noNote = await ketua.client.rpc("close_cash", { p_counted: expected - 1000, p_note: "", p_date: null })
    expect(noNote.error?.message).toContain("keterangan")

    const { data, error } = await ketua.client.rpc("close_cash", {
      p_counted: expected - 1000,
      p_note: "Kembalian salah",
      p_date: null,
    })
    expect(error).toBeNull()
    expect(data.difference).toBe(-1000)

    const { data: status } = await ketua.client
      .from("cash_closing_status")
      .select("difference, is_settled, note")
      .eq("id", data.closing_id)
      .single()
    expect(status).toEqual({ difference: -1000, is_settled: false, note: "Kembalian salah" })
  })

  it("petugas tidak bisa menutup tanggal lalu; hanya ketua", async () => {
    const { error } = await petugas.client.rpc("close_cash", { p_counted: 0, p_note: "x", p_date: "2000-01-03" })
    expect(error?.code).toBe("42501")
  })

  it("setelah ditutup: tidak bisa ditutup lagi, tidak bisa mencatat, petugas tidak bisa mengoreksi", async () => {
    const again = await ketua.client.rpc("close_cash", { p_counted: 0, p_note: "x", p_date: null })
    expect(again.error?.message).toContain("sudah ditutup")

    const sale = await petugas.client.rpc("record_sale", { p_items: [{ product_id: printId, quantity: 1 }] })
    expect(sale.error?.message).toContain("sudah ditutup")

    const correction = await petugas.client.rpc("void_sale", { p_sale_id: saleId, p_reason: "Salah" })
    expect(correction.error?.code).toBe("42501")
  })

  it("serah terima: jumlah = uang di laci - uang kembalian; hanya sekali sehari", async () => {
    const { data: preview } = await ketua.client.rpc("handover_preview", { p_date: null })
    const expectedAmount = Math.max(Number(preview.drawer) - Number(preview.opening_cash), 0)
    const { data, error } = await ketua.client.rpc("record_handover", { p_date: null })
    if (expectedAmount <= 0) {
      expect(error?.message).toContain("Tidak ada uang")
      return
    }
    expect(error).toBeNull()
    expect(data.amount).toBe(expectedAmount)

    const again = await ketua.client.rpc("record_handover", { p_date: null })
    expect(again.error?.message).toContain("sudah dicatat")

    const confirmByPetugas = await petugas.client.rpc("confirm_handover", { p_handover_id: data.handover_id })
    expect(confirmByPetugas.error?.code).toBe("42501")

    if (bendahara) {
      const kasBefore = await ketua.client.from("account_balances").select("balance").eq("code", "1102").single()
      const ok = await bendahara.client.rpc("confirm_handover", { p_handover_id: data.handover_id })
      expect(ok.error).toBeNull()
      const kasAfter = await ketua.client.from("account_balances").select("balance").eq("code", "1102").single()
      expect(Number(kasAfter.data?.balance)).toBe(Number(kasBefore.data?.balance) + expectedAmount)
      const twice = await bendahara.client.rpc("confirm_handover", { p_handover_id: data.handover_id })
      expect(twice.error?.message).toContain("sudah dikonfirmasi")
    }
  })

  it.skipIf(!process.env.TEST_BENDAHARA_EMAIL)(
    "bendahara mengoreksi setelah tutup kas; selisih dihitung ulang",
    async () => {
      if (!bendahara) throw new Error("bendahara belum masuk")
      const { error } = await bendahara.client.rpc("void_sale", {
        p_sale_id: saleId,
        p_reason: "Fotokopi tidak jadi",
      })
      expect(error).toBeNull()

      const { data: status } = await ketua.client
        .from("cash_closing_status")
        .select("expected_amount, difference")
        .eq("closing_date", new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date()))
        .single()
      expect(status?.expected_amount).toBe(expected - 5000)
      expect(status?.difference).toBe(-1000 + 5000)
    },
  )
})
