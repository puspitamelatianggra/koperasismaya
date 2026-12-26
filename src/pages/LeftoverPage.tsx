import { PageHeader } from "@/components/PageHeader"
import { useOnShiftToday } from "@/features/akun/useOnShift"
import { LeftoverPanel } from "@/features/penjualan/LeftoverPanel"

export function LeftoverPage() {
  const onShift = useOnShiftToday()
  return (
    <>
      <PageHeader title="Hitung sisa makanan">
        {onShift === false
          ? "Anda tidak terjadwal hari ini, jadi belum bisa mencatat."
          : "Isi sisa dan rusak setelah jualan selesai. Sisa dibawa pulang penitip."}
      </PageHeader>
      <LeftoverPanel canRecord={onShift === true} />
    </>
  )
}
