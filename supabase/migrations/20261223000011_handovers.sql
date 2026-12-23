-- Unit 12: serah terima ke bendahara.
-- Setelah tutup kas (dan bayar penitip harian), uang di atas uang
-- kembalian diserahkan ke bendahara. Jumlah = saldo Kas laci - uang
-- kembalian. Petugas mencatat serah terima, bendahara mengonfirmasi.
-- Jurnal dibuat saat dikonfirmasi: Kas bendahara (D) / Kas laci (K).

create table public.cash_handovers (
  id uuid primary key default gen_random_uuid(),
  handover_date date not null unique default public.school_today(),
  amount integer not null check (amount > 0),
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id),
  confirmed_at timestamptz,
  confirmed_by uuid references public.profiles (id),
  journal_entry_id uuid references public.journal_entries (id)
);

alter table public.cash_handovers enable row level security;

-- Tidak bisa diubah, kecuali mengisi konfirmasi sekali.
create function public.cash_handovers_guard()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE'
    and old.confirmed_at is null
    and new.confirmed_at is not null
    and (to_jsonb(new) - 'confirmed_at' - 'confirmed_by' - 'journal_entry_id')
      = (to_jsonb(old) - 'confirmed_at' - 'confirmed_by' - 'journal_entry_id') then
    return new;
  end if;
  raise exception 'Serah terima tidak bisa diubah atau dihapus.' using errcode = 'P0001';
end;
$$;

create trigger cash_handovers_immutable before update or delete on public.cash_handovers
for each row execute function public.cash_handovers_guard();

create policy "cash_handovers: baca" on public.cash_handovers for select to authenticated
using (public.can_view_ledger() or public.has_role('petugas'));

revoke all on public.cash_handovers from anon;
revoke insert, update, delete, truncate on public.cash_handovers from authenticated;

/** Jumlah yang harus diserahkan sekarang. */
create function public.handover_preview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_drawer integer := public.account_balance('1101');
  v_opening integer := public.setting('opening_cash');
begin
  if not (public.is_on_shift(null) or public.can_view_ledger()) then
    raise exception 'Hanya petugas terjadwal dan pengelola.' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'drawer', v_drawer,
    'opening_cash', v_opening,
    'amount', greatest(v_drawer - v_opening, 0),
    'closed', public.is_day_closed(null),
    'already', exists (select 1 from public.cash_handovers where handover_date = public.school_today())
  );
end;
$$;

grant execute on function public.handover_preview() to authenticated;

/** Petugas mencatat serah terima setelah tutup kas. */
create function public.record_handover()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_amount integer;
  v_id uuid;
begin
  if not public.is_on_shift(null) then
    raise exception 'Serah terima dicatat petugas terjadwal hari ini.' using errcode = '42501';
  end if;
  if not public.is_day_closed(null) then
    raise exception 'Tutup kas dulu sebelum serah terima.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.cash_handovers where handover_date = public.school_today()) then
    raise exception 'Serah terima hari ini sudah dicatat.' using errcode = 'P0001';
  end if;

  v_amount := public.account_balance('1101') - public.setting('opening_cash');
  if v_amount <= 0 then
    raise exception 'Tidak ada uang yang perlu diserahkan. Uang di laci tidak lebih dari uang kembalian.'
      using errcode = 'P0001';
  end if;

  insert into public.cash_handovers (amount, created_by) values (v_amount, auth.uid()) returning id into v_id;
  return jsonb_build_object('handover_id', v_id, 'amount', v_amount);
end;
$$;

revoke execute on function public.record_handover() from public, anon;
grant execute on function public.record_handover() to authenticated;

/** Bendahara mengonfirmasi uang sudah diterima. */
create function public.confirm_handover(p_handover_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_handover public.cash_handovers;
  v_entry uuid;
begin
  if not public.has_role('bendahara') then
    raise exception 'Hanya bendahara yang mengonfirmasi serah terima.' using errcode = '42501';
  end if;

  select * into v_handover from public.cash_handovers where id = p_handover_id for update;
  if not found then
    raise exception 'Serah terima tidak ditemukan.' using errcode = 'P0001';
  end if;
  if v_handover.confirmed_at is not null then
    raise exception 'Serah terima ini sudah dikonfirmasi.' using errcode = 'P0001';
  end if;

  v_entry := public.post_journal(
    v_handover.handover_date,
    'Serah terima uang ke bendahara',
    'handover', v_handover.id,
    jsonb_build_array(
      jsonb_build_object('account', '1102', 'debit', v_handover.amount),
      jsonb_build_object('account', '1101', 'credit', v_handover.amount)
    )
  );

  update public.cash_handovers
  set confirmed_at = now(), confirmed_by = auth.uid(), journal_entry_id = v_entry
  where id = p_handover_id;
end;
$$;

revoke execute on function public.confirm_handover(uuid) from public, anon;
grant execute on function public.confirm_handover(uuid) to authenticated;
