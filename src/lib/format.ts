const dateTimeFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
})

export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso))
}

const rupiahFormat = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
})

/** Uang selalu bilangan bulat rupiah. */
export function formatRupiah(amount: number): string {
  return rupiahFormat.format(amount)
}

/** Rupiah dengan tanda minus yang benar (−), bukan tanda hubung. */
export function formatSignedRupiah(amount: number): string {
  return amount < 0 ? `−${formatRupiah(Math.abs(amount))}` : formatRupiah(amount)
}

/** "Rp 2.000" atau "2000" menjadi 2000. Mengembalikan null kalau kosong atau tidak valid. */
export function parseRupiah(text: string): number | null {
  const digits = text.replace(/[^0-9]/g, "")
  if (!digits) return null
  const value = Number(digits)
  return Number.isSafeInteger(value) ? value : null
}

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
})

/** "2026-12-23" menjadi "Rabu, 23 Desember 2026". */
export function formatDate(isoDate: string): string {
  return dateFormat.format(new Date(`${isoDate}T12:00:00+07:00`))
}

const shortDateFormat = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "Asia/Jakarta",
})

/** "2026-12-23" menjadi "Rab, 23 Des". Untuk ruang sempit seperti bilah atas HP. */
export function formatShortDate(isoDate: string): string {
  return shortDateFormat.format(new Date(`${isoDate}T12:00:00+07:00`))
}

/** Tanggal hari ini di zona waktu sekolah (WIB), bentuk "YYYY-MM-DD". */
export function todayJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date())
}
