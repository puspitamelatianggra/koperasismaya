-- Unit 5: barang masuk dan stok.
-- Setiap barang masuk = satu batch dengan harga yang disalin dari produk
-- saat itu. Stok tidak bisa diketik: hanya berubah lewat pergerakan
-- (stock_movements) yang dibuat fungsi database. Sisa per batch tidak
-- boleh minus. Produk jasa tidak pernah punya batch.

create type public.stock_movement_type as enum (
  'received',    -- barang masuk
  'sold',        -- terjual
  'damaged',     -- rusak (titipan: dikembalikan ke penitip)
  'returned',    -- dikembalikan ke penitip (sisa makanan, ditarik)
  'lost',        -- hilang
  'adjustment'   -- penyesuaian cek fisik, wajib beralasan
);

create table public.stock_batches (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id),
  quantity_received integer not null check (quantity_received > 0),
  remaining integer not null check (remaining >= 0),
  sale_price integer not null check (sale_price > 0),
  consign_price integer check (consign_price is null or consign_price > 0),
  purchase_price integer check (purchase_price is null or purchase_price > 0),
  received_on date not null default public.school_today(),
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id)
);

create index stock_batches_fifo_idx
  on public.stock_batches (product_id, created_at, id)
  where remaining > 0;

create table public.stock_movements (
  id bigint generated always as identity primary key,
  batch_id uuid not null references public.stock_batches (id),
  product_id uuid not null references public.products (id),
  movement_type public.stock_movement_type not null,
  -- Positif untuk masuk, negatif untuk keluar.
  quantity integer not null check (quantity <> 0),
  reason text check (reason is null or length(reason) <= 300),
  movement_date date not null default public.school_today(),
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id),
  constraint stock_movements_sign check (
    (movement_type = 'received' and quantity > 0)
    or (movement_type in ('sold', 'damaged', 'returned', 'lost') and quantity < 0)
    or movement_type = 'adjustment'
  ),
  constraint stock_movements_adjustment_reason check (
    movement_type <> 'adjustment' or length(trim(coalesce(reason, ''))) > 0
  )
);

create index stock_movements_product_date_idx on public.stock_movements (product_id, movement_date);
create index stock_movements_batch_idx on public.stock_movements (batch_id);

alter table public.stock_batches enable row level security;
alter table public.stock_movements enable row level security;

-- Sisa batch selalu mengikuti pergerakan. Check remaining >= 0 menolak
-- stok minus.
create function public.stock_movements_apply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op <> 'INSERT' then
    raise exception 'Pergerakan stok tidak bisa diubah atau dihapus.' using errcode = 'P0001';
  end if;

  if new.movement_type <> 'received' then
    update public.stock_batches
    set remaining = remaining + new.quantity
    where id = new.batch_id;
  end if;
  return new;
exception
  when check_violation then
    raise exception 'Stok tidak cukup. Periksa jumlahnya.' using errcode = 'P0001';
end;
$$;

create trigger stock_movements_apply
before insert or update or delete on public.stock_movements
for each row execute function public.stock_movements_apply();

create policy "stock_batches: baca oleh semua guru"
on public.stock_batches for select to authenticated using (true);

create policy "stock_movements: baca oleh semua guru"
on public.stock_movements for select to authenticated using (true);

-- Tidak ada penulisan langsung. Semua lewat fungsi.
revoke all on public.stock_batches from anon;
revoke all on public.stock_movements from anon;
revoke insert, update, delete, truncate on public.stock_batches from authenticated;
revoke insert, update, delete, truncate on public.stock_movements from authenticated;

/**
 * Barang masuk titipan oleh petugas terjadwal. Penitip dan harga diambil
 * dari produk dan disalin ke batch.
 */
create function public.record_consignment_receipt(p_product_id uuid, p_quantity integer)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_product public.products;
  v_batch_id uuid;
begin
  perform public.require_on_shift();

  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Jumlah harus lebih dari 0.' using errcode = 'P0001';
  end if;
  if p_quantity > 10000 then
    raise exception 'Jumlah terlalu besar. Periksa lagi angkanya.' using errcode = 'P0001';
  end if;

  select * into v_product from public.products where id = p_product_id;
  if not found then
    raise exception 'Produk tidak ditemukan.' using errcode = 'P0001';
  end if;
  if not v_product.is_active then
    raise exception 'Produk % tidak aktif.', v_product.name using errcode = 'P0001';
  end if;
  if v_product.kind = 'service' then
    raise exception 'Jasa tidak punya stok.' using errcode = 'P0001';
  end if;
  if v_product.owner_type <> 'consignor' then
    raise exception 'Barang milik koperasi dicatat bendahara lewat belanja stok.' using errcode = 'P0001';
  end if;

  insert into public.stock_batches (
    product_id, quantity_received, remaining, sale_price, consign_price, created_by
  ) values (
    v_product.id, p_quantity, p_quantity, v_product.sale_price, v_product.consign_price, auth.uid()
  ) returning id into v_batch_id;

  insert into public.stock_movements (batch_id, product_id, movement_type, quantity, created_by)
  values (v_batch_id, v_product.id, 'received', p_quantity, auth.uid());

  return v_batch_id;
end;
$$;

revoke execute on function public.record_consignment_receipt(uuid, integer) from public, anon;
grant execute on function public.record_consignment_receipt(uuid, integer) to authenticated;

/**
 * Stok per produk. Harga yang tampil ke petugas adalah harga batch
 * terlama yang masih ada stoknya; kalau stok habis, harga produk.
 */
create view public.product_stock
with (security_invoker = true)
as
select
  p.id as product_id,
  coalesce(sum(b.remaining), 0)::integer as on_hand,
  coalesce(
    (select b2.sale_price from public.stock_batches b2
      where b2.product_id = p.id and b2.remaining > 0
      order by b2.created_at, b2.id limit 1),
    p.sale_price
  ) as current_sale_price,
  coalesce(
    (select b2.consign_price from public.stock_batches b2
      where b2.product_id = p.id and b2.remaining > 0
      order by b2.created_at, b2.id limit 1),
    p.consign_price
  ) as current_consign_price
from public.products p
left join public.stock_batches b on b.product_id = p.id and b.remaining > 0
group by p.id;

grant select on public.product_stock to authenticated;
revoke all on public.product_stock from anon;
