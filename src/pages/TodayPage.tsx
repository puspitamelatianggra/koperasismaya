import { HandCoins, PackagePlus, ShoppingCart, Wallet } from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { TaskCard } from "@/components/TaskCard"
import { TodayShiftCard } from "@/features/akun/TodayShiftCard"
import type { Profile } from "@/features/akun/types"
import { useOnShiftToday } from "@/features/akun/useOnShift"
import { TodayReceipts } from "@/features/stok/TodayReceipts"

export function TodayPage({ profile }: { profile: Profile }) {
  const onShift = useOnShiftToday()
  return (
    <>
      <PageHeader title="Hari ini" />
      <div className="flex flex-col gap-6">
        <TodayShiftCard userId={profile.id} onShift={onShift} />

        {onShift && (
          <nav aria-label="Tugas hari ini" className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
            <TaskCard
              primary
              className="min-[380px]:col-span-2"
              to="/jual"
              icon={ShoppingCart}
              title="Catat penjualan"
              detail="Barang awet setiap ada pembeli. Makanan cukup isi sisanya setelah jualan selesai."
            />
            <TaskCard
              to="/barang"
              icon={PackagePlus}
              title="Barang masuk"
              detail="Saat penitip mengantar barang."
            />
            <TaskCard
              to="/bayar-penitip"
              icon={HandCoins}
              title="Setor ke penitip"
              detail="Bayar penitip makanan dari uang laci."
            />
            <TaskCard
              className="min-[380px]:col-span-2"
              to="/kas"
              icon={Wallet}
              title="Tutup kas"
              detail="Hitung uang di laci di akhir hari, lalu serahkan ke bendahara."
            />
          </nav>
        )}

        <TodayReceipts />
      </div>
    </>
  )
}
