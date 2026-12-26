-- Pengaturan "Wajib terjadwal" (ditetapkan pemilik proyek, 2026-12-26).
-- 1 = pencatatan harian hanya oleh petugas utama/pengganti hari itu.
-- 0 = semua guru berperan petugas boleh mencatat tanpa jadwal
--     (untuk uji coba atau saat jadwal belum disusun).
-- Hanya ketua yang mengubahnya (aturan settings dari unit 10).

insert into public.settings (key, value, label) values
  ('require_shift', 1, 'Pencatatan harian wajib sesuai jadwal jaga (1 = ya, 0 = tidak)')
on conflict (key) do nothing;

alter table public.settings
  add constraint settings_require_shift_flag
  check (key <> 'require_shift' or value in (0, 1));

create or replace function public.is_on_shift(on_date date default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    case
      when coalesce((select value from public.settings where key = 'require_shift'), 1) = 0
        then exists (select 1 from public.user_roles
                     where user_id = auth.uid() and role = 'petugas')
      else exists (
        select 1 from public.shifts s
        where s.shift_date = coalesce(on_date, public.school_today())
          and auth.uid() in (s.main_user_id, s.backup_user_id))
    end;
$$;
