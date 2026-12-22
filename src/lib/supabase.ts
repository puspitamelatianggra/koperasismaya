import { createClient } from "@supabase/supabase-js"

const url = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !publishableKey) {
  throw new Error(
    "VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY belum diisi di file .env.local.",
  )
}

// Hanya kunci publik. Kunci rahasia (service_role) tidak boleh ada di src/.
export const supabase = createClient(url, publishableKey)
