import { useEffect, useState } from "react"
import { CalendarCheck, CalendarX, LoaderCircle } from "lucide-react"
import { formatShortDate, todayJakarta } from "@/lib/format"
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
    <section aria-label="Jadwal jaga Anda" className="flex flex-col gap-2 rounded-[14px] border border-line bg-card p-4 md:p-5">
      {onShift === null ? (
        <p role="status" className="flex items-center gap-2 text-body text-ink-muted">
          <LoaderCircle className="size-[1.25em] animate-spin" aria-hidden />
          Memeriksa jadwal…
        </p>
      ) : onShift ? (
        <p className="flex items-center gap-2.5 text-body font-bold">
          <CalendarCheck className="size-[1.4em] shrink-0 text-success" aria-hidden />
          Anda petugas jaga hari ini.
        </p>
      ) : (
        <div className="flex items-start gap-2.5">
          <CalendarX className="mt-0.5 size-[1.4em] shrink-0 text-ink-muted" aria-hidden />
          <div className="flex flex-col gap-1">
            <p className="text-body font-bold">Anda tidak terjadwal hari ini.</p>
            <p className="text-body text-ink-muted">
              Belum bisa mencatat. Hubungi ketua atau sekretaris kalau jadwalnya salah.
            </p>
          </div>
        </div>
      )}
      {next.length > 0 && (
        <p className="text-caption text-ink-muted">
          <span className="font-semibold">Jadwal berikutnya:</span> {next.map((s) => formatShortDate(s.shiftDate)).join(", ")}
        </p>
      )}
    </section>
  )
}
