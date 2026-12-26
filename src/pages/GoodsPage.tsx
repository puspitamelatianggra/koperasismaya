import { Page } from "@/components/Page"
import { useOnShiftToday } from "@/features/akun/useOnShift"
import { StockPanel } from "@/features/stok/StockPanel"

export function GoodsPage() {
  const onShift = useOnShiftToday()
  return (
    <Page
      title="Barang"
      description={
        onShift === false
          ? "Anda tidak terjadwal hari ini, jadi hanya bisa melihat stok."
          : "Stok setiap barang. Catat barang masuk, barang keluar, dan cek stok fisik di sini."
      }
      width="narrow"
    >
      <StockPanel canRecord={onShift === true} />
    </Page>
  )
}
