import { supabase } from "@/lib/supabase"

export type StaffMember = { id: string; fullName: string; isPetugas: boolean }

export type Shift = {
  id: string
  shiftDate: string
  mainUserId: string
  backupUserId: string | null
}

export type ShiftChange = {
  id: number
  shiftDate: string
  action: "insert" | "update" | "delete"
  changedAt: string
  changedBy: string
  oldMain: string | null
  oldBackup: string | null
  newMain: string | null
  newBackup: string | null
}

export async function listStaff(): Promise<StaffMember[]> {
  const { data, error } = await supabase
    .from("staff_directory")
    .select("id, full_name, is_petugas")
    .order("full_name")
    .returns<{ id: string; full_name: string; is_petugas: boolean }[]>()
  if (error) throw error
  return data.map((r) => ({ id: r.id, fullName: r.full_name, isPetugas: r.is_petugas }))
}

type ShiftRow = { id: string; shift_date: string; main_user_id: string; backup_user_id: string | null }

const toShift = (r: ShiftRow): Shift => ({
  id: r.id,
  shiftDate: r.shift_date,
  mainUserId: r.main_user_id,
  backupUserId: r.backup_user_id,
})

export async function listShifts(from: string, to: string): Promise<Shift[]> {
  const { data, error } = await supabase
    .from("shifts")
    .select("id, shift_date, main_user_id, backup_user_id")
    .gte("shift_date", from)
    .lte("shift_date", to)
    .order("shift_date")
    .returns<ShiftRow[]>()
  if (error) throw error
  return data.map(toShift)
}

export async function saveShift(
  existing: Shift | null,
  shiftDate: string,
  mainUserId: string,
  backupUserId: string | null,
): Promise<void> {
  const fields = { main_user_id: mainUserId, backup_user_id: backupUserId }
  const { error } = existing
    ? await supabase.from("shifts").update(fields).eq("id", existing.id)
    : await supabase.from("shifts").insert({ shift_date: shiftDate, ...fields })
  if (error) throw error
}

export async function deleteShift(id: string): Promise<void> {
  const { error } = await supabase.from("shifts").delete().eq("id", id)
  if (error) throw error
}

export async function listRecentShiftChanges(limit = 20): Promise<ShiftChange[]> {
  const { data, error } = await supabase
    .from("shift_history")
    .select(
      "id, shift_date, action, changed_at, changed_by, old_main_user_id, old_backup_user_id, new_main_user_id, new_backup_user_id",
    )
    .order("changed_at", { ascending: false })
    .limit(limit)
    .returns<
      {
        id: number
        shift_date: string
        action: "insert" | "update" | "delete"
        changed_at: string
        changed_by: string
        old_main_user_id: string | null
        old_backup_user_id: string | null
        new_main_user_id: string | null
        new_backup_user_id: string | null
      }[]
    >()
  if (error) throw error
  return data.map((r) => ({
    id: r.id,
    shiftDate: r.shift_date,
    action: r.action,
    changedAt: r.changed_at,
    changedBy: r.changed_by,
    oldMain: r.old_main_user_id,
    oldBackup: r.old_backup_user_id,
    newMain: r.new_main_user_id,
    newBackup: r.new_backup_user_id,
  }))
}

/** Jadwal pengguna yang masuk, mulai hari ini. */
export async function listMyUpcomingShifts(userId: string, from: string, limit = 10): Promise<Shift[]> {
  const { data, error } = await supabase
    .from("shifts")
    .select("id, shift_date, main_user_id, backup_user_id")
    .gte("shift_date", from)
    .or(`main_user_id.eq.${userId},backup_user_id.eq.${userId}`)
    .order("shift_date")
    .limit(limit)
    .returns<ShiftRow[]>()
  if (error) throw error
  return data.map(toShift)
}
