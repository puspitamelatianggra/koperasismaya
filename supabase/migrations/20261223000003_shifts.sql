-- Unit 4: jadwal jaga.
-- Satu hari jaga punya satu petugas utama dan satu pengganti (opsional).
-- Hanya keduanya yang boleh mencatat pada hari itu (dicek oleh
-- is_on_shift di unit berikutnya). Hanya ketua dan sekretaris yang
-- menyusun jadwal. Setiap perubahan tercatat di shift_history.

-- Tanggal sekolah memakai WIB, bukan UTC.
create function public.school_today()
returns date
language sql
stable
as $$
  select (now() at time zone 'Asia/Jakarta')::date;
$$;

create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  shift_date date not null unique,
  main_user_id uuid not null references public.profiles (id),
  backup_user_id uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id),
  updated_at timestamptz not null default now(),
  updated_by uuid not null references public.profiles (id),
  constraint shifts_main_differs_from_backup check (backup_user_id is null or backup_user_id <> main_user_id)
);

create table public.shift_history (
  id bigint generated always as identity primary key,
  shift_date date not null,
  action text not null check (action in ('insert', 'update', 'delete')),
  old_main_user_id uuid,
  old_backup_user_id uuid,
  new_main_user_id uuid,
  new_backup_user_id uuid,
  changed_at timestamptz not null default now(),
  changed_by uuid not null references public.profiles (id)
);

create index shift_history_changed_at_idx on public.shift_history (changed_at desc);

alter table public.shifts enable row level security;
alter table public.shift_history enable row level security;

create function public.is_petugas(user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles r
    where r.user_id = is_petugas.user_id and r.role = 'petugas'
  );
$$;

create function public.shifts_before_write()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is null then
    raise exception 'Harus masuk dulu.' using errcode = '42501';
  end if;

  if not public.is_petugas(new.main_user_id) then
    raise exception 'Petugas utama harus guru dengan peran petugas.' using errcode = 'P0001';
  end if;
  if new.backup_user_id is not null and not public.is_petugas(new.backup_user_id) then
    raise exception 'Pengganti harus guru dengan peran petugas.' using errcode = 'P0001';
  end if;

  if tg_op = 'INSERT' then
    new.created_at := now();
    new.created_by := auth.uid();
  else
    new.id := old.id;
    new.shift_date := old.shift_date;
    new.created_at := old.created_at;
    new.created_by := old.created_by;
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;

create trigger shifts_before_write
before insert or update on public.shifts
for each row execute function public.shifts_before_write();

create function public.shifts_log_history()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.shift_history (
    shift_date, action,
    old_main_user_id, old_backup_user_id,
    new_main_user_id, new_backup_user_id,
    changed_by
  ) values (
    coalesce(new.shift_date, old.shift_date),
    lower(tg_op),
    case when tg_op <> 'INSERT' then old.main_user_id end,
    case when tg_op <> 'INSERT' then old.backup_user_id end,
    case when tg_op <> 'DELETE' then new.main_user_id end,
    case when tg_op <> 'DELETE' then new.backup_user_id end,
    auth.uid()
  );
  return null;
end;
$$;

create trigger shifts_log_history
after insert or update or delete on public.shifts
for each row execute function public.shifts_log_history();

/**
 * Benar kalau pengguna yang masuk adalah petugas utama atau pengganti
 * pada tanggal itu (default: hari ini WIB). Dipakai semua pencatatan harian.
 */
create function public.is_on_shift(on_date date default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.shifts s
    where s.shift_date = coalesce(on_date, public.school_today())
      and auth.uid() in (s.main_user_id, s.backup_user_id)
  );
$$;

revoke execute on function public.is_on_shift(date) from public, anon;
grant execute on function public.is_on_shift(date) to authenticated;

/** Dipanggil di awal setiap fungsi pencatatan harian. */
create function public.require_on_shift()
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
end;
$$;

create function public.can_manage_shifts()
returns boolean
language sql
stable
as $$
  select public.has_role('ketua') or public.has_role('sekretaris');
$$;

create policy "shifts: baca oleh semua guru"
on public.shifts for select to authenticated using (true);

create policy "shifts: tambah oleh ketua/sekretaris"
on public.shifts for insert to authenticated with check (public.can_manage_shifts());

create policy "shifts: ubah oleh ketua/sekretaris"
on public.shifts for update to authenticated
using (public.can_manage_shifts()) with check (public.can_manage_shifts());

create policy "shifts: hapus oleh ketua/sekretaris"
on public.shifts for delete to authenticated using (public.can_manage_shifts());

create policy "shift_history: baca oleh semua guru"
on public.shift_history for select to authenticated using (true);

-- Nama guru boleh dilihat semua guru (untuk jadwal). Peran petugas
-- ditandai supaya pilihan jadwal hanya berisi petugas.
create view public.staff_directory
with (security_invoker = false)
as
select p.id, p.full_name, public.is_petugas(p.id) as is_petugas
from public.profiles p;

revoke all on public.staff_directory from anon;
grant select on public.staff_directory to authenticated;

revoke all on public.shifts from anon;
revoke all on public.shift_history from anon;
revoke truncate on public.shifts from authenticated;
revoke insert, update, delete, truncate on public.shift_history from authenticated;
