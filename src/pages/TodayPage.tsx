import { HandCoins, PackagePlus, ShoppingCart, Wallet } from "lucide-react"
import { Page } from "@/components/Page"
import { TaskCard } from "@/components/TaskCard"
import { TodayShiftCard } from "@/features/akun/TodayShiftCard"
import type { Profile } from "@/features/akun/types"
import { useOnShiftToday } from "@/features/akun/useOnShift"
import { TodayReceipts } from "@/features/stok/TodayReceipts"
import { formatDate, todayJakarta } from "@/lib/format"

export function TodayPage({ profile }: { profile: Profile }) {
  const onShift = useOnShiftToday()
  return (
    <Page title="Hari ini" description={formatDate(todayJakarta())} width="narrow">
      <div className="flex flex-col gap-8">
        <TodayShiftCard userId={profile.id} onShift={onShift} />

        {onShift && (
          <nav aria-label="Tugas hari ini" className="flex flex-col gap-3">
            <TaskCard
              primary
              to="/jual"
              icon={ShoppingCart}
              title="Catat penjualan"
              detail="Barang awet setiap ada pembeli. Makanan cukup isi sisanya setelah jualan selesai."
            />
            <TaskCard to="/barang" icon={PackagePlus} title="Barang masuk" detail="Saat penitip mengantar barang." />
            <TaskCard
              to="/bayar-penitip"
              icon={HandCoins}
              title="Setor ke penitip"
              detail="Bayar penitip makanan dari uang laci."
            />
            <TaskCard
              to="/kas"
              icon={Wallet}
              title="Tutup kas"
              detail="Hitung uang di laci di akhir hari, lalu serahkan ke bendahara."
            />
          </nav>
        )}

        <TodayReceipts />
      </div>
    </Page>
  )
}
