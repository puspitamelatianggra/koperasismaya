import { useState } from "react"
import { RowList } from "@/components/Card"
import { StateMessage } from "@/components/StateMessage"
import { StatusText } from "@/components/StatusText"
import { Tabs } from "@/components/Tabs"
import { formatDate, formatDateTime, formatRupiah } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { AccountType, JournalEntry, JournalLine } from "./api"

type View = "plain" | "accounting"

/** Akun uang tunai: laci dan kas bendahara (lihat migrasi jurnal). */
const CASH_ACCOUNTS = ["1101", "1102"]

/** Nama jenis akun dalam bahasa sehari-hari. */
const KIND: Record<AccountType, string> = {
  asset: "milik koperasi",
  liability: "utang",
  equity: "modal",
  income: "pendapatan",
  expense: "beban",
}

/**
 * Harta dan beban bertambah di sisi debit; utang, modal, dan pendapatan
 * bertambah di sisi kredit. Ini aturan pembukuan, bukan hitungan baru.
 */
function change(line: JournalLine): number {
  const debit = Number(line.debit)
  const credit = Number(line.credit)
  const debitSide = line.accountType === "asset" || line.accountType === "expense"
  return debitSide ? debit - credit : credit - debit
}

/**
 * Ringkasan satu kalimat: uang tunai di laci dan kas bendahara masuk, keluar, atau hanya pindah.
 * Ditulis "uang di kas", bukan "uang koperasi", karena sebagian bisa hak penitip.
 */
function cashEffect(entry: JournalEntry): { tone: "in" | "out" | "move"; amount: number } | null {
  const cashLines = entry.lines.filter((l) => CASH_ACCOUNTS.includes(l.accountCode))
  if (cashLines.length === 0) return null
  const net = cashLines.reduce((s, l) => s + Number(l.debit) - Number(l.credit), 0)
  if (net > 0) return { tone: "in", amount: net }
  if (net < 0) return { tone: "out", amount: -net }
  return { tone: "move", amount: cashLines.reduce((s, l) => s + Number(l.debit), 0) }
}

/** Jurnal: satu baris per transaksi, dengan rincian akun yang bertambah dan berkurang. */
export function JournalList({ entries }: { entries: JournalEntry[] }) {
  const [view, setView] = useState<View>("plain")

  if (entries.length === 0) {
    return <StateMessage kind="empty">Belum ada jurnal. Jurnal muncul setelah ada transaksi pertama.</StateMessage>
  }

  const plain = view === "plain"

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5 @xl:flex-row @xl:items-center @xl:justify-between">
        <p className="text-caption text-ink-muted">
          {plain
            ? "Setiap transaksi mengubah beberapa akun sekaligus. Kolom menunjukkan akun mana yang bertambah dan mana yang berkurang."
            : "Tampilan pembukuan: harta dan beban bertambah di debit; utang, modal, dan pendapatan bertambah di kredit."}
        </p>
        <div className="@xl:w-80 @xl:shrink-0">
          <Tabs
            label="Cara tampil jurnal"
            equal
            value={view}
            onChange={setView}
            items={[
              { value: "plain", label: "Sehari-hari" },
              { value: "accounting", label: "Debit/kredit" },
            ]}
          />
        </div>
      </div>

      <RowList>
        {entries.map((e) => {
          const effect = cashEffect(e)
          return (
            <li key={e.id} className="flex flex-col gap-2.5 px-4 py-4 md:px-5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <p className="text-body font-bold">{e.description}</p>
                <p className="text-caption text-ink-muted">{formatDate(e.entryDate)}</p>
              </div>

              {effect && (
                <p
                  className={cn(
                    "self-start rounded-[8px] px-2.5 py-1 text-caption font-semibold",
                    effect.tone === "move" ? "bg-page text-ink" : "bg-surface text-ink",
                  )}
                >
                  {effect.tone === "in" && (
                    <>
                      Uang di kas bertambah <b className="tabular-nums">{formatRupiah(effect.amount)}</b>
                    </>
                  )}
                  {effect.tone === "out" && (
                    <>
                      Uang di kas berkurang <b className="tabular-nums">{formatRupiah(effect.amount)}</b>
                    </>
                  )}
                  {effect.tone === "move" && (
                    <>
                      Uang pindah tempat <b className="tabular-nums">{formatRupiah(effect.amount)}</b>, jumlah uang di
                      kas tetap
                    </>
                  )}
                </p>
              )}

              {e.correctionReason && (
                <p className="text-caption">
                  <StatusText tone="warning">Koreksi. Alasan: {e.correctionReason}</StatusText>
                </p>
              )}

              <table className="w-full border-collapse text-caption @lg:text-body">
                <caption className="sr-only">Rincian akun untuk {e.description}</caption>
                <thead>
                  <tr className="border-b border-line text-caption text-ink-muted">
                    <th scope="col" className="py-1.5 pr-2 text-left font-semibold">
                      Akun
                    </th>
                    <th scope="col" className="w-[6.5rem] py-1.5 pl-2 text-right font-semibold @lg:w-36">
                      {plain ? "Bertambah" : "Debit"}
                    </th>
                    <th scope="col" className="w-[6.5rem] py-1.5 pl-2 text-right font-semibold @lg:w-36">
                      {plain ? "Berkurang" : "Kredit"}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {e.lines.map((l, i) => {
                    const delta = change(l)
                    const left = plain ? (delta > 0 ? delta : 0) : Number(l.debit)
                    const right = plain ? (delta < 0 ? -delta : 0) : Number(l.credit)
                    return (
                      <tr key={i} className="border-b border-line/60 last:border-b-0">
                        <th scope="row" className="py-2 pr-2 text-left align-top font-normal">
                          {l.accountName}
                          {plain && l.accountType && (
                            <span className="block text-caption text-ink-muted">{KIND[l.accountType]}</span>
                          )}
                        </th>
                        <td className="py-2 pl-2 text-right align-top font-semibold whitespace-nowrap tabular-nums">
                          {left > 0 ? (plain ? `+${formatRupiah(left)}` : formatRupiah(left)) : ""}
                        </td>
                        <td className="py-2 pl-2 text-right align-top font-semibold whitespace-nowrap tabular-nums">
                          {right > 0 ? (plain ? `−${formatRupiah(right)}` : formatRupiah(right)) : ""}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>

              <p className="text-caption text-ink-muted">
                Dicatat {e.createdByName} · <span className="tabular-nums">{formatDateTime(e.createdAt)}</span>
              </p>
            </li>
          )
        })}
      </RowList>
    </div>
  )
}
