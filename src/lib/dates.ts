// Hitungan tanggal berbentuk "YYYY-MM-DD" tanpa terpengaruh zona waktu.

function toUtc(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00Z`)
}

function toIso(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function addDays(isoDate: string, days: number): string {
  const d = toUtc(isoDate)
  d.setUTCDate(d.getUTCDate() + days)
  return toIso(d)
}

/** Senin pada minggu tanggal itu. */
export function mondayOf(isoDate: string): string {
  const day = toUtc(isoDate).getUTCDay() // 0 = Minggu
  return addDays(isoDate, day === 0 ? -6 : 1 - day)
}

/** Senin sampai Sabtu pada minggu tanggal itu. */
export function schoolWeek(isoDate: string): string[] {
  const monday = mondayOf(isoDate)
  return [0, 1, 2, 3, 4, 5].map((i) => addDays(monday, i))
}

/** Tanggal pertama dan terakhir bulan itu. */
export function monthRange(isoDate: string): { start: string; end: string } {
  const [y, m] = isoDate.split("-").map(Number)
  const start = `${y}-${String(m).padStart(2, "0")}-01`
  const end = toIso(new Date(Date.UTC(y ?? 0, m ?? 1, 0)))
  return { start, end }
}
