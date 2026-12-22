import { supabase } from "@/lib/supabase"
import { FIELD_LABELS, isAffiliation, type Consignor, type ConsignorChange } from "./types"
import type { CleanConsignor } from "./validation"

const COLUMNS = "id, name, phone, affiliation, payment_account, notes, is_active, updated_at"

type ConsignorRow = {
  id: string
  name: string
  phone: string | null
  affiliation: string
  payment_account: string | null
  notes: string | null
  is_active: boolean
  updated_at: string
}

function toConsignor(row: ConsignorRow): Consignor {
  if (!isAffiliation(row.affiliation)) {
    throw new Error(`Asal penitip tidak dikenal: ${row.affiliation}`)
  }
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    affiliation: row.affiliation,
    paymentAccount: row.payment_account,
    notes: row.notes,
    isActive: row.is_active,
    updatedAt: row.updated_at,
  }
}

export async function listConsignors(): Promise<Consignor[]> {
  const { data, error } = await supabase
    .from("consignors")
    .select(COLUMNS)
    .order("is_active", { ascending: false })
    .order("name")
    .returns<ConsignorRow[]>()
  if (error) throw error
  return data.map(toConsignor)
}

export async function createConsignor(input: CleanConsignor): Promise<Consignor> {
  const { data, error } = await supabase
    .from("consignors")
    .insert(input)
    .select(COLUMNS)
    .returns<ConsignorRow[]>()
    .single()
  if (error) throw error
  return toConsignor(data)
}

export async function updateConsignor(id: string, input: CleanConsignor): Promise<Consignor> {
  const { data, error } = await supabase
    .from("consignors")
    .update(input)
    .eq("id", id)
    .select(COLUMNS)
    .returns<ConsignorRow[]>()
    .single()
  if (error) throw error
  return toConsignor(data)
}

export async function setConsignorActive(id: string, isActive: boolean): Promise<Consignor> {
  const { data, error } = await supabase
    .from("consignors")
    .update({ is_active: isActive })
    .eq("id", id)
    .select(COLUMNS)
    .returns<ConsignorRow[]>()
    .single()
  if (error) throw error
  return toConsignor(data)
}

type HistoryRow = {
  id: number
  action: "insert" | "update"
  old_data: Record<string, unknown> | null
  new_data: Record<string, unknown>
  changed_at: string
  changer: { full_name: string } | null
}

export async function listConsignorHistory(consignorId: string): Promise<ConsignorChange[]> {
  const { data, error } = await supabase
    .from("consignor_history")
    .select("id, action, old_data, new_data, changed_at, changer:profiles(full_name)")
    .eq("consignor_id", consignorId)
    .order("changed_at", { ascending: false })
    .returns<HistoryRow[]>()
  if (error) throw error

  return data.map((row) => ({
    id: row.id,
    action: row.action,
    changedAt: row.changed_at,
    changedByName: row.changer?.full_name ?? "Tidak diketahui",
    changedFields:
      row.action === "update" && row.old_data
        ? Object.keys(FIELD_LABELS)
            .filter((key) => JSON.stringify(row.old_data?.[key]) !== JSON.stringify(row.new_data[key]))
            .map((key) => FIELD_LABELS[key] ?? key)
        : [],
  }))
}
