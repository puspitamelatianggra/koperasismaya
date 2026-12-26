import { useEffect, useState } from "react"
import { CalendarCheck, CalendarX } from "lucide-react"
import { formatDate, todayJakarta } from "@/lib/format"
import { listMyUpcomingShifts, type Shift } from "./shifts"

type Props = { userId: string; onShift: boolean | null }

export function TodayShiftCard({ userId, onShift }: Props) {
  const [upcoming, setUpcoming] = useState<Shift[]>([])
  const today = todayJakarta()

  useEffect(() => {
    listMyUpcomingShifts(userId, today, 5)
      .then(setUpcoming)
      .catch(() => setUpcoming([]))
  }, [userId, today])

  const next = upcoming.filter((s) => s.shiftDate !== today)

  return (
    <section className="flex flex-col gap-3 rounded-[16px] border border-line bg-card p-4">
      <p className="text-caption text-ink-muted">{formatDate(today)}</p>
      {onShift === null ? (
        <p className="text-body text-ink-muted">Memeriksa jadwal…</p>
      ) : onShift ? (
        <p className="flex items-center gap-2 text-body font-medium">
          <CalendarCheck className="size-[1.25em] text-success" aria-hidden />
          Anda petugas jaga hari ini.
        </p>
      ) : (
        <p className="flex items-start gap-2 text-body">
          <CalendarX className="mt-0.5 size-[1.25em] shrink-0 text-ink-muted" aria-hidden />
          Anda tidak terjadwal hari ini, jadi belum bisa mencatat. Hubungi ketua atau sekretaris kalau jadwalnya salah.
        </p>
      )}
      {next.length > 0 && (
        <p className="text-caption text-ink-muted">
          Jadwal berikutnya: {next.map((s) => formatDate(s.shiftDate)).join("; ")}
        </p>
      )}
    </section>
  )
}
