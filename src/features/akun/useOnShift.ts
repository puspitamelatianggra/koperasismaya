import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"

/** null selama memuat. Pengamanan sebenarnya tetap di database. */
export function useOnShiftToday(): boolean | null {
  const [onShift, setOnShift] = useState<boolean | null>(null)

  useEffect(() => {
    let active = true
    supabase
      .rpc("is_on_shift", {})
      .then(({ data, error }) => {
        if (active) setOnShift(error ? false : data === true)
      })
    return () => {
      active = false
    }
  }, [])

  return onShift
}
