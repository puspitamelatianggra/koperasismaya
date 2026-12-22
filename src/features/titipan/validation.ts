import type { Affiliation, ConsignorInput } from "./types"

export type ConsignorErrors = Partial<Record<keyof ConsignorInput, string>>

export type CleanConsignor = {
  name: string
  phone: string | null
  affiliation: Affiliation
  payment_account: string | null
  notes: string | null
}

// Aturan yang sama juga diperiksa database (lihat migrasi consignors).
const PHONE_PATTERN = /^\+?[0-9][0-9 -]{6,18}[0-9]$/

export function validateConsignor(
  input: ConsignorInput,
): { ok: true; value: CleanConsignor } | { ok: false; errors: ConsignorErrors } {
  const errors: ConsignorErrors = {}
  const name = input.name.trim()
  const phone = input.phone.trim()
  const paymentAccount = input.paymentAccount.trim()
  const notes = input.notes.trim()

  if (!name) errors.name = "Isi nama penitip."
  else if (name.length > 100) errors.name = "Nama paling panjang 100 huruf."

  if (phone && !PHONE_PATTERN.test(phone)) {
    errors.phone = "Nomor HP hanya angka, 8–20 digit. Contoh: 0812 3456 7890."
  }

  if (!input.affiliation) errors.affiliation = "Pilih asal penitip."

  if (paymentAccount.length > 200) errors.paymentAccount = "Paling panjang 200 huruf."
  if (notes.length > 500) errors.notes = "Catatan paling panjang 500 huruf."

  if (Object.keys(errors).length > 0 || !input.affiliation) return { ok: false, errors }

  return {
    ok: true,
    value: {
      name,
      phone: phone || null,
      affiliation: input.affiliation,
      payment_account: paymentAccount || null,
      notes: notes || null,
    },
  }
}
