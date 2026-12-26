-- Menghapus SEMUA data transaksi, produk, penitip, jadwal, dan jurnal.
-- Yang TIDAK dihapus: akun guru (profiles, user_roles), daftar akun
-- buku besar (accounts), dan pengaturan (settings).
-- Jalankan di Supabase SQL Editor dengan peran postgres.
-- Tidak bisa dibatalkan. Pakai hanya sebelum data asli diisi.

begin;

truncate table
  public.fee_payments,
  public.shift_fees,
  public.service_expenses,
  public.stock_purchases,
  public.cash_handovers,
  public.consignor_payments,
  public.receipt_voids,
  public.sale_voids,
  public.cash_difference_resolutions,
  public.cash_closing_differences,
  public.cash_closings,
  public.leftover_count_lines,
  public.leftover_counts,
  public.sale_lines,
  public.sales,
  public.journal_lines,
  public.journal_entries,
  public.stock_movements,
  public.stock_batches,
  public.product_price_history,
  public.products,
  public.consignor_history,
  public.consignors,
  public.shift_history,
  public.shifts
restart identity;

-- SKU mulai lagi dari 001.
alter sequence public.sku_food_seq restart with 1;
alter sequence public.sku_drink_seq restart with 1;
alter sequence public.sku_stationery_seq restart with 1;
alter sequence public.sku_service_seq restart with 1;

commit;

-- Cek: semua harus 0.
select
  (select count(*) from public.products) as produk,
  (select count(*) from public.consignors) as penitip,
  (select count(*) from public.journal_entries) as jurnal,
  (select count(*) from public.cash_closings) as tutup_kas,
  (select count(*) from public.profiles) as akun_guru_tetap_ada;
