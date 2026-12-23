/**
 * Semua tabel yang diekspor. Tambahkan tabel baru di sini setiap kali
 * migrasi membuat tabel baru.
 */
export const EXPORT_TABLES = [
  "profiles",
  "user_roles",
  "settings",
  "consignors",
  "consignor_history",
  "products",
  "product_price_history",
  "shifts",
  "shift_history",
  "stock_batches",
  "stock_movements",
  "accounts",
  "journal_entries",
  "journal_lines",
  "sales",
  "sale_lines",
  "leftover_counts",
  "leftover_count_lines",
  "cash_closings",
  "cash_closing_differences",
  "cash_difference_resolutions",
  "sale_voids",
  "receipt_voids",
  "consignor_payments",
  "cash_handovers",
  "stock_purchases",
  "service_expenses",
] as const
