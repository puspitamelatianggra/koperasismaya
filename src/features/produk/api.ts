import { supabase } from "@/lib/supabase"
import {
  isOwnerType,
  isPaymentSchedule,
  isProductKind,
  type PriceChange,
  type Product,
} from "./types"
import type { CleanProduct } from "./validation"

const COLUMNS =
  "id, sku, name, kind, owner_type, consignor_id, consign_price, sale_price, payment_schedule, is_active, consignor:consignor_names(name)"

type ProductRow = {
  id: string
  sku: string
  name: string
  kind: string
  owner_type: string
  consignor_id: string | null
  consign_price: number | null
  sale_price: number
  payment_schedule: string | null
  is_active: boolean
  consignor: { name: string } | null
}

export function toProduct(row: ProductRow): Product {
  if (!isProductKind(row.kind) || !isOwnerType(row.owner_type)) {
    throw new Error(`Data produk ${row.sku} tidak dikenal.`)
  }
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    kind: row.kind,
    ownerType: row.owner_type,
    consignorId: row.consignor_id,
    consignorName: row.consignor?.name ?? null,
    consignPrice: row.consign_price,
    salePrice: row.sale_price,
    paymentSchedule:
      row.payment_schedule && isPaymentSchedule(row.payment_schedule) ? row.payment_schedule : null,
    isActive: row.is_active,
  }
}

export const PRODUCT_COLUMNS = COLUMNS
export type { ProductRow }

export async function listProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select(COLUMNS)
    .order("is_active", { ascending: false })
    .order("sku")
    .returns<ProductRow[]>()
  if (error) throw error
  return data.map(toProduct)
}

export async function createProduct(input: CleanProduct): Promise<Product> {
  const { data, error } = await supabase
    .from("products")
    .insert(input)
    .select(COLUMNS)
    .returns<ProductRow[]>()
    .single()
  if (error) throw error
  return toProduct(data)
}

/** Hanya nama dan harga yang bisa diubah. */
export async function updateProduct(
  id: string,
  input: Pick<CleanProduct, "name" | "sale_price" | "consign_price" | "payment_schedule">,
): Promise<Product> {
  const { data, error } = await supabase
    .from("products")
    .update(input)
    .eq("id", id)
    .select(COLUMNS)
    .returns<ProductRow[]>()
    .single()
  if (error) throw error
  return toProduct(data)
}

export async function setProductActive(id: string, isActive: boolean): Promise<Product> {
  const { data, error } = await supabase
    .from("products")
    .update({ is_active: isActive })
    .eq("id", id)
    .select(COLUMNS)
    .returns<ProductRow[]>()
    .single()
  if (error) throw error
  return toProduct(data)
}

export type ConsignorOption = { id: string; name: string }

export async function listActiveConsignorOptions(): Promise<ConsignorOption[]> {
  const { data, error } = await supabase
    .from("consignor_names")
    .select("id, name")
    .eq("is_active", true)
    .order("name")
    .returns<ConsignorOption[]>()
  if (error) throw error
  return data
}

type PriceRow = {
  id: number
  changed_at: string
  old_sale_price: number | null
  new_sale_price: number
  old_consign_price: number | null
  new_consign_price: number | null
  changer: { full_name: string } | null
}

export async function listPriceHistory(productId: string): Promise<PriceChange[]> {
  const { data, error } = await supabase
    .from("product_price_history")
    .select(
      "id, changed_at, old_sale_price, new_sale_price, old_consign_price, new_consign_price, changer:profiles(full_name)",
    )
    .eq("product_id", productId)
    .order("changed_at", { ascending: false })
    .returns<PriceRow[]>()
  if (error) throw error
  return data.map((r) => ({
    id: r.id,
    changedAt: r.changed_at,
    changedByName: r.changer?.full_name ?? "Pengelola",
    oldSalePrice: r.old_sale_price,
    newSalePrice: r.new_sale_price,
    oldConsignPrice: r.old_consign_price,
    newConsignPrice: r.new_consign_price,
  }))
}
