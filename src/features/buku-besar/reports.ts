import { supabase } from "@/lib/supabase"

export type Period = { key: string; label: string; from: string; to: string }

/** Semester: Ganjil Juli–Desember, Genap Januari–Juni. */
export function recentSemesters(today: string, count = 4): Period[] {
  const [y, m] = today.split("-").map(Number)
  let year = y ?? 2026
  let ganjil = (m ?? 1) >= 7
  const periods: Period[] = []
  for (let i = 0; i < count; i++) {
    periods.push(
      ganjil
        ? { key: `${year}-1`, label: `Ganjil ${year}/${year + 1}`, from: `${year}-07-01`, to: `${year}-12-31` }
        : { key: `${year}-2`, label: `Genap ${year - 1}/${year}`, from: `${year}-01-01`, to: `${year}-06-30` },
    )
    if (ganjil) ganjil = false
    else {
      ganjil = true
      year -= 1
    }
  }
  return periods
}

export type LedgerReport = {
  from: string
  to: string
  cashOpening: number
  cashClosing: number
  cashFlows: { source: string; cashIn: number; cashOut: number }[]
  incomeStatement: { code: string; name: string; type: "income" | "expense"; amount: number }[]
  netProfit: number
  balances: { code: string; name: string; type: "asset" | "liability" | "equity"; balance: number }[]
  retainedProfit: number
  consignorPayables: { consignorId: string; name: string; balance: number }[]
  fees: { userId: string; name: string; days: number; accrued: number; paid: number }[]
}

export const SOURCE_LABELS: Record<string, string> = {
  capital: "Modal masuk",
  sale: "Penjualan",
  consignor_payment: "Bayar penitip",
  stock_purchase: "Belanja stok",
  service_expense: "Bahan jasa",
  fee_payment: "Bayar fee petugas",
  cash_difference: "Selisih kas",
  stock_out: "Barang keluar",
  stock_count: "Cek stok",
}

type Raw = {
  from: string
  to: string
  cash_opening: number
  cash_closing: number
  cash_flows: { source: string; cash_in: number; cash_out: number }[]
  income_statement: { code: string; name: string; type: "income" | "expense"; amount: number }[]
  net_profit: number
  balances: { code: string; name: string; type: "asset" | "liability" | "equity"; balance: number }[]
  retained_profit: number
  consignor_payables: { consignor_id: string; name: string; balance: number }[]
  fees: { user_id: string; name: string; days: number; accrued: number; paid: number }[]
}

export async function getLedgerReport(from: string, to: string): Promise<LedgerReport> {
  const { data, error } = await supabase.rpc("ledger_report", { p_from: from, p_to: to })
  if (error) throw error
  const r = data as Raw
  return {
    from: r.from,
    to: r.to,
    cashOpening: Number(r.cash_opening),
    cashClosing: Number(r.cash_closing),
    cashFlows: r.cash_flows.map((c) => ({ source: c.source, cashIn: Number(c.cash_in), cashOut: Number(c.cash_out) })),
    incomeStatement: r.income_statement.map((i) => ({ ...i, amount: Number(i.amount) })),
    netProfit: Number(r.net_profit),
    balances: r.balances.map((b) => ({ ...b, balance: Number(b.balance) })),
    retainedProfit: Number(r.retained_profit),
    consignorPayables: r.consignor_payables.map((c) => ({
      consignorId: c.consignor_id,
      name: c.name,
      balance: Number(c.balance),
    })),
    fees: r.fees.map((f) => ({ userId: f.user_id, name: f.name, days: f.days, accrued: Number(f.accrued), paid: Number(f.paid) })),
  }
}
