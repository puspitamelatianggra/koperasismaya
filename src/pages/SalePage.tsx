import { useState } from "react"
import { useSearchParams } from "react-router"
import { PageHeader } from "@/components/PageHeader"
import { cn } from "@/lib/utils"
import { useOnShiftToday } from "@/features/akun/useOnShift"
import { LeftoverPanel } from "@/features/penjualan/LeftoverPanel"
import { SalePanel } from "@/features/penjualan/SalePanel"

type Mode = "awet" | "makanan"

const MODES: { value: Mode; label: string; hint: string }[] = [
  {
    value: "awet",
    label: "Barang awet & jasa",
    hint: "Catat setiap ada pembeli: ATK, minuman, print, fotokopi.",
  },
  {
    value: "makanan",
    label: "Makanan (habis hari ini)",
    hint: "Isi sisa dan rusak setelah jualan selesai. Yang terjual dihitung otomatis, sisanya dibawa pulang penitip.",
  },
]

/** Satu halaman catat penjualan; pilih jenis barangnya di atas. */
export function SalePage() {
  const onShift = useOnShiftToday()
  const [params, setParams] = useSearchParams()
  const [mode, setMode] = useState<Mode>(params.get("jenis") === "makanan" ? "makanan" : "awet")
  const current = MODES.find((m) => m.value === mode) ?? MODES[0]

  function choose(next: Mode) {
    setMode(next)
    setParams(next === "makanan" ? { jenis: "makanan" } : {}, { replace: true })
  }

  return (
    <>
      <PageHeader title="Catat penjualan">
        {onShift === false ? "Anda tidak terjadwal hari ini, jadi belum bisa mencatat." : undefined}
      </PageHeader>

      <div className="flex flex-col gap-4">
        <div role="tablist" aria-label="Jenis barang" className="grid grid-cols-2 gap-1 rounded-[14px] bg-surface p-1">
          {MODES.map((m) => (
            <button
              key={m.value}
              type="button"
              role="tab"
              aria-selected={mode === m.value}
              onClick={() => choose(m.value)}
              className={cn(
                "min-h-12 rounded-[10px] px-2 py-2 text-body leading-tight font-medium transition-colors",
                mode === m.value ? "bg-nav text-white" : "text-ink hover:bg-card",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="text-caption text-ink-muted">{current?.hint}</p>

        <div role="tabpanel">
          {mode === "awet" ? (
            <SalePanel canRecord={onShift === true} />
          ) : (
            <LeftoverPanel canRecord={onShift === true} />
          )}
        </div>
      </div>
    </>
  )
}
