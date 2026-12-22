// Mengubah galat teknis menjadi kalimat yang menjelaskan cara memperbaikinya.

type ErrorLike = { message?: string; code?: string; status?: number; name?: string }

const SERVER_UNREACHABLE =
  "Server tidak bisa dihubungi. Periksa internet HP. Kalau internet lancar tetapi tetap gagal, " +
  "minta ketua membuka dashboard Supabase dan melanjutkan proyek (proyek dijeda setelah 7 hari sepi). " +
  "Sementara itu catat di buku."

export function toUserMessage(error: unknown): string {
  const e = (typeof error === "object" && error !== null ? error : {}) as ErrorLike
  const message = e.message ?? ""

  if (
    e.name === "AuthRetryableFetchError" ||
    message.includes("Failed to fetch") ||
    message.includes("NetworkError") ||
    (typeof e.status === "number" && e.status >= 500)
  ) {
    return SERVER_UNREACHABLE
  }

  if (e.code === "invalid_credentials" || message.includes("Invalid login credentials")) {
    return "Email atau password salah. Periksa lagi, atau minta ketua mengatur ulang password."
  }

  if (e.code === "42501" || message.includes("permission denied") || message.includes("row-level security")) {
    return "Peran Anda tidak punya izin untuk tindakan ini."
  }

  // Galat dari fungsi database kita sudah berbahasa Indonesia.
  if (e.code === "P0001" && message) {
    return message
  }

  return "Terjadi kesalahan. Coba lagi. Kalau tetap gagal, catat di buku dan beri tahu ketua."
}
