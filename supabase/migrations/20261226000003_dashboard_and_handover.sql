-- Pemilik proyek, 2026-12-26:
-- 1. Jadwal setor ke penitip ditambah dua mingguan dan bulanan
--    (dibayar bendahara, seperti mingguan).
-- 2. Tutup kas bisa langsung menyerahkan uang ke bendahara, supaya uang
--    tidak tertinggal di laci tanpa catatan.
-- 3. Ringkasan angka kas untuk dashboard halaman Kas dan Ringkasan.

alter type public.payment_schedule add value if not exists 'biweekly';
alter type public.payment_schedule add value if not exists 'monthly';

-- ---------------------------------------------------------------
-- Tutup kas + serah terima dalam satu langkah
-- ---------------------------------------------------------------

drop function public.close_cash(integer, text, date);

create function public.close_cash(
  p_counted integer,
  p_note text,
  p_date date default null,
  p_handover boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_date date := coalesce(p_date, public.school_today());
  v_expected integer;
  v_difference integer;
  v_closing_id uuid;
  v_entry uuid;
  v_opening integer := public.setting('opening_cash');
  v_handover integer := 0;
begin
  -- Ketua untuk tanggal mana pun; petugas terjadwal hanya untuk hari ini.
  if not (public.has_role('ketua')
          or (v_date = public.school_today() and public.is_on_shift(null))) then
    raise exception 'Tutup kas dilakukan ketua, atau petugas terjadwal untuk hari ini.' using errcode = '42501';
  end if;
  if v_date > public.school_today() then
    raise exception 'Tidak bisa menutup kas untuk tanggal yang belum lewat.' using errcode = 'P0001';
  end if;
  if public.is_day_closed(v_date) then
    raise exception 'Kas tanggal itu sudah ditutup.' using errcode = 'P0001';
  end if;
  if p_counted is null or p_counted < 0 then
    raise exception 'Isi jumlah uang di laci.' using errcode = 'P0001';
  end if;

  v_expected := public.drawer_balance_on(v_date);
  v_difference := p_counted - v_expected;
  if v_difference <> 0 and length(trim(coalesce(p_note, ''))) = 0 then
    raise exception 'Ada selisih %. Isi keterangan.', v_difference using errcode = 'P0001';
  end if;

  insert into public.cash_closings (closing_date, expected_amount, counted_amount, note, created_by)
  values (v_date, v_expected, p_counted, nullif(trim(coalesce(p_note, '')), ''), auth.uid())
  returning id into v_closing_id;

  v_entry := public.post_cash_difference(
    v_date, v_difference,
    format('Selisih tutup kas: %s', coalesce(nullif(trim(p_note), ''), '-'))
  );

  insert into public.cash_closing_differences (closing_id, expected_amount, difference, journal_entry_id, reason, created_by)
  values (v_closing_id, v_expected, v_difference, v_entry, 'Tutup kas', auth.uid());

  -- Uang di atas uang kembalian langsung dicatat sebagai serah terima,
  -- menunggu konfirmasi bendahara.
  if p_handover
     and p_counted > v_opening
     and not exists (select 1 from public.cash_handovers where handover_date = v_date) then
    v_handover := p_counted - v_opening;
    insert into public.cash_handovers (handover_date, amount, created_by)
    values (v_date, v_handover, auth.uid());
  end if;

  return jsonb_build_object(
    'closing_id', v_closing_id,
    'expected', v_expected,
    'difference', v_difference,
    'handover', v_handover,
    'stays_in_drawer', p_counted - v_handover
  );
end;
$$;

revoke execute on function public.close_cash(integer, text, date, boolean) from public, anon;
grant execute on function public.close_cash(integer, text, date, boolean) to authenticated;

-- ---------------------------------------------------------------
-- Angka dashboard kas
-- ---------------------------------------------------------------

create function public.cash_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_manager boolean := public.can_view_ledger();
  v_today date := public.school_today();
begin
  if not (v_manager or public.is_on_shift(null)) then
    raise exception 'Hanya petugas terjadwal dan pengelola.' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'today', v_today,
    'drawer', public.account_balance('1101'),
    'opening_cash', public.setting('opening_cash'),
    'today_closed', public.is_day_closed(v_today),
    'sales_today', (
      select coalesce(sum(l.debit - l.credit), 0)
      from public.journal_lines l join public.journal_entries e on e.id = l.entry_id
      where l.account_code = '1101' and e.source_type = 'sale' and e.entry_date = v_today),
    'sales_month', (
      select coalesce(sum(l.debit - l.credit), 0)
      from public.journal_lines l join public.journal_entries e on e.id = l.entry_id
      where l.account_code = '1101' and e.source_type = 'sale'
        and e.entry_date >= date_trunc('month', v_today)::date),
    'pending_handover', (
      select coalesce(sum(amount), 0) from public.cash_handovers where confirmed_at is null),
    'pending_handover_count', (
      select count(*) from public.cash_handovers where confirmed_at is null),
    -- Angka berikut hanya untuk pengelola.
    'treasurer', case when v_manager then public.account_balance('1102') end,
    'consignor_payable', case when v_manager then public.account_balance('2101') end,
    'unsettled_differences', case when v_manager then (
      select count(*) from public.cash_closing_status where not is_settled) end,
    'unsettled_difference_total', case when v_manager then (
      select coalesce(sum(difference), 0) from public.cash_closing_status where not is_settled) end
  );
end;
$$;

grant execute on function public.cash_overview() to authenticated;
