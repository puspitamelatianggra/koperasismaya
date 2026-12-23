import { supabase } from "@/lib/supabase"

export type Attention = {
  cashDifferences: { closingId: string; date: string; difference: number; note: string | null; closedBy: string }[]
  missedClosings: { date: string; main: string; backup: string | null }[]
  corrections: {
    kind: "sale" | "receipt"
    at: string
    by: string
    reason: string
    amount: number | null
    afterClosing: boolean
    recordDate: string
    product?: string
    quantity?: number
  }[]
  priceChanges: {
    at: string
    by: string
    product: string
    sku: string
    oldSale: number
    newSale: number
    oldConsign: number | null
    newConsign: number | null
  }[]
  today: { sales: number; drawer: number; treasurer: number; consignorPayable: number; closed: boolean }
}

type Raw = {
  cash_differences: { closing_id: string; date: string; difference: number; note: string | null; closed_by: string }[]
  missed_closings: { date: string; main: string; backup: string | null }[]
  corrections: {
    kind: "sale" | "receipt"
    at: string
    by: string
    reason: string
    amount: number | null
    after_closing: boolean
    record_date: string
    product?: string
    quantity?: number
  }[]
  price_changes: {
    at: string
    by: string
    product: string
    sku: string
    old_sale: number
    new_sale: number
    old_consign: number | null
    new_consign: number | null
  }[]
  today: { sales: number; drawer: number; treasurer: number; consignor_payable: number; closed: boolean }
}

export async function getAttention(days = 14): Promise<Attention> {
  const { data, error } = await supabase.rpc("needs_attention", { p_days: days })
  if (error) throw error
  const r = data as Raw
  return {
    cashDifferences: r.cash_differences.map((c) => ({
      closingId: c.closing_id,
      date: c.date,
      difference: c.difference,
      note: c.note,
      closedBy: c.closed_by,
    })),
    missedClosings: r.missed_closings,
    corrections: r.corrections.map((c) => ({
      kind: c.kind,
      at: c.at,
      by: c.by,
      reason: c.reason,
      amount: c.amount,
      afterClosing: c.after_closing,
      recordDate: c.record_date,
      product: c.product,
      quantity: c.quantity,
    })),
    priceChanges: r.price_changes.map((p) => ({
      at: p.at,
      by: p.by,
      product: p.product,
      sku: p.sku,
      oldSale: p.old_sale,
      newSale: p.new_sale,
      oldConsign: p.old_consign,
      newConsign: p.new_consign,
    })),
    today: {
      sales: Number(r.today.sales),
      drawer: Number(r.today.drawer),
      treasurer: Number(r.today.treasurer),
      consignorPayable: Number(r.today.consignor_payable),
      closed: r.today.closed,
    },
  }
}
