-- Unit 11: bayar penitip.
-- Utang ke penitip per jadwal bayar (harian/mingguan) dihitung dari:
--   + harga setor x jumlah terjual (penjualan yang tidak dibatalkan)
--   + harga setor x titipan hilang
--   - pembayaran
-- Jumlah bayar selalu = sisa utang saat itu, dihitung database. Karena
-- itu utang yang sama tidak bisa dibayar dua kali.
--   Harian (makanan): petugas terjadwal, dari Kas laci.
--   Mingguan (barang awet): bendahara, dari Kas bendahara.
-- Jurnal: Utang penitip (D) / Kas laci atau Kas bendahara (K).

create table public.consignor_payments (
  id uuid primary key default gen_random_uuid(),
  consignor_id uuid not null references public.consignors (id),
  payment_schedule public.payment_schedule not null,
  amount integer not null check (amount > 0),
  paid_from text not null check (paid_from in ('drawer', 'treasurer')),
  payment_date date not null default public.school_today(),
  proof_path text,
  note text,
  journal_entry_id uuid not null references public.journal_entries (id),
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id)
);

create index consignor_payments_consignor_idx on public.consignor_payments (consignor_id, payment_schedule);
create index consignor_payments_date_idx on public.consignor_payments (payment_date);

alter table public.consignor_payments enable row level security;

create trigger consignor_payments_immutable before update or delete on public.consignor_payments
for each row execute function public.journal_block_changes();

create policy "consignor_payments: baca" on public.consignor_payments for select to authenticated
using (public.can_view_ledger() or created_by = auth.uid()
       or (public.has_role('petugas') and payment_date = public.school_today()));

revoke all on public.consignor_payments from anon;
revoke insert, update, delete, truncate on public.consignor_payments from authenticated;

/** Semua kewajiban ke penitip, per baris asal. */
create view public.consignor_obligations
with (security_invoker = false)
as
select
  p.consignor_id,
  p.payment_schedule,
  sl.consign_price * sl.quantity as amount,
  s.sale_date as obligation_date,
  'sale'::text as source
from public.sale_lines sl
join public.sales s on s.id = sl.sale_id
join public.products p on p.id = sl.product_id
where sl.consign_price is not null
  and not exists (select 1 from public.sale_voids v where v.sale_id = s.id)
union all
select
  p.consignor_id,
  p.payment_schedule,
  -m.quantity * b.consign_price as amount,
  m.movement_date as obligation_date,
  'lost'::text as source
from public.stock_movements m
join public.stock_batches b on b.id = m.batch_id
join public.products p on p.id = m.product_id
where m.movement_type = 'lost' and p.owner_type = 'consignor';

revoke all on public.consignor_obligations from anon, authenticated;

/** Sisa utang ke satu penitip untuk satu jadwal. */
create function public.consignor_outstanding(p_consignor_id uuid, p_schedule public.payment_schedule)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select (
    coalesce((select sum(amount) from public.consignor_obligations
              where consignor_id = p_consignor_id and payment_schedule = p_schedule), 0)
    - coalesce((select sum(amount) from public.consignor_payments
                where consignor_id = p_consignor_id and payment_schedule = p_schedule), 0)
  )::integer;
$$;

revoke execute on function public.consignor_outstanding(uuid, public.payment_schedule) from public, anon, authenticated;

/**
 * Daftar utang penitip. Petugas terjadwal hanya melihat utang harian;
 * pengelola melihat semua.
 */
create function public.list_consignor_payables()
returns table (
  consignor_id uuid,
  consignor_name text,
  payment_schedule public.payment_schedule,
  owed integer,
  paid integer,
  outstanding integer,
  last_paid_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_manager boolean := public.can_view_ledger();
begin
  if not (v_manager or public.is_on_shift(null)) then
    raise exception 'Hanya petugas terjadwal dan pengelola.' using errcode = '42501';
  end if;

  return query
  with o as (
    select co.consignor_id, co.payment_schedule, sum(co.amount)::integer as owed
    from public.consignor_obligations co group by 1, 2
  ), pay as (
    select cp.consignor_id, cp.payment_schedule, sum(cp.amount)::integer as paid, max(cp.created_at) as last_paid_at
    from public.consignor_payments cp group by 1, 2
  )
  select c.id, c.name, o.payment_schedule, o.owed, coalesce(pay.paid, 0),
         (o.owed - coalesce(pay.paid, 0))::integer, pay.last_paid_at
  from o
  join public.consignors c on c.id = o.consignor_id
  left join pay on pay.consignor_id = o.consignor_id and pay.payment_schedule = o.payment_schedule
  where v_manager or o.payment_schedule = 'daily'
  order by c.name, o.payment_schedule;
end;
$$;

grant execute on function public.list_consignor_payables() to authenticated;

/** Membayar seluruh sisa utang ke satu penitip untuk satu jadwal. */
create function public.pay_consignor(
  p_consignor_id uuid,
  p_schedule public.payment_schedule,
  p_proof_path text default null,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_consignor public.consignors;
  v_amount integer;
  v_from text;
  v_cash_account text;
  v_entry uuid;
  v_payment_id uuid := gen_random_uuid();
begin
  if p_schedule = 'daily' then
    if not public.is_on_shift(null) then
      raise exception 'Pembayaran harian oleh petugas terjadwal hari ini.' using errcode = '42501';
    end if;
    v_from := 'drawer';
    v_cash_account := '1101';
  else
    if not public.has_role('bendahara') then
      raise exception 'Pembayaran mingguan oleh bendahara.' using errcode = '42501';
    end if;
    v_from := 'treasurer';
    v_cash_account := '1102';
  end if;

  -- Kunci penitip supaya dua pembayaran bersamaan tidak lolos.
  select * into v_consignor from public.consignors where id = p_consignor_id for update;
  if not found then
    raise exception 'Penitip tidak ditemukan.' using errcode = 'P0001';
  end if;

  v_amount := public.consignor_outstanding(p_consignor_id, p_schedule);
  if v_amount <= 0 then
    raise exception 'Tidak ada utang % ke % yang perlu dibayar.',
      case p_schedule when 'daily' then 'harian' else 'mingguan' end, v_consignor.name
      using errcode = 'P0001';
  end if;

  if public.account_balance(v_cash_account) < v_amount then
    raise exception 'Uang di % tidak cukup untuk membayar %.',
      case v_from when 'drawer' then 'laci' else 'kas bendahara' end, v_amount
      using errcode = 'P0001';
  end if;

  v_entry := public.post_journal(
    public.school_today(),
    format('Bayar penitip %s (%s)', v_consignor.name, case p_schedule when 'daily' then 'harian' else 'mingguan' end),
    'consignor_payment', v_payment_id,
    jsonb_build_array(
      jsonb_build_object('account', '2101', 'debit', v_amount, 'consignor_id', p_consignor_id),
      jsonb_build_object('account', v_cash_account, 'credit', v_amount)
    )
  );

  insert into public.consignor_payments (
    id, consignor_id, payment_schedule, amount, paid_from, proof_path, note, journal_entry_id, created_by
  ) values (
    v_payment_id, p_consignor_id, p_schedule, v_amount, v_from,
    nullif(trim(coalesce(p_proof_path, '')), ''), nullif(trim(coalesce(p_note, '')), ''), v_entry, auth.uid()
  );

  return jsonb_build_object('payment_id', v_payment_id, 'amount', v_amount);
end;
$$;

revoke execute on function public.pay_consignor(uuid, public.payment_schedule, text, text) from public, anon;
grant execute on function public.pay_consignor(uuid, public.payment_schedule, text, text) to authenticated;

-- ---------------------------------------------------------------
-- Penyimpanan foto bukti bayar dan nota (Supabase Storage)
-- ---------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

-- Setiap guru mengunggah ke foldernya sendiri: receipts/<user id>/...
create policy "receipts: unggah ke folder sendiri"
on storage.objects for insert to authenticated
with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);

-- Pengunggah dan pengelola bisa melihat. Tidak ada yang bisa mengubah
-- atau menghapus bukti.
create policy "receipts: baca oleh pengunggah dan pengelola"
on storage.objects for select to authenticated
using (bucket_id = 'receipts'
       and ((storage.foldername(name))[1] = auth.uid()::text or public.can_view_ledger()));
