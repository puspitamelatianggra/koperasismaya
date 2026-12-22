import type { OwnerType, PaymentSchedule, ProductInput, ProductKind } from "./types"

export type ProductErrors = Partial<Record<keyof ProductInput, string>>

export type CleanProduct = {
  name: string
  kind: ProductKind
  owner_type: OwnerType
  consignor_id: string | null
  consign_price: number | null
  sale_price: number
  payment_schedule: PaymentSchedule | null
}

// Aturan yang sama diperiksa lagi oleh database (migrasi products).
export function validateProduct(
  input: ProductInput,
): { ok: true; value: CleanProduct } | { ok: false; errors: ProductErrors } {
  const errors: ProductErrors = {}
  const name = input.name.trim()
  const isConsignment = input.ownerType === "consignor"

  if (!name) errors.name = "Isi nama produk."
  else if (name.length > 100) errors.name = "Nama paling panjang 100 huruf."

  if (!input.kind) errors.kind = "Pilih jenis produk."
  if (!input.ownerType) errors.ownerType = "Pilih pemilik."
  if (input.kind === "service" && isConsignment) {
    errors.ownerType = "Jasa selalu milik koperasi."
  }

  if (!input.salePrice || input.salePrice <= 0) errors.salePrice = "Isi harga jual."

  if (isConsignment) {
    if (!input.consignorId) errors.consignorId = "Pilih penitip."
    if (!input.consignPrice || input.consignPrice <= 0) {
      errors.consignPrice = "Isi harga setor."
    } else if (input.salePrice && input.consignPrice > input.salePrice) {
      errors.consignPrice = "Harga setor tidak boleh lebih besar dari harga jual."
    }
    if (!input.paymentSchedule) errors.paymentSchedule = "Pilih jadwal bayar."
  }

  if (Object.keys(errors).length > 0 || !input.kind || !input.ownerType || !input.salePrice) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    value: {
      name,
      kind: input.kind,
      owner_type: input.ownerType,
      consignor_id: isConsignment ? input.consignorId : null,
      consign_price: isConsignment ? input.consignPrice : null,
      sale_price: input.salePrice,
      payment_schedule: isConsignment && input.paymentSchedule ? input.paymentSchedule : null,
    },
  }
}
