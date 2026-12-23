import { supabase } from "@/lib/supabase"
import { PRODUCT_COLUMNS, toProduct, type ProductRow } from "@/features/produk/api"
import type { Product } from "@/features/produk/types"

export type StockLine = {
  product: Product
  onHand: number
  /** Harga batch terlama yang masih ada stoknya. */
  currentSalePrice: number
  currentConsignPrice: number | null
}

type StockRow = {
  product_id: string
  on_hand: number
  current_sale_price: number
  current_consign_price: number | null
}

/** Produk aktif beserta stok dan harga yang berlaku sekarang. */
export async function listStock(): Promise<StockLine[]> {
  const [products, stock] = await Promise.all([
    supabase
      .from("products")
      .select(PRODUCT_COLUMNS)
      .eq("is_active", true)
      .order("sku")
      .returns<ProductRow[]>(),
    supabase
      .from("product_stock")
      .select("product_id, on_hand, current_sale_price, current_consign_price")
      .returns<StockRow[]>(),
  ])
  if (products.error) throw products.error
  if (stock.error) throw stock.error

  const byProduct = new Map(stock.data.map((s) => [s.product_id, s]))
  return products.data.map((row) => {
    const product = toProduct(row)
    const s = byProduct.get(product.id)
    return {
      product,
      onHand: s?.on_hand ?? 0,
      currentSalePrice: s?.current_sale_price ?? product.salePrice,
      currentConsignPrice: s?.current_consign_price ?? product.consignPrice,
    }
  })
}

export async function recordConsignmentReceipt(productId: string, quantity: number): Promise<void> {
  const { error } = await supabase.rpc("record_consignment_receipt", {
    p_product_id: productId,
    p_quantity: quantity,
  })
  if (error) throw error
}

export type ReceiptEntry = {
  id: number
  productName: string
  sku: string
  quantity: number
  createdAt: string
  createdById: string
}

/** Barang masuk pada tanggal itu. */
export async function listReceipts(onDate: string): Promise<ReceiptEntry[]> {
  const { data, error } = await supabase
    .from("stock_movements")
    .select("id, quantity, created_at, created_by, product:products(name, sku)")
    .eq("movement_type", "received")
    .eq("movement_date", onDate)
    .order("created_at", { ascending: false })
    .returns<
      {
        id: number
        quantity: number
        created_at: string
        created_by: string
        product: { name: string; sku: string } | null
      }[]
    >()
  if (error) throw error
  return data.map((r) => ({
    id: r.id,
    productName: r.product?.name ?? "Produk",
    sku: r.product?.sku ?? "",
    quantity: r.quantity,
    createdAt: r.created_at,
    createdById: r.created_by,
  }))
}

export type StockOutType = "lost" | "damaged" | "returned"

export const STOCK_OUT_LABELS: Record<StockOutType, string> = {
  lost: "Hilang",
  damaged: "Rusak",
  returned: "Ditarik penitip",
}

export async function recordStockOut(
  productId: string,
  type: StockOutType,
  quantity: number,
  reason: string,
): Promise<void> {
  const { error } = await supabase.rpc("record_stock_out", {
    p_product_id: productId,
    p_type: type,
    p_quantity: quantity,
    p_reason: reason,
  })
  if (error) throw error
}

export type StockCountItem = { productId: string; counted: number; reason: string }

export async function recordStockCount(items: StockCountItem[]): Promise<{ changed: number }> {
  const { data, error } = await supabase.rpc("record_stock_count", {
    p_items: items.map((i) => ({ product_id: i.productId, counted: i.counted, reason: i.reason })),
  })
  if (error) throw error
  return data as { changed: number }
}
