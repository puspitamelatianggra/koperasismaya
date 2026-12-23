import { PageHeader } from "@/components/PageHeader"
import { useOnShiftToday } from "@/features/akun/useOnShift"
import { SalePanel } from "@/features/penjualan/SalePanel"

export function SalePage() {
  const onShift = useOnShiftToday()
  return (
    <>
      <PageHeader title="Catat penjualan">
        {onShift === false
          ? "Anda tidak terjadwal hari ini, jadi belum bisa mencatat."
          : "Barang awet dan jasa, dicatat setiap ada pembeli."}
      </PageHeader>
      <SalePanel canRecord={onShift === true} />
    </>
  )
}
