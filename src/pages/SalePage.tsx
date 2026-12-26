import { useState } from "react"
import { useSearchParams } from "react-router"
import { Page } from "@/components/Page"
import { Tabs } from "@/components/Tabs"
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
    <Page
      title="Catat penjualan"
      description={onShift === false ? "Anda tidak terjadwal hari ini, jadi belum bisa mencatat." : undefined}
      width="narrow"
    >
      <div className="flex flex-col gap-4">
        <Tabs label="Jenis barang" items={MODES} value={mode} onChange={choose} equal />
        <p className="text-body text-ink-muted">{current?.hint}</p>

        <div role="tabpanel" className="pt-1">
          {mode === "awet" ? (
            <SalePanel canRecord={onShift === true} />
          ) : (
            <LeftoverPanel canRecord={onShift === true} />
          )}
        </div>
      </div>
    </Page>
  )
}
