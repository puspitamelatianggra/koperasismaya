-- Unit 3: produk dan SKU.
-- Harga di tabel produk adalah harga untuk barang masuk berikutnya.
-- Harga yang dipakai saat menjual disalin ke batch (unit 5), sehingga
-- perubahan harga tidak mengubah catatan lama.

create type public.product_kind as enum ('food', 'drink', 'stationery', 'service');
create type public.owner_type as enum ('consignor', 'cooperative');
create type public.payment_schedule as enum ('daily', 'weekly');

-- Satu nomor urut per jenis. Nomor yang sudah diambil tidak dipakai ulang.
create sequence public.sku_food_seq;
create sequence public.sku_drink_seq;
create sequence public.sku_stationery_seq;
create sequence public.sku_service_seq;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  name text not null check (length(trim(name)) between 1 and 100),
  kind public.product_kind not null,
  owner_type public.owner_type not null,
  consignor_id uuid references public.consignors (id),
  consign_price integer check (consign_price is null or consign_price > 0),
  sale_price integer not null check (sale_price > 0),
  payment_schedule public.payment_schedule,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id),
  updated_at timestamptz not null default now(),
  updated_by uuid not null references public.profiles (id),

  -- Titipan wajib punya penitip, harga setor, dan jadwal bayar.
  -- Milik koperasi tidak punya ketiganya.
  constraint products_consignor_fields check (
    (owner_type = 'consignor'
      and consignor_id is not null
      and consign_price is not null
      and payment_schedule is not null)
    or
    (owner_type = 'cooperative'
      and consignor_id is null
      and consign_price is null
      and payment_schedule is null)
  ),
  -- Jasa selalu milik koperasi.
  constraint products_service_is_cooperative check (
    kind <> 'service' or owner_type = 'cooperative'
  ),
  -- Harga setor tidak boleh melebihi harga jual.
  constraint products_consign_price_not_above_sale check (
    consign_price is null or consign_price <= sale_price
  )
);

create index products_consignor_id_idx on public.products (consignor_id);

create table public.product_price_history (
  id bigint generated always as identity primary key,
  product_id uuid not null references public.products (id),
  old_sale_price integer,
  new_sale_price integer not null,
  old_consign_price integer,
  new_consign_price integer,
  changed_at timestamptz not null default now(),
  changed_by uuid not null references public.profiles (id)
);

create index product_price_history_product_idx
  on public.product_price_history (product_id, changed_at desc);
create index product_price_history_changed_at_idx
  on public.product_price_history (changed_at desc);

alter table public.products enable row level security;
alter table public.product_price_history enable row level security;

-- security definer supaya nomor urut SKU hanya bisa diambil lewat trigger ini.
create function public.products_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Harus masuk dulu.' using errcode = '42501';
  end if;

  if tg_op = 'INSERT' then
    new.sku := case new.kind
      when 'food' then 'MKN-' || lpad(nextval('public.sku_food_seq')::text, 3, '0')
      when 'drink' then 'MNM-' || lpad(nextval('public.sku_drink_seq')::text, 3, '0')
      when 'stationery' then 'ATK-' || lpad(nextval('public.sku_stationery_seq')::text, 3, '0')
      when 'service' then 'JSA-' || lpad(nextval('public.sku_service_seq')::text, 3, '0')
    end;
    new.created_at := now();
    new.created_by := auth.uid();
  else
    -- SKU, jenis, pemilik, dan penitip tidak berubah. Produk lain
    -- didaftarkan sebagai produk baru.
    if new.sku is distinct from old.sku
      or new.kind is distinct from old.kind
      or new.owner_type is distinct from old.owner_type
      or new.consignor_id is distinct from old.consignor_id then
      raise exception 'SKU, jenis, pemilik, dan penitip tidak bisa diubah. Daftarkan sebagai produk baru.'
        using errcode = 'P0001';
    end if;
    new.id := old.id;
    new.created_at := old.created_at;
    new.created_by := old.created_by;
  end if;

  new.name := trim(new.name);
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end;
$$;

create trigger products_before_write
before insert or update on public.products
for each row execute function public.products_before_write();

create function public.products_log_price()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT'
    or new.sale_price is distinct from old.sale_price
    or new.consign_price is distinct from old.consign_price then
    insert into public.product_price_history (
      product_id, old_sale_price, new_sale_price,
      old_consign_price, new_consign_price, changed_by
    ) values (
      new.id,
      case when tg_op = 'UPDATE' then old.sale_price end,
      new.sale_price,
      case when tg_op = 'UPDATE' then old.consign_price end,
      new.consign_price,
      auth.uid()
    );
  end if;
  return null;
end;
$$;

create trigger products_log_price
after insert or update on public.products
for each row execute function public.products_log_price();

-- Semua guru yang masuk bisa melihat produk (petugas butuh untuk
-- mencatat). Hanya ketua dan sekretaris yang menambah dan mengubah.
create function public.can_manage_products()
returns boolean
language sql
stable
as $$
  select public.has_role('ketua') or public.has_role('sekretaris');
$$;

create policy "products: baca oleh semua guru"
on public.products for select to authenticated
using (true);

create policy "products: tambah oleh ketua/sekretaris"
on public.products for insert to authenticated
with check (public.can_manage_products());

create policy "products: ubah oleh ketua/sekretaris"
on public.products for update to authenticated
using (public.can_manage_products())
with check (public.can_manage_products());

create policy "product_price_history: baca oleh semua guru"
on public.product_price_history for select to authenticated
using (true);

-- Nama penitip boleh dilihat semua guru (untuk barang masuk dan bayar
-- harian). Nomor HP dan rekening tetap hanya untuk pengelola.
create view public.consignor_names
with (security_invoker = false)
as select id, name, is_active from public.consignors;

revoke all on public.consignor_names from anon;
grant select on public.consignor_names to authenticated;

revoke all on public.products from anon;
revoke all on public.product_price_history from anon;
revoke delete, truncate on public.products from authenticated;
revoke insert, update, delete, truncate on public.product_price_history from authenticated;
