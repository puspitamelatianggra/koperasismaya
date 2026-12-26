-- Rincian uang di laci untuk layar tutup kas (pemilik proyek, 2026-12-26):
--   uang di laci pagi + penjualan - disetor ke penitip (+/- lain-lain)
--   = seharusnya di laci.
-- Semua angka dari jurnal akun Kas laci (1101) tanggal itu.

create or replace function public.cash_closing_preview(p_date date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_date date := coalesce(p_date, public.school_today());
  v_opening bigint;
  v_sales bigint;
  v_paid bigint;
  v_expected bigint;
begin
  if not (public.is_on_shift(null) or public.can_view_ledger()) then
    raise exception 'Hanya petugas terjadwal dan pengelola.' using errcode = '42501';
  end if;

  -- Saldo laci sebelum tanggal itu (uang kembalian yang ada di pagi hari).
  select coalesce(sum(l.debit - l.credit), 0) into v_opening
  from public.journal_lines l join public.journal_entries e on e.id = l.entry_id
  where l.account_code = '1101' and e.entry_date < v_date;

  -- Uang masuk laci dari penjualan tanggal itu (setelah koreksi).
  select coalesce(sum(l.debit - l.credit), 0) into v_sales
  from public.journal_lines l join public.journal_entries e on e.id = l.entry_id
  where l.account_code = '1101' and e.entry_date = v_date and e.source_type = 'sale';

  -- Uang keluar laci untuk penitip tanggal itu.
  select coalesce(sum(l.credit - l.debit), 0) into v_paid
  from public.journal_lines l join public.journal_entries e on e.id = l.entry_id
  where l.account_code = '1101' and e.entry_date = v_date and e.source_type = 'consignor_payment';

  v_expected := public.drawer_balance_on(v_date);

  return jsonb_build_object(
    'date', v_date,
    'opening_cash', public.setting('opening_cash'),
    'opening_balance', v_opening,
    'sales_today', v_sales,
    'paid_to_consignors', v_paid,
    'other', v_expected - v_opening - v_sales + v_paid,
    'expected', v_expected,
    'closed', public.is_day_closed(v_date)
  );
end;
$$;
