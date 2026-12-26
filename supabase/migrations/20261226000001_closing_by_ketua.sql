-- Tutup kas oleh ketua atau petugas (ditetapkan pemilik proyek, 2026-12-26).
-- Petugas terjadwal tetap satu-satunya yang mencatat, kapan saja pada
-- hari jaganya (termasuk malam hari). Tutup kas dan serah terima boleh
-- oleh petugas terjadwal (hari ini) atau ketua (tanggal yang dipilih,
-- termasuk tanggal lalu yang belum ditutup).
-- Fee hari jaga untuk petugas utama di jadwal tanggal itu.

-- ---------------------------------------------------------------
-- Tutup kas: ketua, dengan tanggal
-- ---------------------------------------------------------------

drop function public.close_cash(integer, text);

/** Saldo kas laci sampai akhir tanggal itu. */
create function public.drawer_balance_on(p_date date)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(l.debit - l.credit), 0)::bigint
  from public.journal_lines l
  join public.journal_entries e on e.id = l.entry_id
  where l.account_code = '1101' and e.entry_date <= p_date;
$$;

revoke execute on function public.drawer_balance_on(date) from public, anon, authenticated;

create function public.close_cash(p_counted integer, p_note text, p_date date default null)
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

  return jsonb_build_object('closing_id', v_closing_id, 'expected', v_expected, 'difference', v_difference);
end;
$$;

revoke execute on function public.close_cash(integer, text, date) from public, anon;
grant execute on function public.close_cash(integer, text, date) to authenticated;

/** Pratinjau tutup kas untuk tanggal itu (ketua dan pengelola). */
create or replace function public.cash_closing_preview(p_date date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_date date := coalesce(p_date, public.school_today());
  v_sales integer;
begin
  if not (public.is_on_shift(null) or public.can_view_ledger()) then
    raise exception 'Hanya petugas terjadwal dan pengelola.' using errcode = '42501';
  end if;
  select coalesce(sum(total_amount), 0) into v_sales
  from public.sales s
  where s.sale_date = v_date
    and not exists (select 1 from public.sale_voids v where v.sale_id = s.id);

  return jsonb_build_object(
    'date', v_date,
    'opening_cash', public.setting('opening_cash'),
    'sales_today', v_sales,
    'expected', public.drawer_balance_on(v_date),
    'closed', public.is_day_closed(v_date)
  );
end;
$$;

drop function if exists public.cash_closing_preview();
grant execute on function public.cash_closing_preview(date) to authenticated;

-- ---------------------------------------------------------------
-- Serah terima: dicatat ketua (atau petugas terjadwal), tanggal dipilih
-- ---------------------------------------------------------------

drop function public.record_handover();

create or replace function public.handover_preview(p_date date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_date date := coalesce(p_date, public.school_today());
  v_drawer integer := public.account_balance('1101');
  v_opening integer := public.setting('opening_cash');
begin
  if not (public.is_on_shift(null) or public.can_view_ledger()) then
    raise exception 'Hanya petugas terjadwal dan pengelola.' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'date', v_date,
    'drawer', v_drawer,
    'opening_cash', v_opening,
    'amount', greatest(v_drawer - v_opening, 0),
    'closed', public.is_day_closed(v_date),
    'already', exists (select 1 from public.cash_handovers where handover_date = v_date)
  );
end;
$$;

drop function if exists public.handover_preview();
grant execute on function public.handover_preview(date) to authenticated;

create function public.record_handover(p_date date default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_date date := coalesce(p_date, public.school_today());
  v_amount integer;
  v_id uuid;
begin
  if not (public.has_role('ketua') or public.is_on_shift(null)) then
    raise exception 'Serah terima dicatat ketua atau petugas terjadwal.' using errcode = '42501';
  end if;
  if not public.is_day_closed(v_date) then
    raise exception 'Kas tanggal itu belum ditutup ketua.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.cash_handovers where handover_date = v_date) then
    raise exception 'Serah terima tanggal itu sudah dicatat.' using errcode = 'P0001';
  end if;

  v_amount := public.account_balance('1101') - public.setting('opening_cash');
  if v_amount <= 0 then
    raise exception 'Tidak ada uang yang perlu diserahkan. Uang di laci tidak lebih dari uang kembalian.'
      using errcode = 'P0001';
  end if;

  insert into public.cash_handovers (handover_date, amount, created_by)
  values (v_date, v_amount, auth.uid()) returning id into v_id;
  return jsonb_build_object('handover_id', v_id, 'amount', v_amount);
end;
$$;

revoke execute on function public.record_handover(date) from public, anon;
grant execute on function public.record_handover(date) to authenticated;

-- ---------------------------------------------------------------
-- Fee: untuk petugas utama di jadwal tanggal itu
-- ---------------------------------------------------------------

create or replace function public.accrue_shift_fee()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_amount integer := coalesce(public.setting('shift_fee'), 0);
  v_user uuid;
  v_entry uuid;
begin
  select main_user_id into v_user from public.shifts where shift_date = new.closing_date;
  if v_user is null then
    -- Tidak ada jadwal tanggal itu: tidak ada fee.
    return null;
  end if;

  if v_amount > 0 then
    v_entry := public.post_journal(
      new.closing_date, 'Fee hari jaga', 'shift_fee', new.id,
      jsonb_build_array(
        jsonb_build_object('account', '5201', 'debit', v_amount),
        jsonb_build_object('account', '2102', 'credit', v_amount)
      )
    );
  end if;
  insert into public.shift_fees (closing_id, user_id, fee_date, amount, journal_entry_id)
  values (new.id, v_user, new.closing_date, v_amount, v_entry);
  return null;
end;
$$;
