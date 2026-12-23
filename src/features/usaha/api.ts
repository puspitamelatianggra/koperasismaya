import { supabase } from "@/lib/supabase"

export type BusinessSummary = {
  goodsSales: number
  cogs: number
  grossProfit: number
  serviceIncome: number
  serviceCosts: number
  goodsLosses: number
  inventoryValue: number
}

export async function getBusinessSummary(from?: string, to?: string): Promise<BusinessSummary> {
  const { data, error } = await supabase.rpc("business_summary", { p_from: from ?? null, p_to: to ?? null })
  if (error) throw error
  const d = data as Record<string, number>
  return {
    goodsSales: Number(d.goods_sales),
    cogs: Number(d.cogs),
    grossProfit: Number(d.gross_profit),
    serviceIncome: Number(d.service_income),
    serviceCosts: Number(d.service_costs),
    goodsLosses: Number(d.goods_losses),
    inventoryValue: Number(d.inventory_value),
  }
}

export type InventoryLine = { productId: string; productName: string; remaining: number; value: number }

/** Persediaan barang koperasi per produk, dinilai dengan harga beli batch. */
export async function listInventory(): Promise<InventoryLine[]> {
  const { data, error } = await supabase
    .from("stock_batches")
    .select("product_id, remaining, purchase_price, product:products(name)")
    .not("purchase_price", "is", null)
    .gt("remaining", 0)
    .returns<{ product_id: string; remaining: number; purchase_price: number; product: { name: string } | null }[]>()
  if (error) throw error
  const byProduct = new Map<string, InventoryLine>()
  for (const b of data) {
    const line = byProduct.get(b.product_id) ?? {
      productId: b.product_id,
      productName: b.product?.name ?? "Produk",
      remaining: 0,
      value: 0,
    }
    line.remaining += b.remaining
    line.value += b.remaining * b.purchase_price
    byProduct.set(b.product_id, line)
  }
  return [...byProduct.values()].sort((a, b) => a.productName.localeCompare(b.productName))
}

export async function recordStockPurchase(
  productId: string,
  quantity: number,
  unitPrice: number,
  receiptPath: string | null,
  note: string,
): Promise<{ total: number }> {
  const { data, error } = await supabase.rpc("record_stock_purchase", {
    p_product_id: productId,
    p_quantity: quantity,
    p_unit_price: unitPrice,
    p_receipt_path: receiptPath,
    p_note: note,
  })
  if (error) throw error
  return { total: (data as { total: number }).total }
}

export async function recordServiceExpense(description: string, amount: number, receiptPath: string | null): Promise<void> {
  const { error } = await supabase.rpc("record_service_expense", {
    p_description: description,
    p_amount: amount,
    p_receipt_path: receiptPath,
  })
  if (error) throw error
}
