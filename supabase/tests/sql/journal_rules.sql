-- Uji aturan jurnal yang tidak bisa diuji dari aplikasi.
-- Jalankan di Supabase SQL Editor dengan peran postgres.
-- Semua dibatalkan di akhir (rollback), jadi tidak meninggalkan data.
-- Hasil yang benar: tiga baris "LOLOS".

begin;

-- Pura-pura sebagai guru pertama yang punya profil.
select set_config(
  'request.jwt.claims',
  json_build_object('sub', (select id from public.profiles limit 1), 'role', 'authenticated')::text,
  true
);

create temp table hasil (uji text, status text) on commit drop;

-- 1. Jurnal tidak seimbang ditolak.
do $$
begin
  perform public.post_journal(current_date, 'uji tidak seimbang', 'test', null,
    '[{"account":"1101","debit":1000},{"account":"3101","credit":900}]'::jsonb);
  set constraints all immediate;
  insert into hasil values ('jurnal tidak seimbang ditolak', 'GAGAL: diterima');
exception when others then
  insert into hasil values ('jurnal tidak seimbang ditolak',
    case when sqlerrm like '%tidak seimbang%' then 'LOLOS' else 'GAGAL: ' || sqlerrm end);
end $$;

-- 2. Jurnal satu baris ditolak.
do $$
begin
  perform public.post_journal(current_date, 'uji satu baris', 'test', null,
    '[{"account":"1101","debit":1000}]'::jsonb);
  set constraints all immediate;
  insert into hasil values ('jurnal satu baris ditolak', 'GAGAL: diterima');
exception when others then
  insert into hasil values ('jurnal satu baris ditolak',
    case when sqlerrm like '%dua baris%' then 'LOLOS' else 'GAGAL: ' || sqlerrm end);
end $$;

-- 3. Jurnal seimbang tidak bisa diubah, bahkan oleh postgres.
do $$
declare v_id uuid;
begin
  v_id := public.post_journal(current_date, 'uji ubah', 'test', null,
    '[{"account":"1101","debit":1000},{"account":"3101","credit":1000}]'::jsonb);
  set constraints all immediate;
  update public.journal_lines set debit = 5 where entry_id = v_id and debit > 0;
  insert into hasil values ('jurnal tidak bisa diubah', 'GAGAL: berhasil diubah');
exception when others then
  insert into hasil values ('jurnal tidak bisa diubah',
    case when sqlerrm like '%tidak bisa diubah%' then 'LOLOS' else 'GAGAL: ' || sqlerrm end);
end $$;

select * from hasil;

rollback;
