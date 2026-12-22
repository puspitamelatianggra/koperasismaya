-- Unit 1: akun dan peran.
-- Akun dibuat ketua lewat dashboard Supabase (Authentication > Users).
-- Peran diberikan lewat SQL Editor; aplikasi tidak bisa mengubah peran.

create type public.app_role as enum (
  'petugas',
  'bendahara',
  'sekretaris',
  'ketua',
  'pimpinan'
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete restrict,
  full_name text not null check (length(trim(full_name)) > 0),
  created_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references public.profiles (id) on delete restrict,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) default auth.uid(),
  primary key (user_id, role)
);

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

-- Peran rangkap hanya untuk ketua, sekretaris, dan bendahara,
-- dan peran tambahannya selalu petugas.
create function public.check_role_combination()
returns trigger
language plpgsql
as $$
declare
  roles public.app_role[];
begin
  select array_agg(role) into roles
  from public.user_roles
  where user_id = new.user_id;

  if array_length(roles, 1) > 2 then
    raise exception 'Satu guru paling banyak punya dua peran.'
      using errcode = 'P0001';
  end if;

  if array_length(roles, 1) = 2 and not (
    'petugas' = any (roles)
    and (roles && array['ketua', 'sekretaris', 'bendahara']::public.app_role[])
  ) then
    raise exception 'Peran rangkap hanya untuk ketua, sekretaris, atau bendahara, dengan peran tambahan petugas.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

create constraint trigger user_roles_combination
after insert or update on public.user_roles
deferrable initially deferred
for each row execute function public.check_role_combination();

-- Dipakai oleh semua aturan akses. security definer supaya tidak
-- terhalang RLS tabel user_roles sendiri.
create function public.has_role(check_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role = check_role
  );
$$;

revoke execute on function public.has_role(public.app_role) from public, anon;
grant execute on function public.has_role(public.app_role) to authenticated;

-- Setiap guru melihat profil dan perannya sendiri. Ketua dan sekretaris
-- melihat semua guru, karena mereka menyusun jadwal.
create policy "profiles: baca milik sendiri atau ketua/sekretaris"
on public.profiles
for select
to authenticated
using (
  id = auth.uid()
  or public.has_role('ketua')
  or public.has_role('sekretaris')
);

create policy "user_roles: baca milik sendiri atau ketua/sekretaris"
on public.user_roles
for select
to authenticated
using (
  user_id = auth.uid()
  or public.has_role('ketua')
  or public.has_role('sekretaris')
);

-- Tidak ada policy insert/update/delete: dari aplikasi, semua penulisan
-- ke kedua tabel ini ditolak. Ketua mengubahnya lewat dashboard.
revoke insert, update, delete on public.profiles from anon, authenticated;
revoke insert, update, delete on public.user_roles from anon, authenticated;
revoke all on public.profiles from anon;
revoke all on public.user_roles from anon;
