-- Unit 15: fee petugas.
-- Fee bernilai tetap per hari jaga, dihitung setelah tutup kas selesai.
-- Hari jaga selesai = hari yang kasnya ditutup. Fee untuk petugas yang
-- menutup kas, sebesar nominal pengaturan saat itu.
--   Saat tutup kas: Beban fee petugas (D) / Utang fee petugas (K).
--   Saat dibayar:   Utang fee petugas (D) / Kas bendahara (K).

insert into public.settings (key, value, label) values
  ('shift_fee', 0, 'Fee petugas per hari jaga')
on conflict (key) do nothing;

create table public.shift_fees (
  id bigint generated always as identity primary key,
  closing_id uuid not null unique references public.cash_closings (id),
  user_id uuid not null references public.profiles (id),
  fee_date date not null,
  amount integer not null check (amount >= 0),
  journal_entry_id uuid references public.journal_entries (id),
  created_at timestamptz not null default now()
);

create index shift_fees_user_idx on public.shift_fees (user_id, fee_date);

create table public.fee_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id),
  amount integer not null check (amount > 0),
  journal_entry_id uuid not null references public.journal_entries (id),
  payment_date date not null default public.school_today(),
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id)
);

alter table public.shift_fees enable row level security;
alter table public.fee_payments enable row level security;

create trigger shift_fees_immutable before update or delete on public.shift_fees
for each row execute function public.journal_block_changes();
create trigger fee_payments_immutable before update or delete on public.fee_payments
for each row execute function public.journal_block_changes();

-- Petugas melihat fee-nya sendiri; pengelola dan pimpinan melihat semua.
create policy "shift_fees: baca" on public.shift_fees for select to authenticated
using (public.can_view_ledger() or user_id = auth.uid());
create policy "fee_payments: baca" on public.fee_payments for select to authenticated
using (public.can_view_ledger() or user_id = auth.uid());

revoke all on public.shift_fees, public.fee_payments from anon;
revoke insert, update, delete, truncate on public.shift_fees, public.fee_payments from authenticated;

create function public.accrue_shift_fee()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_amount integer := coalesce(public.setting('shift_fee'), 0);
  v_entry uuid;
begin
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
  values (new.id, new.created_by, new.closing_date, v_amount, v_entry);
  return null;
end;
$$;

create trigger cash_closings_accrue_fee
after insert on public.cash_closings
for each row execute function public.accrue_shift_fee();

/** Ringkasan fee per petugas: bulan ini dan sisa yang belum dibayar. */
create function public.fee_summary(p_month date default null)
returns table (
  user_id uuid,
  full_name text,
  days integer,
  month_amount integer,
  total_accrued integer,
  total_paid integer,
  outstanding integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_start date := date_trunc('month', coalesce(p_month, public.school_today()))::date;
  v_end date := (date_trunc('month', coalesce(p_month, public.school_today())) + interval '1 month - 1 day')::date;
  v_manager boolean := public.can_view_ledger();
begin
  return query
  with acc as (
    select f.user_id,
           count(*) filter (where f.fee_date between v_start and v_end)::integer as days,
           coalesce(sum(f.amount) filter (where f.fee_date between v_start and v_end), 0)::integer as month_amount,
           coalesce(sum(f.amount), 0)::integer as total_accrued
    from public.shift_fees f group by f.user_id
  ), paid as (
    select p.user_id, coalesce(sum(p.amount), 0)::integer as total_paid
    from public.fee_payments p group by p.user_id
  )
  select acc.user_id, pr.full_name, acc.days, acc.month_amount, acc.total_accrued,
         coalesce(paid.total_paid, 0), (acc.total_accrued - coalesce(paid.total_paid, 0))::integer
  from acc
  join public.profiles pr on pr.id = acc.user_id
  left join paid on paid.user_id = acc.user_id
  where v_manager or acc.user_id = auth.uid()
  order by pr.full_name;
end;
$$;

grant execute on function public.fee_summary(date) to authenticated;

/** Bendahara membayar seluruh sisa fee seorang petugas. */
create function public.pay_shift_fees(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_amount integer;
  v_name text;
  v_entry uuid;
  v_id uuid := gen_random_uuid();
begin
  if not public.has_role('bendahara') then
    raise exception 'Fee dibayar bendahara.' using errcode = '42501';
  end if;

  select full_name into v_name from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'Guru tidak ditemukan.' using errcode = 'P0001';
  end if;

  v_amount := coalesce((select sum(amount) from public.shift_fees where user_id = p_user_id), 0)
            - coalesce((select sum(amount) from public.fee_payments where user_id = p_user_id), 0);
  if v_amount <= 0 then
    raise exception 'Tidak ada fee % yang perlu dibayar.', v_name using errcode = 'P0001';
  end if;
  if public.account_balance('1102') < v_amount then
    raise exception 'Kas bendahara tidak cukup.' using errcode = 'P0001';
  end if;

  v_entry := public.post_journal(
    public.school_today(), 'Bayar fee petugas ' || v_name, 'fee_payment', v_id,
    jsonb_build_array(
      jsonb_build_object('account', '2102', 'debit', v_amount),
      jsonb_build_object('account', '1102', 'credit', v_amount)
    )
  );

  insert into public.fee_payments (id, user_id, amount, journal_entry_id, created_by)
  values (v_id, p_user_id, v_amount, v_entry, auth.uid());

  return jsonb_build_object('payment_id', v_id, 'amount', v_amount);
end;
$$;

revoke execute on function public.pay_shift_fees(uuid) from public, anon;
grant execute on function public.pay_shift_fees(uuid) to authenticated;
