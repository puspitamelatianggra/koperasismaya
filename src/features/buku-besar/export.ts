import { strToU8, zipSync } from "fflate"
import { supabase } from "@/lib/supabase"
import { EXPORT_TABLES } from "./exportTables"

export { EXPORT_TABLES }


const PAGE = 1000

async function fetchAll(table: string): Promise<Record<string, unknown>[]> {
  const rows: Record<string, unknown>[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .range(from, from + PAGE - 1)
      .returns<Record<string, unknown>[]>()
    if (error) throw new Error(`${table}: ${error.message}`)
    rows.push(...data)
    if (data.length < PAGE) return rows
  }
}

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return ""
  const text = typeof value === "object" ? JSON.stringify(value) : String(value)
  return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return ""
  const columns = Object.keys(rows[0] ?? {})
  const lines = [columns.join(","), ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(","))]
  // BOM supaya Excel membaca huruf dengan benar.
  return "﻿" + lines.join("\r\n")
}

export type ExportProgress = { done: number; total: number; table: string }

/** Mengunduh semua data sebagai satu file zip berisi CSV per tabel. */
export async function exportAllData(onProgress?: (p: ExportProgress) => void): Promise<{ fileName: string; rows: number }> {
  const files: Record<string, Uint8Array> = {}
  let totalRows = 0

  for (const [i, table] of EXPORT_TABLES.entries()) {
    onProgress?.({ done: i, total: EXPORT_TABLES.length, table })
    const rows = await fetchAll(table)
    totalRows += rows.length
    files[`${table}.csv`] = strToU8(toCsv(rows))
  }

  const stamp = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date())
  files["BACA-SAYA.txt"] = strToU8(
    [
      `Ekspor data koperasi sekolah, ${stamp}.`,
      "Satu file CSV per tabel. Uang dalam rupiah bulat.",
      "Foto nota dan bukti bayar tidak ikut; unduh dari Supabase Storage (bucket receipts) kalau perlu.",
    ].join("\r\n"),
  )

  const zip = zipSync(files, { level: 6 })
  const fileName = `koperasi-ekspor-${stamp}.zip`
  const blob = new Blob([zip.slice().buffer], { type: "application/zip" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)

  localStorage.setItem("last-export-at", new Date().toISOString())
  return { fileName, rows: totalRows }
}

export function lastExportAt(): string | null {
  return localStorage.getItem("last-export-at")
}
