import { supabase } from "@/lib/supabase"

export type SaleItem = { productId: string; quantity: number }

/** Total resmi dihitung database dari harga batch. */
export async function recordSale(items: SaleItem[]): Promise<{ saleId: string; total: number }> {
  const { data, error } = await supabase.rpc("record_sale", {
    p_items: items.map((i) => ({ product_id: i.productId, quantity: i.quantity })),
  })
  if (error) throw error
  const result = data as { sale_id: string; total: number }
  return { saleId: result.sale_id, total: result.total }
}

export type SaleSummary = {
  id: string
  saleMethod: "per_purchase" | "leftover_count"
  total: number
  createdAt: string
  createdBy: string
  lines: { productName: string; quantity: number; unitPrice: number }[]
}

export async function listSales(onDate: string): Promise<SaleSummary[]> {
  const { data, error } = await supabase
    .from("sales")
    .select(
      "id, sale_method, total_amount, created_at, created_by, lines:sale_lines(quantity, unit_price, product:products(name))",
    )
    .eq("sale_date", onDate)
    .order("created_at", { ascending: false })
    .returns<
      {
        id: string
        sale_method: "per_purchase" | "leftover_count"
        total_amount: number
        created_at: string
        created_by: string
        lines: { quantity: number; unit_price: number; product: { name: string } | null }[]
      }[]
    >()
  if (error) throw error
  return data.map((s) => ({
    id: s.id,
    saleMethod: s.sale_method,
    total: s.total_amount,
    createdAt: s.created_at,
    createdBy: s.created_by,
    lines: s.lines.map((l) => ({
      productName: l.product?.name ?? "Produk",
      quantity: l.quantity,
      unitPrice: l.unit_price,
    })),
  }))
}
