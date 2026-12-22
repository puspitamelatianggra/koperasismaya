-- Unit 6: mesin jurnal dan modal awal.
-- Invariant 1: total debit = total kredit di setiap jurnal.
-- Invariant 2: jurnal tidak pernah diubah atau dihapus. Salah catat
--              diperbaiki dengan jurnal pembalik yang menyimpan alasan.
-- Invariant 3: transaksi dan jurnalnya dibuat dalam satu fungsi, jadi
--              berhasil atau gagal bersama.
-- Invariant 4: uang = bilangan bulat rupiah.

create type public.account_type as enum ('asset', 'liability', 'equity', 'income', 'expense');

create table public.accounts (
  code text primary key,
  name text not null,
  account_type public.account_type not null,
  sort_order integer not null
);

insert into public.accounts (code, name, account_type, sort_order) values
  ('1101', 'Kas laci', 'asset', 10),
  ('1102', 'Kas bendahara', 'asset', 20),
  ('1201', 'Persediaan barang koperasi', 'asset', 30),
  ('2101', 'Utang penitip', 'liability', 40),
  ('2102', 'Utang fee petugas', 'liability', 50),
  ('3101', 'Modal', 'equity', 60),
  ('4101', 'Pendapatan titipan', 'income', 70),
  ('4102', 'Penjualan barang koperasi', 'income', 80),
  ('4103', 'Pendapatan jasa', 'income', 90),
  ('4901', 'Selisih kas lebih', 'income', 100),
  ('5101', 'Harga pokok penjualan', 'expense', 110),
  ('5201', 'Beban fee petugas', 'expense', 120),
  ('5202', 'Beban bahan jasa', 'expense', 130),
  ('5203', 'Beban barang titipan hilang', 'expense', 140),
  ('5204', 'Beban barang koperasi rusak/hilang', 'expense', 150),
  ('5901', 'Selisih kas kurang', 'expense', 160);

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  entry_date date not null default public.school_today(),
  description text not null check (length(trim(description)) > 0),
  -- Asal jurnal, misalnya 'capital', 'sale', 'consignor_payment'.
  source_type text not null,
  source_id uuid,
  -- Diisi kalau jurnal ini membalik jurnal lain (koreksi).
  reverses_entry_id uuid references public.journal_entries (id),
  correction_reason text,
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id),
  constraint journal_entries_reversal_reason check (
    reverses_entry_id is null or length(trim(coalesce(correction_reason, ''))) > 0
  )
);

create unique index journal_entries_reversed_once
  on public.journal_entries (reverses_entry_id) where reverses_entry_id is not null;
create index journal_entries_date_idx on public.journal_entries (entry_date, created_at);
create index journal_entries_source_idx on public.journal_entries (source_type, source_id);

create table public.journal_lines (
  id bigint generated always as identity primary key,
  entry_id uuid not null references public.journal_entries (id),
  account_code text not null references public.accounts (code),
  debit integer not null default 0 check (debit >= 0),
  credit integer not null default 0 check (credit >= 0),
  -- Optional: rujukan penitip untuk rincian utang per penitip.
  consignor_id uuid references public.consignors (id),
  constraint journal_lines_one_side check (
    (debit > 0 and credit = 0) or (credit > 0 and debit = 0)
  )
);

create index journal_lines_entry_idx on public.journal_lines (entry_id);
create index journal_lines_account_idx on public.journal_lines (account_code);
create index journal_lines_consignor_idx on public.journal_lines (consignor_id) where consignor_id is not null;

alter table public.accounts enable row level security;
alter table public.journal_entries enable row level security;
alter table public.journal_lines enable row level security;

-- Jurnal dan barisnya tidak pernah diubah atau dihapus, oleh siapa pun.
create function public.journal_block_changes()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Jurnal tidak bisa diubah atau dihapus. Buat koreksi.' using errcode = 'P0001';
end;
$$;

create trigger journal_entries_immutable
before update or delete on public.journal_entries
for each row execute function public.journal_block_changes();

create trigger journal_lines_immutable
before update or delete on public.journal_lines
for each row execute function public.journal_block_changes();

-- Pemeriksaan seimbang di akhir transaksi, untuk setiap jurnal yang
-- mendapat baris baru.
create function public.journal_check_balanced()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_debit bigint;
  v_credit bigint;
  v_count integer;
begin
  select coalesce(sum(debit), 0), coalesce(sum(credit), 0), count(*)
    into v_debit, v_credit, v_count
  from public.journal_lines
  where entry_id = new.entry_id;

  if v_count < 2 then
    raise exception 'Jurnal harus punya paling sedikit dua baris.' using errcode = 'P0001';
  end if;
  if v_debit <> v_credit then
    raise exception 'Jurnal tidak seimbang: debit % dan kredit %.', v_debit, v_credit
      using errcode = 'P0001';
  end if;
  return null;
end;
$$;

create constraint trigger journal_lines_balanced
after insert on public.journal_lines
deferrable initially deferred
for each row execute function public.journal_check_balanced();

-- Jurnal tanpa baris juga ditolak.
create function public.journal_check_has_lines()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.journal_lines where entry_id = new.id) then
    raise exception 'Jurnal harus punya baris.' using errcode = 'P0001';
  end if;
  return null;
end;
$$;

create constraint trigger journal_entries_has_lines
after insert on public.journal_entries
deferrable initially deferred
for each row execute function public.journal_check_has_lines();

/**
 * Satu-satunya pintu membuat jurnal. Hanya dipanggil fungsi transaksi
 * lain (tidak bisa dipanggil langsung dari aplikasi).
 * p_lines: [{"account": "1101", "debit": 2000}, {"account": "4101", "credit": 2000, "consignor_id": "..."}]
 */
create function public.post_journal(
  p_entry_date date,
  p_description text,
  p_source_type text,
  p_source_id uuid,
  p_lines jsonb,
  p_reverses_entry_id uuid default null,
  p_correction_reason text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry_id uuid;
  v_line jsonb;
  v_debit integer;
  v_credit integer;
begin
  if auth.uid() is null then
    raise exception 'Harus masuk dulu.' using errcode = '42501';
  end if;

  insert into public.journal_entries (
    entry_date, description, source_type, source_id,
    reverses_entry_id, correction_reason, created_by
  ) values (
    coalesce(p_entry_date, public.school_today()), p_description, p_source_type, p_source_id,
    p_reverses_entry_id, p_correction_reason, auth.uid()
  ) returning id into v_entry_id;

  for v_line in select * from jsonb_array_elements(p_lines) loop
    v_debit := coalesce((v_line ->> 'debit')::integer, 0);
    v_credit := coalesce((v_line ->> 'credit')::integer, 0);
    -- Baris bernilai 0 dilewati (misalnya bagian koperasi 0).
    continue when v_debit = 0 and v_credit = 0;
    insert into public.journal_lines (entry_id, account_code, debit, credit, consignor_id)
    values (
      v_entry_id,
      v_line ->> 'account',
      v_debit,
      v_credit,
      nullif(v_line ->> 'consignor_id', '')::uuid
    );
  end loop;

  return v_entry_id;
end;
$$;

revoke execute on function public.post_journal(date, text, text, uuid, jsonb, uuid, text) from public, anon, authenticated;

/** Membalik jurnal (koreksi): semua baris ditukar debit-kreditnya. */
create function public.reverse_journal(p_entry_id uuid, p_reason text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry public.journal_entries;
  v_lines jsonb;
begin
  if length(trim(coalesce(p_reason, ''))) = 0 then
    raise exception 'Isi alasan koreksi.' using errcode = 'P0001';
  end if;

  select * into v_entry from public.journal_entries where id = p_entry_id;
  if not found then
    raise exception 'Jurnal tidak ditemukan.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.journal_entries where reverses_entry_id = p_entry_id) then
    raise exception 'Jurnal ini sudah dikoreksi.' using errcode = 'P0001';
  end if;

  select jsonb_agg(jsonb_build_object(
    'account', account_code,
    'debit', credit,
    'credit', debit,
    'consignor_id', consignor_id
  )) into v_lines
  from public.journal_lines where entry_id = p_entry_id;

  return public.post_journal(
    public.school_today(),
    'Koreksi: ' || v_entry.description,
    v_entry.source_type,
    v_entry.source_id,
    v_lines,
    p_entry_id,
    p_reason
  );
end;
$$;

revoke execute on function public.reverse_journal(uuid, text) from public, anon, authenticated;

-- Yang boleh melihat buku besar: ketua, sekretaris, bendahara, pimpinan.
create function public.can_view_ledger()
returns boolean
language sql
stable
as $$
  select public.has_role('ketua')
      or public.has_role('sekretaris')
      or public.has_role('bendahara')
      or public.has_role('pimpinan');
$$;

create policy "accounts: baca oleh semua guru"
on public.accounts for select to authenticated using (true);

create policy "journal_entries: baca oleh pengelola dan pimpinan"
on public.journal_entries for select to authenticated using (public.can_view_ledger());

create policy "journal_lines: baca oleh pengelola dan pimpinan"
on public.journal_lines for select to authenticated using (public.can_view_ledger());

revoke all on public.accounts from anon;
revoke all on public.journal_entries from anon;
revoke all on public.journal_lines from anon;
revoke insert, update, delete, truncate on public.accounts from authenticated;
revoke insert, update, delete, truncate on public.journal_entries from authenticated;
revoke insert, update, delete, truncate on public.journal_lines from authenticated;

/** Saldo setiap akun. Mengikuti RLS jurnal. */
create view public.account_balances
with (security_invoker = true)
as
select
  a.code,
  a.name,
  a.account_type,
  a.sort_order,
  coalesce(sum(l.debit), 0)::bigint as total_debit,
  coalesce(sum(l.credit), 0)::bigint as total_credit,
  case when a.account_type in ('asset', 'expense')
    then coalesce(sum(l.debit), 0) - coalesce(sum(l.credit), 0)
    else coalesce(sum(l.credit), 0) - coalesce(sum(l.debit), 0)
  end::bigint as balance
from public.accounts a
left join public.journal_lines l on l.account_code = a.code
group by a.code;

grant select on public.account_balances to authenticated;
revoke all on public.account_balances from anon;

/**
 * Modal masuk oleh bendahara: uang diterima di kas bendahara.
 * Jurnal: Kas bendahara (D) / Modal (K).
 */
create function public.record_capital(p_amount integer, p_description text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.has_role('bendahara') then
    raise exception 'Hanya bendahara yang mencatat modal.' using errcode = '42501';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Jumlah modal harus lebih dari 0.' using errcode = 'P0001';
  end if;
  if length(trim(coalesce(p_description, ''))) = 0 then
    raise exception 'Isi keterangan modal, misalnya sumbernya.' using errcode = 'P0001';
  end if;

  return public.post_journal(
    public.school_today(),
    'Modal: ' || trim(p_description),
    'capital',
    null,
    jsonb_build_array(
      jsonb_build_object('account', '1102', 'debit', p_amount),
      jsonb_build_object('account', '3101', 'credit', p_amount)
    )
  );
end;
$$;

revoke execute on function public.record_capital(integer, text) from public, anon;
grant execute on function public.record_capital(integer, text) to authenticated;
