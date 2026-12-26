import { ClipboardList, HandCoins, PackagePlus, ShoppingCart, Wallet } from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { TaskLink } from "@/components/TaskLink"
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
          <nav aria-label="Tugas hari ini" className="flex flex-col rounded-[16px] border border-line bg-card">
            <TaskLink to="/barang" icon={PackagePlus} title="Barang masuk" detail="Saat penitip mengantar barang" />
            <TaskLink to="/jual" icon={ShoppingCart} title="Catat penjualan" detail="Barang awet dan jasa, setiap ada pembeli" />
            <TaskLink to="/hitung-sisa" icon={ClipboardList} title="Hitung sisa makanan" detail="Setelah jualan selesai, boleh malam hari" />
            <TaskLink to="/bayar-penitip" icon={HandCoins} title="Bayar penitip harian" detail="Setelah hitung sisa, dari uang laci" />
            <TaskLink to="/kas" icon={Wallet} title="Tutup kas" detail="Hitung uang di laci, lalu serah terima. Boleh juga oleh ketua" />
          </nav>
        )}

        <TodayReceipts />
      </div>
    </>
  )
}
