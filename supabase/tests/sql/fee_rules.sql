-- Uji rumus fee: fee sebulan = hari jaga selesai x nominal.
-- Jalankan di Supabase SQL Editor dengan peran postgres.
-- Semua dibatalkan di akhir (rollback). Hasil yang benar: "LOLOS".

begin;

-- Pura-pura sebagai petugas pertama.
select set_config(
  'request.jwt.claims',
  json_build_object(
    'sub', (select user_id from public.user_roles where role = 'petugas' limit 1),
    'role', 'authenticated'
  )::text,
  true
);

update public.settings set value = 5000 where key = 'shift_fee';

-- Jadwal: petugas pertama sebagai petugas utama.
insert into public.shifts (shift_date, main_user_id, created_by, updated_by)
select d, (select user_id from public.user_roles where role = 'petugas' limit 1),
       (select user_id from public.user_roles where role = 'petugas' limit 1),
       (select user_id from public.user_roles where role = 'petugas' limit 1)
from (values ('2099-02-02'::date), ('2099-02-03'::date), ('2099-02-04'::date), ('2099-03-01'::date)) as t(d);

-- Tiga hari jaga selesai di bulan Februari 2099.
insert into public.cash_closings (closing_date, expected_amount, counted_amount, created_by)
select d, 0, 0, (select user_id from public.user_roles where role = 'petugas' limit 1)
from (values ('2099-02-02'::date), ('2099-02-03'::date), ('2099-02-04'::date)) as t(d);

-- Satu hari di bulan lain tidak dihitung untuk Februari.
insert into public.cash_closings (closing_date, expected_amount, counted_amount, created_by)
values ('2099-03-01', 0, 0, (select user_id from public.user_roles where role = 'petugas' limit 1));

select
  case when days = 3 and month_amount = 15000 and outstanding = total_accrued
    then 'LOLOS'
    else format('GAGAL: hari %s, fee bulan %s', days, month_amount)
  end as hasil
from public.fee_summary('2099-02-01')
where user_id = (select user_id from public.user_roles where role = 'petugas' limit 1);

rollback;
