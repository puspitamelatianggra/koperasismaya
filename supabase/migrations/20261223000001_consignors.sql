-- Unit 2: data penitip.
-- Penitip tidak pernah dihapus; yang berhenti ditandai tidak aktif.
-- Setiap perubahan disimpan di consignor_history beserta pengubahnya.

create type public.consignor_affiliation as enum ('teacher', 'staff', 'external');

create table public.consignors (
  id uuid primary key default gen_random_uuid(),
  name text not null
    check (length(trim(name)) between 1 and 100),
  phone text
    check (phone is null or phone ~ '^\+?[0-9][0-9 -]{6,18}[0-9]$'),
  affiliation public.consignor_affiliation not null,
  payment_account text
    check (payment_account is null or length(payment_account) <= 200),
  notes text
    check (notes is null or length(notes) <= 500),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id),
  updated_at timestamptz not null default now(),
  updated_by uuid not null references public.profiles (id)
);

create table public.consignor_history (
  id bigint generated always as identity primary key,
  consignor_id uuid not null references public.consignors (id),
  action text not null check (action in ('insert', 'update')),
  old_data jsonb,
  new_data jsonb not null,
  changed_at timestamptz not null default now(),
  changed_by uuid not null references public.profiles (id)
);

create index consignor_history_consignor_id_idx
  on public.consignor_history (consignor_id, changed_at desc);

alter table public.consignors enable row level security;
alter table public.consignor_history enable row level security;

-- Pencatat dan waktu diisi database, bukan dari aplikasi, supaya tidak
-- bisa dipalsukan. Kolom pembuatan tidak bisa diubah.
create function public.consignors_stamp()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is null then
    raise exception 'Harus masuk dulu.' using errcode = '42501';
  end if;

  if tg_op = 'INSERT' then
    new.created_at := now();
    new.created_by := auth.uid();
  else
    new.id := old.id;
    new.created_at := old.created_at;
    new.created_by := old.created_by;
  end if;

  new.updated_at := now();
  new.updated_by := auth.uid();
  new.name := trim(new.name);
  return new;
end;
$$;

create trigger consignors_stamp
before insert or update on public.consignors
for each row execute function public.consignors_stamp();

create function public.consignors_log_history()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.consignor_history (consignor_id, action, old_data, new_data, changed_by)
  values (
    new.id,
    lower(tg_op),
    case when tg_op = 'UPDATE' then to_jsonb(old) end,
    to_jsonb(new),
    auth.uid()
  );
  return null;
end;
$$;

create trigger consignors_log_history
after insert or update on public.consignors
for each row execute function public.consignors_log_history();

-- Hak akses: ketua, sekretaris, dan bendahara.
create function public.can_manage_consignors()
returns boolean
language sql
stable
as $$
  select public.has_role('ketua')
      or public.has_role('sekretaris')
      or public.has_role('bendahara');
$$;

create policy "consignors: baca oleh pengelola"
on public.consignors for select to authenticated
using (public.can_manage_consignors());

create policy "consignors: tambah oleh pengelola"
on public.consignors for insert to authenticated
with check (public.can_manage_consignors());

create policy "consignors: ubah oleh pengelola"
on public.consignors for update to authenticated
using (public.can_manage_consignors())
with check (public.can_manage_consignors());

create policy "consignor_history: baca oleh pengelola"
on public.consignor_history for select to authenticated
using (public.can_manage_consignors());

-- Bendahara perlu melihat nama rekan pengelola di riwayat perubahan.
create policy "profiles: baca oleh bendahara"
on public.profiles for select to authenticated
using (public.has_role('bendahara'));

-- Tidak ada yang bisa menghapus penitip atau mengubah riwayat.
revoke all on public.consignors from anon;
revoke all on public.consignor_history from anon;
revoke delete, truncate on public.consignors from authenticated;
revoke insert, update, delete, truncate on public.consignor_history from authenticated;
