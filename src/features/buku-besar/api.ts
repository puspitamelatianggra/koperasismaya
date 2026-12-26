import { supabase } from "@/lib/supabase"

export type AccountType = "asset" | "liability" | "equity" | "income" | "expense"

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  asset: "Harta",
  liability: "Utang",
  equity: "Modal",
  income: "Pendapatan",
  expense: "Beban",
}

export type AccountBalance = {
  code: string
  name: string
  accountType: AccountType
  balance: number
}

export type JournalLine = {
  accountCode: string
  accountName: string
  /** Jenis akun, untuk menerjemahkan debit/kredit menjadi bertambah/berkurang. */
  accountType: AccountType | null
  debit: number
  credit: number
}

export type JournalEntry = {
  id: string
  entryDate: string
  description: string
  sourceType: string
  createdAt: string
  createdByName: string
  reversesEntryId: string | null
  correctionReason: string | null
  lines: JournalLine[]
}

export async function listBalances(): Promise<AccountBalance[]> {
  const { data, error } = await supabase
    .from("account_balances")
    .select("code, name, account_type, balance")
    .order("sort_order")
    .returns<{ code: string; name: string; account_type: AccountType; balance: number }[]>()
  if (error) throw error
  return data.map((r) => ({ code: r.code, name: r.name, accountType: r.account_type, balance: Number(r.balance) }))
}

type EntryRow = {
  id: string
  entry_date: string
  description: string
  source_type: string
  created_at: string
  reverses_entry_id: string | null
  correction_reason: string | null
  creator: { full_name: string } | null
  lines: {
    account_code: string
    debit: number
    credit: number
    account: { name: string; account_type: AccountType } | null
  }[]
}

export async function listJournal(params: { from?: string; to?: string; limit?: number } = {}): Promise<JournalEntry[]> {
  let query = supabase
    .from("journal_entries")
    .select(
      "id, entry_date, description, source_type, created_at, reverses_entry_id, correction_reason, creator:profiles(full_name), lines:journal_lines(account_code, debit, credit, account:accounts(name, account_type))",
    )
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
  if (params.from) query = query.gte("entry_date", params.from)
  if (params.to) query = query.lte("entry_date", params.to)
  if (params.limit) query = query.limit(params.limit)

  const { data, error } = await query.returns<EntryRow[]>()
  if (error) throw error
  return data.map((r) => ({
    id: r.id,
    entryDate: r.entry_date,
    description: r.description,
    sourceType: r.source_type,
    createdAt: r.created_at,
    createdByName: r.creator?.full_name ?? "Pengelola",
    reversesEntryId: r.reverses_entry_id,
    correctionReason: r.correction_reason,
    lines: r.lines
      .map((l) => ({
        accountCode: l.account_code,
        accountName: l.account?.name ?? l.account_code,
        accountType: l.account?.account_type ?? null,
        debit: l.debit,
        credit: l.credit,
      }))
      .sort((a, b) => b.debit - a.debit),
  }))
}

export async function recordCapital(amount: number, description: string): Promise<void> {
  const { error } = await supabase.rpc("record_capital", { p_amount: amount, p_description: description })
  if (error) throw error
}
