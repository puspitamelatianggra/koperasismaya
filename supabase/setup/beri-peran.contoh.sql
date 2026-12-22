-- Contoh. Salin menjadi beri-peran.sql (tidak masuk Git), ganti email,
-- nama, dan peran, lalu jalankan di Supabase SQL Editor dengan peran
-- "postgres" setelah membuat akun di Authentication > Users.
-- Peran: petugas, bendahara, sekretaris, ketua, pimpinan.
-- Peran rangkap hanya ketua/sekretaris/bendahara + petugas.

begin;

insert into public.profiles (id, full_name)
select id, 'Nama Guru'
from auth.users
where email = 'guru@sekolah.sch.id';

insert into public.user_roles (user_id, role)
select id, 'petugas'
from auth.users
where email = 'guru@sekolah.sch.id';

commit;
