import { PageHeader } from "@/components/PageHeader"
import { useOnShiftToday } from "@/features/akun/useOnShift"
import { StockPanel } from "@/features/stok/StockPanel"

export function GoodsPage() {
  const onShift = useOnShiftToday()
  return (
    <>
      <PageHeader title="Barang">
        {onShift === false ? "Anda tidak terjadwal hari ini, jadi hanya bisa melihat stok." : undefined}
      </PageHeader>
      <StockPanel canRecord={onShift === true} />
    </>
  )
}
