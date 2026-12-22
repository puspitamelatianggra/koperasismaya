import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { supabase } from "@/lib/supabase"
import { toUserMessage } from "@/lib/errors"
import { fetchProfile } from "./api"
import type { AuthState } from "./types"

const AuthContext = createContext<AuthState>({ status: "loading" })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: "loading" })

  useEffect(() => {
    let active = true

    async function load(userId: string | undefined, email: string | undefined) {
      if (!userId) {
        if (active) setState({ status: "signed-out" })
        return
      }
      try {
        const profile = await fetchProfile(userId)
        if (!active) return
        setState(
          profile
            ? { status: "signed-in", profile }
            : { status: "no-role", email: email ?? "" },
        )
      } catch (error) {
        if (active) setState({ status: "error", message: toUserMessage(error) })
      }
    }

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "TOKEN_REFRESHED") return
      // Jangan memanggil Supabase langsung di dalam callback ini (bisa macet).
      setTimeout(() => void load(session?.user.id, session?.user.email), 0)
    })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  return useContext(AuthContext)
}
