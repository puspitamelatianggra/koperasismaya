import { supabase } from "@/lib/supabase"

export type FeeRow = {
  userId: string
  fullName: string
  days: number
  monthAmount: number
  totalAccrued: number
  totalPaid: number
  outstanding: number
}

export async function getFeeSummary(month: string): Promise<FeeRow[]> {
  const { data, error } = await supabase.rpc("fee_summary", { p_month: month })
  if (error) throw error
  return (
    data as {
      user_id: string
      full_name: string
      days: number
      month_amount: number
      total_accrued: number
      total_paid: number
      outstanding: number
    }[]
  ).map((r) => ({
    userId: r.user_id,
    fullName: r.full_name,
    days: r.days,
    monthAmount: r.month_amount,
    totalAccrued: r.total_accrued,
    totalPaid: r.total_paid,
    outstanding: r.outstanding,
  }))
}

export async function payShiftFees(userId: string): Promise<{ amount: number }> {
  const { data, error } = await supabase.rpc("pay_shift_fees", { p_user_id: userId })
  if (error) throw error
  return { amount: (data as { amount: number }).amount }
}
