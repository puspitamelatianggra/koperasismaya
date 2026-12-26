export const PRODUCT_KINDS = ["food", "drink", "stationery", "service"] as const
export type ProductKind = (typeof PRODUCT_KINDS)[number]

export const KIND_LABELS: Record<ProductKind, string> = {
  food: "Makanan",
  drink: "Minuman",
  stationery: "ATK",
  service: "Jasa",
}

export const OWNER_TYPES = ["consignor", "cooperative"] as const
export type OwnerType = (typeof OWNER_TYPES)[number]

export const OWNER_LABELS: Record<OwnerType, string> = {
  consignor: "Titipan",
  cooperative: "Milik koperasi",
}

export const PAYMENT_SCHEDULES = ["daily", "weekly", "biweekly", "monthly"] as const
export type PaymentSchedule = (typeof PAYMENT_SCHEDULES)[number]

export const SCHEDULE_LABELS: Record<PaymentSchedule, string> = {
  daily: "Harian, oleh petugas",
  weekly: "Mingguan, oleh bendahara",
  biweekly: "Dua mingguan, oleh bendahara",
  monthly: "Bulanan, oleh bendahara",
}

export type Product = {
  id: string
  sku: string
  name: string
  kind: ProductKind
  ownerType: OwnerType
  consignorId: string | null
  consignorName: string | null
  consignPrice: number | null
  salePrice: number
  paymentSchedule: PaymentSchedule | null
  isActive: boolean
}

export type ProductInput = {
  name: string
  kind: ProductKind | ""
  ownerType: OwnerType | ""
  consignorId: string
  consignPrice: number | null
  salePrice: number | null
  paymentSchedule: PaymentSchedule | ""
}

export type PriceChange = {
  id: number
  changedAt: string
  changedByName: string
  oldSalePrice: number | null
  newSalePrice: number
  oldConsignPrice: number | null
  newConsignPrice: number | null
}

/** Makanan harian dicatat lewat hitung sisa; selain itu per pembelian. */
export function usesLeftoverCount(kind: ProductKind): boolean {
  return kind === "food"
}

function isOneOf<T extends string>(list: readonly T[], value: string): value is T {
  return (list as readonly string[]).includes(value)
}

export const isProductKind = (v: string): v is ProductKind => isOneOf(PRODUCT_KINDS, v)
export const isOwnerType = (v: string): v is OwnerType => isOneOf(OWNER_TYPES, v)
export const isPaymentSchedule = (v: string): v is PaymentSchedule => isOneOf(PAYMENT_SCHEDULES, v)
