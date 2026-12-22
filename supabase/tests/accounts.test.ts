import { afterAll, beforeAll, describe, expect, it } from "vitest"
import type { SupabaseClient } from "@supabase/supabase-js"
import { signInAs } from "./helpers"

let petugas: { client: SupabaseClient; userId: string }
let ketua: { client: SupabaseClient; userId: string }

beforeAll(async () => {
  petugas = await signInAs("PETUGAS")
  ketua = await signInAs("KETUA")
})

afterAll(async () => {
  await petugas?.client.auth.signOut()
  await ketua?.client.auth.signOut()
})

describe("akun dan peran", () => {
  it("setiap peran uji bisa masuk dan membaca profil serta perannya sendiri", async () => {
    const own = await petugas.client.from("user_roles").select("role").eq("user_id", petugas.userId)
    expect(own.error).toBeNull()
    expect(own.data?.map((r) => r.role)).toContain("petugas")

    const ketuaRoles = await ketua.client.from("user_roles").select("role").eq("user_id", ketua.userId)
    expect(ketuaRoles.data?.map((r) => r.role)).toContain("ketua")
  })

  it("petugas tidak bisa melihat profil dan peran ketua", async () => {
    const profile = await petugas.client.from("profiles").select("id").eq("id", ketua.userId)
    expect(profile.error).toBeNull()
    expect(profile.data).toEqual([])

    const roles = await petugas.client.from("user_roles").select("role").eq("user_id", ketua.userId)
    expect(roles.data).toEqual([])
  })

  it("ketua bisa melihat semua guru", async () => {
    const { data, error } = await ketua.client.from("profiles").select("id")
    expect(error).toBeNull()
    expect(data?.map((p) => p.id)).toEqual(expect.arrayContaining([petugas.userId, ketua.userId]))
  })

  it("petugas ditolak database saat memberi dirinya peran ketua", async () => {
    const { error } = await petugas.client
      .from("user_roles")
      .insert({ user_id: petugas.userId, role: "ketua" })
    expect(error).not.toBeNull()
    expect(error?.code).toBe("42501")
  })

  it("ketua juga tidak bisa mengubah peran dari aplikasi", async () => {
    const { error } = await ketua.client
      .from("user_roles")
      .insert({ user_id: petugas.userId, role: "bendahara" })
    expect(error?.code).toBe("42501")
  })

  it("petugas ditolak saat mengganti nama guru lain", async () => {
    const { error } = await petugas.client
      .from("profiles")
      .update({ full_name: "Diubah" })
      .eq("id", ketua.userId)
    expect(error?.code).toBe("42501")
  })
})
