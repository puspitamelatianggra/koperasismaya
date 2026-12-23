-- Unit 10: tutup kas, selisih, dan koreksi.
--
-- Kas laci (akun 1101) di buku besar selalu sama dengan uang di laci:
--   * Bendahara mengisi uang kembalian: Kas laci (D) / Kas bendahara (K).
--   * Penjualan menambah Kas laci.
--   * Uang seharusnya saat tutup kas = saldo Kas laci.
--   * Selisih dibukukan supaya Kas laci = uang yang dihitung:
--       kurang: Selisih kas kurang (D) / Kas laci (K)
--       lebih:  Kas laci (D) / Selisih kas lebih (K)
--
-- Koreksi = membatalkan penjualan atau barang masuk dengan alasan.
--   Sebelum tutup kas: petugas, hanya catatannya sendiri.
--   Setelah tutup kas: bendahara atau sekretaris. Selisih hari itu
--   dihitung ulang (jurnal selisih lama dibalik, jurnal baru dibuat).

-- ---------------------------------------------------------------
-- Pengaturan
-- ---------------------------------------------------------------

create table public.settings (
  key text primary key,
  value integer not null check (value >= 0),
  label text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id)
);

insert into public.settings (key, value, label) values
  ('opening_cash', 20000, 'Uang kembalian di laci setiap pagi');

alter table public.settings enable row level security;

create policy "settings: baca oleh semua guru"
on public.settings for select to authenticated using (true);

create policy "settings: ubah oleh ketua"
on public.settings for update to authenticated
using (public.has_role('ketua')) with check (public.has_role('ketua'));

create function public.settings_stamp()
returns trigger
language plpgsql
as $$
begin
  new.key := old.key;
  new.label := old.label;
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;

create trigger settings_stamp
before update on public.settings
for each row execute function public.settings_stamp();

revoke all on public.settings from anon;
revoke insert, delete, truncate on public.settings from authenticated;

create function public.setting(p_key text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select value from public.settings where key = p_key;
$$;

-- Saldo satu akun, tanpa terhalang RLS. Hanya untuk fungsi lain.
create function public.account_balance(p_code text)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(case when a.account_type in ('asset', 'expense') then l.debit - l.credit
                           else l.credit - l.debit end), 0)::bigint
  from public.accounts a
  left join public.journal_lines l on l.account_code = a.code
  where a.code = p_code
  group by a.code;
$$;

revoke execute on function public.account_balance(text) from public, anon, authenticated;

-- ---------------------------------------------------------------
-- Tutup kas
-- ---------------------------------------------------------------

create table public.cash_closings (
  id uuid primary key default gen_random_uuid(),
  closing_date date not null unique default public.school_today(),
  expected_amount integer not null,
  counted_amount integer not null check (counted_amount >= 0),
  note text,
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id),
  constraint cash_closings_note_when_difference check (
    counted_amount = expected_amount or length(trim(coalesce(note, ''))) > 0
  )
);

-- Setiap hitungan selisih (saat tutup dan setiap hitung ulang).
create table public.cash_closing_differences (
  id bigint generated always as identity primary key,
  closing_id uuid not null references public.cash_closings (id),
  expected_amount integer not null,
  difference integer not null,
  journal_entry_id uuid references public.journal_entries (id),
  reason text not null,
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id)
);

create index cash_closing_differences_closing_idx on public.cash_closing_differences (closing_id, id desc);

-- Selisih yang dinyatakan selesai (sudah terjelaskan) oleh pengelola.
create table public.cash_difference_resolutions (
  id bigint generated always as identity primary key,
  closing_id uuid not null references public.cash_closings (id),
  difference_id bigint not null unique references public.cash_closing_differences (id),
  explanation text not null check (length(trim(explanation)) > 0),
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id)
);

alter table public.cash_closings enable row level security;
alter table public.cash_closing_differences enable row level security;
alter table public.cash_difference_resolutions enable row level security;

create trigger cash_closings_immutable before update or delete on public.cash_closings
for each row execute function public.journal_block_changes();
create trigger cash_closing_differences_immutable before update or delete on public.cash_closing_differences
for each row execute function public.journal_block_changes();
create trigger cash_difference_resolutions_immutable before update or delete on public.cash_difference_resolutions
for each row execute function public.journal_block_changes();

create policy "cash_closings: baca" on public.cash_closings for select to authenticated
using (public.can_view_ledger() or public.has_role('petugas'));
create policy "cash_closing_differences: baca" on public.cash_closing_differences for select to authenticated
using (public.can_view_ledger() or public.has_role('petugas'));
create policy "cash_difference_resolutions: baca" on public.cash_difference_resolutions for select to authenticated
using (public.can_view_ledger() or public.has_role('petugas'));

revoke all on public.cash_closings, public.cash_closing_differences, public.cash_difference_resolutions from anon;
revoke insert, update, delete, truncate on public.cash_closings, public.cash_closing_differences,
  public.cash_difference_resolutions from authenticated;

/** Selisih terakhir setiap tutup kas, dan apakah sudah selesai. */
create view public.cash_closing_status
with (security_invoker = true)
as
select
  c.id,
  c.closing_date,
  c.counted_amount,
  c.note,
  c.created_by,
  c.created_at,
  d.expected_amount,
  d.difference,
  d.id as difference_id,
  r.explanation as resolution,
  r.created_by as resolved_by,
  (d.difference = 0 or r.id is not null) as is_settled
from public.cash_closings c
join lateral (
  select * from public.cash_closing_differences x
  where x.closing_id = c.id order by x.id desc limit 1
) d on true
left join public.cash_difference_resolutions r on r.difference_id = d.id;

grant select on public.cash_closing_status to authenticated;
revoke all on public.cash_closing_status from anon;

create function public.is_day_closed(p_date date default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.cash_closings where closing_date = coalesce(p_date, public.school_today())
  );
$$;

grant execute on function public.is_day_closed(date) to authenticated;

-- Pencatatan harian juga ditolak setelah kas hari ini ditutup.
create or replace function public.require_on_shift()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_on_shift(null) then
    raise exception 'Anda tidak terjadwal jaga hari ini. Hanya petugas utama dan pengganti yang bisa mencatat. Hubungi ketua atau sekretaris kalau jadwalnya salah.'
      using errcode = 'P0001';
  end if;
  if public.is_day_closed(null) then
    raise exception 'Kas hari ini sudah ditutup. Catatan baru masuk besok, atau minta bendahara/sekretaris mengoreksi.'
      using errcode = 'P0001';
  end if;
end;
$$;

/** Jurnal selisih. Mengembalikan id jurnal, atau null kalau selisih 0. */
create function public.post_cash_difference(p_date date, p_difference integer, p_description text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_difference = 0 then
    return null;
  end if;
  return public.post_journal(
    p_date, p_description, 'cash_difference', null,
    case when p_difference < 0 then jsonb_build_array(
      jsonb_build_object('account', '5901', 'debit', -p_difference),
      jsonb_build_object('account', '1101', 'credit', -p_difference))
    else jsonb_build_array(
      jsonb_build_object('account', '1101', 'debit', p_difference),
      jsonb_build_object('account', '4901', 'credit', p_difference))
    end
  );
end;
$$;

revoke execute on function public.post_cash_difference(date, integer, text) from public, anon, authenticated;

/** Pratinjau tutup kas untuk layar petugas. */
create function public.cash_closing_preview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_sales integer;
begin
  if not (public.is_on_shift(null) or public.can_view_ledger()) then
    raise exception 'Hanya petugas terjadwal dan pengelola.' using errcode = '42501';
  end if;
  select coalesce(sum(total_amount), 0) into v_sales
  from public.sales s
  where s.sale_date = public.school_today()
    and not exists (select 1 from public.sale_voids v where v.sale_id = s.id);

  return jsonb_build_object(
    'date', public.school_today(),
    'opening_cash', public.setting('opening_cash'),
    'sales_today', v_sales,
    'expected', public.account_balance('1101'),
    'closed', public.is_day_closed(null)
  );
end;
$$;

grant execute on function public.cash_closing_preview() to authenticated;

/** Tutup kas oleh petugas terjadwal. */
create function public.close_cash(p_counted integer, p_note text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expected integer;
  v_difference integer;
  v_closing_id uuid;
  v_entry uuid;
begin
  perform public.require_on_shift();

  if p_counted is null or p_counted < 0 then
    raise exception 'Isi jumlah uang di laci.' using errcode = 'P0001';
  end if;

  v_expected := public.account_balance('1101');
  v_difference := p_counted - v_expected;
  if v_difference <> 0 and length(trim(coalesce(p_note, ''))) = 0 then
    raise exception 'Ada selisih %. Isi keterangan.', v_difference using errcode = 'P0001';
  end if;

  insert into public.cash_closings (expected_amount, counted_amount, note, created_by)
  values (v_expected, p_counted, nullif(trim(coalesce(p_note, '')), ''), auth.uid())
  returning id into v_closing_id;

  v_entry := public.post_cash_difference(
    public.school_today(), v_difference,
    format('Selisih tutup kas: %s', coalesce(nullif(trim(p_note), ''), '-'))
  );

  insert into public.cash_closing_differences (closing_id, expected_amount, difference, journal_entry_id, reason, created_by)
  values (v_closing_id, v_expected, v_difference, v_entry, 'Tutup kas', auth.uid());

  return jsonb_build_object('closing_id', v_closing_id, 'expected', v_expected, 'difference', v_difference);
end;
$$;

revoke execute on function public.close_cash(integer, text) from public, anon;
grant execute on function public.close_cash(integer, text) to authenticated;

/**
 * Bendahara mengisi uang kembalian ke laci dari kas bendahara.
 */
create function public.fill_drawer(p_amount integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.has_role('bendahara') then
    raise exception 'Hanya bendahara yang mengisi uang kembalian.' using errcode = '42501';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Jumlah harus lebih dari 0.' using errcode = 'P0001';
  end if;
  if public.account_balance('1102') < p_amount then
    raise exception 'Kas bendahara tidak cukup. Catat modal dulu.' using errcode = 'P0001';
  end if;
  perform public.post_journal(public.school_today(), 'Isi uang kembalian laci', 'drawer_fill', null,
    jsonb_build_array(
      jsonb_build_object('account', '1101', 'debit', p_amount),
      jsonb_build_object('account', '1102', 'credit', p_amount)));
end;
$$;

revoke execute on function public.fill_drawer(integer) from public, anon;
grant execute on function public.fill_drawer(integer) to authenticated;

/** Pengelola menyatakan selisih sudah terjelaskan. */
create function public.resolve_cash_difference(p_closing_id uuid, p_explanation text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_diff public.cash_closing_differences;
begin
  if not (public.has_role('bendahara') or public.has_role('sekretaris') or public.has_role('ketua')) then
    raise exception 'Hanya bendahara, sekretaris, atau ketua.' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_explanation, ''))) = 0 then
    raise exception 'Isi penjelasan selisih.' using errcode = 'P0001';
  end if;
  select * into v_diff from public.cash_closing_differences
  where closing_id = p_closing_id order by id desc limit 1;
  if not found then
    raise exception 'Tutup kas tidak ditemukan.' using errcode = 'P0001';
  end if;
  if v_diff.difference = 0 then
    raise exception 'Tidak ada selisih.' using errcode = 'P0001';
  end if;
  insert into public.cash_difference_resolutions (closing_id, difference_id, explanation, created_by)
  values (p_closing_id, v_diff.id, trim(p_explanation), auth.uid());
end;
$$;

grant execute on function public.resolve_cash_difference(uuid, text) to authenticated;

-- ---------------------------------------------------------------
-- Koreksi
-- ---------------------------------------------------------------

create table public.sale_voids (
  id bigint generated always as identity primary key,
  sale_id uuid not null unique references public.sales (id),
  reason text not null check (length(trim(reason)) > 0),
  reversal_entry_id uuid references public.journal_entries (id),
  after_closing boolean not null,
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id)
);

create table public.receipt_voids (
  id bigint generated always as identity primary key,
  batch_id uuid not null unique references public.stock_batches (id),
  reason text not null check (length(trim(reason)) > 0),
  after_closing boolean not null,
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id)
);

alter table public.sale_voids enable row level security;
alter table public.receipt_voids enable row level security;

create trigger sale_voids_immutable before update or delete on public.sale_voids
for each row execute function public.journal_block_changes();
create trigger receipt_voids_immutable before update or delete on public.receipt_voids
for each row execute function public.journal_block_changes();

create policy "sale_voids: baca" on public.sale_voids for select to authenticated
using (public.can_view_ledger() or public.has_role('petugas'));
create policy "receipt_voids: baca" on public.receipt_voids for select to authenticated
using (public.can_view_ledger() or public.has_role('petugas'));

revoke all on public.sale_voids, public.receipt_voids from anon;
revoke insert, update, delete, truncate on public.sale_voids, public.receipt_voids from authenticated;

/**
 * Siapa yang boleh mengoreksi catatan tanggal itu.
 * Sebelum tutup kas: petugas terjadwal, catatannya sendiri.
 * Setelah tutup kas: bendahara atau sekretaris.
 */
create function public.require_can_correct(p_date date, p_created_by uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_closed boolean := public.is_day_closed(p_date);
begin
  if v_closed or p_date < public.school_today() then
    if not (public.has_role('bendahara') or public.has_role('sekretaris')) then
      raise exception 'Kas tanggal itu sudah ditutup. Koreksi hanya oleh bendahara atau sekretaris.'
        using errcode = '42501';
    end if;
    return true;
  end if;

  if p_created_by <> auth.uid() or not public.is_on_shift(p_date) then
    raise exception 'Sebelum tutup kas, petugas hanya bisa mengoreksi catatannya sendiri.'
      using errcode = '42501';
  end if;
  return false;
end;
$$;

revoke execute on function public.require_can_correct(date, uuid) from public, anon, authenticated;

/** Menghitung ulang selisih tutup kas tanggal itu setelah koreksi. */
create function public.recalculate_closing(p_date date, p_change integer, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_closing public.cash_closings;
  v_last public.cash_closing_differences;
  v_new_expected integer;
  v_new_difference integer;
  v_entry uuid;
begin
  select * into v_closing from public.cash_closings where closing_date = p_date;
  if not found then
    return;
  end if;
  select * into v_last from public.cash_closing_differences
  where closing_id = v_closing.id order by id desc limit 1;

  v_new_expected := v_last.expected_amount + p_change;
  v_new_difference := v_closing.counted_amount - v_new_expected;

  -- Jurnal selisih lama dibalik, lalu dibuat jurnal selisih baru.
  if v_last.journal_entry_id is not null then
    perform public.reverse_journal(v_last.journal_entry_id, p_reason);
  end if;
  v_entry := public.post_cash_difference(
    p_date, v_new_difference, format('Selisih tutup kas (dihitung ulang): %s', p_reason)
  );

  insert into public.cash_closing_differences (closing_id, expected_amount, difference, journal_entry_id, reason, created_by)
  values (v_closing.id, v_new_expected, v_new_difference, v_entry, p_reason, auth.uid());
end;
$$;

revoke execute on function public.recalculate_closing(date, integer, text) from public, anon, authenticated;

/**
 * Membatalkan penjualan yang salah catat: jurnal dibalik, stok
 * dikembalikan ke batch asalnya. Kalau kas tanggal itu sudah ditutup,
 * selisihnya dihitung ulang.
 */
create function public.void_sale(p_sale_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sale public.sales;
  v_after boolean;
  v_reversal uuid;
  v_line public.sale_lines;
begin
  if length(trim(coalesce(p_reason, ''))) = 0 then
    raise exception 'Isi alasan koreksi.' using errcode = 'P0001';
  end if;

  select * into v_sale from public.sales where id = p_sale_id for update;
  if not found then
    raise exception 'Penjualan tidak ditemukan.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.sale_voids where sale_id = p_sale_id) then
    raise exception 'Penjualan ini sudah dibatalkan.' using errcode = 'P0001';
  end if;

  v_after := public.require_can_correct(v_sale.sale_date, v_sale.created_by);

  v_reversal := public.reverse_journal(v_sale.journal_entry_id, trim(p_reason));

  for v_line in select * from public.sale_lines where sale_id = p_sale_id and batch_id is not null loop
    insert into public.stock_movements (batch_id, product_id, movement_type, quantity, reason, created_by)
    values (v_line.batch_id, v_line.product_id, 'adjustment', v_line.quantity,
            'Koreksi penjualan: ' || trim(p_reason), auth.uid());
  end loop;

  insert into public.sale_voids (sale_id, reason, reversal_entry_id, after_closing, created_by)
  values (p_sale_id, trim(p_reason), v_reversal, v_after, auth.uid());

  if v_after then
    perform public.recalculate_closing(v_sale.sale_date, -v_sale.total_amount,
      'Koreksi penjualan: ' || trim(p_reason));
  end if;
end;
$$;

revoke execute on function public.void_sale(uuid, text) from public, anon;
grant execute on function public.void_sale(uuid, text) to authenticated;

/**
 * Membatalkan barang masuk yang salah catat. Hanya kalau batch itu
 * belum terjual atau berubah sama sekali.
 */
create function public.void_receipt(p_batch_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_batch public.stock_batches;
  v_after boolean;
begin
  if length(trim(coalesce(p_reason, ''))) = 0 then
    raise exception 'Isi alasan koreksi.' using errcode = 'P0001';
  end if;

  select * into v_batch from public.stock_batches where id = p_batch_id for update;
  if not found then
    raise exception 'Barang masuk tidak ditemukan.' using errcode = 'P0001';
  end if;
  if v_batch.purchase_price is not null then
    raise exception 'Belanja stok koperasi dikoreksi lewat menu Usaha.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.receipt_voids where batch_id = p_batch_id) then
    raise exception 'Barang masuk ini sudah dibatalkan.' using errcode = 'P0001';
  end if;
  if v_batch.remaining <> v_batch.quantity_received
    or exists (select 1 from public.stock_movements
               where batch_id = p_batch_id and movement_type <> 'received') then
    raise exception 'Sebagian barang ini sudah terjual atau berubah. Batalkan penjualannya dulu, atau pakai barang keluar.'
      using errcode = 'P0001';
  end if;

  v_after := public.require_can_correct(v_batch.received_on, v_batch.created_by);

  insert into public.stock_movements (batch_id, product_id, movement_type, quantity, reason, created_by)
  values (p_batch_id, v_batch.product_id, 'adjustment', -v_batch.remaining,
          'Koreksi barang masuk: ' || trim(p_reason), auth.uid());

  insert into public.receipt_voids (batch_id, reason, after_closing, created_by)
  values (p_batch_id, trim(p_reason), v_after, auth.uid());
end;
$$;

revoke execute on function public.void_receipt(uuid, text) from public, anon;
grant execute on function public.void_receipt(uuid, text) to authenticated;
