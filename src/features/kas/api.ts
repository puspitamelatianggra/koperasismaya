import { supabase } from "@/lib/supabase"

export type ClosingPreview = {
  date: string
  openingCash: number
  /** Uang di laci pagi (saldo laci sebelum tanggal ini). */
  openingBalance: number
  salesToday: number
  paidToConsignors: number
  /** Uang kembalian dari bendahara, selisih, dan lain-lain pada tanggal ini. */
  other: number
  expected: number
  closed: boolean
}

export async function getClosingPreview(date: string): Promise<ClosingPreview> {
  const { data, error } = await supabase.rpc("cash_closing_preview", { p_date: date })
  if (error) throw error
  const d = data as {
    date: string
    opening_cash: number
    opening_balance: number
    sales_today: number
    paid_to_consignors: number
    other: number
    expected: number
    closed: boolean
  }
  return {
    date: d.date,
    openingCash: d.opening_cash,
    openingBalance: Number(d.opening_balance),
    salesToday: Number(d.sales_today),
    paidToConsignors: Number(d.paid_to_consignors),
    other: Number(d.other),
    expected: Number(d.expected),
    closed: d.closed,
  }
}

export type CloseResult = { difference: number; handover: number; staysInDrawer: number }

export async function closeCash(date: string, counted: number, note: string, handover: boolean): Promise<CloseResult> {
  const { data, error } = await supabase.rpc("close_cash", {
    p_counted: counted,
    p_note: note,
    p_date: date,
    p_handover: handover,
  })
  if (error) throw error
  const d = data as { difference: number; handover: number; stays_in_drawer: number }
  return { difference: d.difference, handover: d.handover, staysInDrawer: d.stays_in_drawer }
}

export type CashOverview = {
  today: string
  drawer: number
  openingCash: number
  todayClosed: boolean
  salesToday: number
  salesMonth: number
  pendingHandover: number
  pendingHandoverCount: number
  treasurer: number | null
  consignorPayable: number | null
  unsettledDifferences: number | null
  unsettledDifferenceTotal: number | null
}

export async function getCashOverview(): Promise<CashOverview> {
  const { data, error } = await supabase.rpc("cash_overview")
  if (error) throw error
  const d = data as Record<string, number | string | boolean | null>
  const num = (v: unknown) => (v === null || v === undefined ? null : Number(v))
  return {
    today: String(d.today),
    drawer: Number(d.drawer),
    openingCash: Number(d.opening_cash),
    todayClosed: Boolean(d.today_closed),
    salesToday: Number(d.sales_today),
    salesMonth: Number(d.sales_month),
    pendingHandover: Number(d.pending_handover),
    pendingHandoverCount: Number(d.pending_handover_count),
    treasurer: num(d.treasurer),
    consignorPayable: num(d.consignor_payable),
    unsettledDifferences: num(d.unsettled_differences),
    unsettledDifferenceTotal: num(d.unsettled_difference_total),
  }
}

export async function fillDrawer(amount: number): Promise<void> {
  const { error } = await supabase.rpc("fill_drawer", { p_amount: amount })
  if (error) throw error
}

export type ClosingStatus = {
  id: string
  closingDate: string
  countedAmount: number
  expectedAmount: number
  difference: number
  note: string | null
  resolution: string | null
  isSettled: boolean
  createdAt: string
}

export async function listClosings(limit = 30): Promise<ClosingStatus[]> {
  const { data, error } = await supabase
    .from("cash_closing_status")
    .select("id, closing_date, counted_amount, expected_amount, difference, note, resolution, is_settled, created_at")
    .order("closing_date", { ascending: false })
    .limit(limit)
    .returns<
      {
        id: string
        closing_date: string
        counted_amount: number
        expected_amount: number
        difference: number
        note: string | null
        resolution: string | null
        is_settled: boolean
        created_at: string
      }[]
    >()
  if (error) throw error
  return data.map((r) => ({
    id: r.id,
    closingDate: r.closing_date,
    countedAmount: r.counted_amount,
    expectedAmount: r.expected_amount,
    difference: r.difference,
    note: r.note,
    resolution: r.resolution,
    isSettled: r.is_settled,
    createdAt: r.created_at,
  }))
}

export async function resolveDifference(closingId: string, explanation: string): Promise<void> {
  const { error } = await supabase.rpc("resolve_cash_difference", {
    p_closing_id: closingId,
    p_explanation: explanation,
  })
  if (error) throw error
}

export async function voidSale(saleId: string, reason: string): Promise<void> {
  const { error } = await supabase.rpc("void_sale", { p_sale_id: saleId, p_reason: reason })
  if (error) throw error
}

export async function voidReceipt(batchId: string, reason: string): Promise<void> {
  const { error } = await supabase.rpc("void_receipt", { p_batch_id: batchId, p_reason: reason })
  if (error) throw error
}

export type DayRecord = {
  kind: "sale" | "receipt"
  id: string
  createdAt: string
  createdBy: string
  createdByName: string
  title: string
  amount: number | null
  voidReason: string | null
}

/** Penjualan dan barang masuk pada tanggal itu, untuk dikoreksi. */
export async function listDayRecords(onDate: string): Promise<DayRecord[]> {
  const [sales, batches, staff] = await Promise.all([
    supabase
      .from("sales")
      .select(
        "id, sale_method, total_amount, created_at, created_by, void:sale_voids(reason), lines:sale_lines(quantity, product:products(name))",
      )
      .eq("sale_date", onDate)
      .returns<
        {
          id: string
          sale_method: string
          total_amount: number
          created_at: string
          created_by: string
          void: { reason: string }[] | { reason: string } | null
          lines: { quantity: number; product: { name: string } | null }[]
        }[]
      >(),
    supabase
      .from("stock_batches")
      .select("id, quantity_received, created_at, created_by, purchase_price, void:receipt_voids(reason), product:products(name)")
      .eq("received_on", onDate)
      .is("purchase_price", null)
      .returns<
        {
          id: string
          quantity_received: number
          created_at: string
          created_by: string
          void: { reason: string }[] | { reason: string } | null
          product: { name: string } | null
        }[]
      >(),
    supabase.from("staff_directory").select("id, full_name").returns<{ id: string; full_name: string }[]>(),
  ])
  if (sales.error) throw sales.error
  if (batches.error) throw batches.error
  const names = new Map((staff.data ?? []).map((s) => [s.id, s.full_name]))
  const voidOf = (v: { reason: string }[] | { reason: string } | null) =>
    Array.isArray(v) ? (v[0]?.reason ?? null) : (v?.reason ?? null)

  const records: DayRecord[] = [
    ...sales.data.map((s) => ({
      kind: "sale" as const,
      id: s.id,
      createdAt: s.created_at,
      createdBy: s.created_by,
      createdByName: names.get(s.created_by) ?? "Guru",
      title:
        (s.sale_method === "leftover_count" ? "Hitung sisa: " : "Penjualan: ") +
        s.lines.map((l) => `${l.quantity} ${l.product?.name ?? ""}`).join(", "),
      amount: s.total_amount,
      voidReason: voidOf(s.void),
    })),
    ...batches.data.map((b) => ({
      kind: "receipt" as const,
      id: b.id,
      createdAt: b.created_at,
      createdBy: b.created_by,
      createdByName: names.get(b.created_by) ?? "Guru",
      title: `Barang masuk: ${b.quantity_received} ${b.product?.name ?? ""}`,
      amount: null,
      voidReason: voidOf(b.void),
    })),
  ]
  return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export type HandoverPreview = { drawer: number; openingCash: number; amount: number; closed: boolean; already: boolean }

export async function getHandoverPreview(date: string): Promise<HandoverPreview> {
  const { data, error } = await supabase.rpc("handover_preview", { p_date: date })
  if (error) throw error
  const d = data as { drawer: number; opening_cash: number; amount: number; closed: boolean; already: boolean }
  return { drawer: Number(d.drawer), openingCash: d.opening_cash, amount: Number(d.amount), closed: d.closed, already: d.already }
}

export async function recordHandover(date: string): Promise<{ amount: number }> {
  const { data, error } = await supabase.rpc("record_handover", { p_date: date })
  if (error) throw error
  return { amount: (data as { amount: number }).amount }
}

export async function confirmHandover(id: string): Promise<void> {
  const { error } = await supabase.rpc("confirm_handover", { p_handover_id: id })
  if (error) throw error
}

export type Handover = {
  id: string
  handoverDate: string
  amount: number
  createdByName: string
  confirmedAt: string | null
}

export async function listHandovers(limit = 30): Promise<Handover[]> {
  const [rows, staff] = await Promise.all([
    supabase
      .from("cash_handovers")
      .select("id, handover_date, amount, created_by, confirmed_at")
      .order("handover_date", { ascending: false })
      .limit(limit)
      .returns<{ id: string; handover_date: string; amount: number; created_by: string; confirmed_at: string | null }[]>(),
    supabase.from("staff_directory").select("id, full_name").returns<{ id: string; full_name: string }[]>(),
  ])
  if (rows.error) throw rows.error
  const names = new Map((staff.data ?? []).map((s) => [s.id, s.full_name]))
  return rows.data.map((r) => ({
    id: r.id,
    handoverDate: r.handover_date,
    amount: r.amount,
    createdByName: names.get(r.created_by) ?? "Petugas",
    confirmedAt: r.confirmed_at,
  }))
}
