export const AFFILIATIONS = ["teacher", "staff", "external"] as const

export type Affiliation = (typeof AFFILIATIONS)[number]

export const AFFILIATION_LABELS: Record<Affiliation, string> = {
  teacher: "Guru",
  staff: "Staf",
  external: "Luar sekolah",
}

export type Consignor = {
  id: string
  name: string
  phone: string | null
  affiliation: Affiliation
  paymentAccount: string | null
  notes: string | null
  isActive: boolean
  updatedAt: string
}

/** Isian form. String kosong berarti tidak diisi. */
export type ConsignorInput = {
  name: string
  phone: string
  affiliation: Affiliation | ""
  paymentAccount: string
  notes: string
}

export type ConsignorChange = {
  id: number
  action: "insert" | "update"
  changedAt: string
  changedByName: string
  changedFields: string[]
}

export const FIELD_LABELS: Record<string, string> = {
  name: "nama",
  phone: "nomor HP",
  affiliation: "asal",
  payment_account: "rekening/e-wallet",
  notes: "catatan",
  is_active: "status aktif",
}

export function isAffiliation(value: string): value is Affiliation {
  return (AFFILIATIONS as readonly string[]).includes(value)
}
