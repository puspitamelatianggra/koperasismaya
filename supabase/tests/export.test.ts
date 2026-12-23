import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { EXPORT_TABLES } from "../../src/features/buku-besar/exportTables"
import { signInAs, type TestSession } from "./helpers"

const migrationsDir = join(process.cwd(), "supabase", "migrations")
const createdTables = readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .flatMap((f) => [...readFileSync(join(migrationsDir, f), "utf8").matchAll(/create table public\.(\w+)/g)])
  .map((m) => m[1])

let ketua: TestSession
let petugas: TestSession

beforeAll(async () => {
  ketua = await signInAs("KETUA")
  petugas = await signInAs("PETUGAS")
})

afterAll(async () => {
  await Promise.all([ketua, petugas].map((s) => s?.client.auth.signOut()))
})

describe("ekspor data", () => {
  it("setiap tabel dari migrasi ikut diekspor", () => {
    const missing = createdTables.filter((t) => !(EXPORT_TABLES as readonly string[]).includes(t ?? ""))
    expect(missing).toEqual([])
  })

  it("pengelola bisa membaca setiap tabel yang diekspor", async () => {
    for (const table of EXPORT_TABLES) {
      const { error } = await ketua.client.from(table).select("*").limit(1)
      expect(error, table).toBeNull()
    }
  })

  it("petugas tidak bisa mengekspor buku besar dan data penitip", async () => {
    for (const table of ["journal_entries", "journal_lines", "consignors"]) {
      const { data } = await petugas.client.from(table).select("*").limit(1)
      expect(data, table).toEqual([])
    }
  })
})
