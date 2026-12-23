import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"

export type Setting = { key: string; value: number; label: string; updatedAt: string }

export async function listSettings(): Promise<Setting[]> {
  const { data, error } = await supabase
    .from("settings")
    .select("key, value, label, updated_at")
    .order("key")
    .returns<{ key: string; value: number; label: string; updated_at: string }[]>()
  if (error) throw error
  return data.map((s) => ({ key: s.key, value: s.value, label: s.label, updatedAt: s.updated_at }))
}

export async function updateSetting(key: string, value: number): Promise<void> {
  const { data, error } = await supabase.from("settings").update({ value }).eq("key", key).select("key")
  if (error) throw error
  if (!data || data.length === 0) throw new Error("permission denied")
}

/** Nilai satu pengaturan, null selama memuat. */
export function useSetting(key: string): number | null {
  const [value, setValue] = useState<number | null>(null)
  useEffect(() => {
    supabase
      .from("settings")
      .select("value")
      .eq("key", key)
      .maybeSingle()
      .then(({ data }) => setValue(data ? Number(data.value) : null))
  }, [key])
  return value
}
