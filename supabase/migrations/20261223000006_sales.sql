-- Unit 7: penjualan.
-- Satu penjualan = satu jurnal. Semua dibuat dalam satu fungsi, jadi
-- penjualan, pengurangan stok, dan jurnal berhasil atau gagal bersama.
-- Batch terlama terjual lebih dulu; satu barang bisa terbagi ke dua
-- batch dengan harga berbeda. Harga diambil dari batch, bukan dari layar.
--
-- Jurnal per barang:
--   Titipan:        Kas laci (D) jual / Utang penitip (K) setor
--                                     / Pendapatan titipan (K) selisih
--   Milik koperasi: Kas laci (D) / Penjualan barang koperasi (K)
--                   Harga pokok (D) / Persediaan (K) sebesar harga beli
--   Jasa:           Kas laci (D) / Pendapatan jasa (K)

create type public.sale_method as enum ('per_purchase', 'leftover_count');

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  sale_date date not null default public.school_today(),
  sale_method public.sale_method not null,
  total_amount integer not null check (total_amount >= 0),
  journal_entry_id uuid references public.journal_entries (id),
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id)
);

create index sales_date_idx on public.sales (sale_date, created_at);
create index sales_created_by_idx on public.sales (created_by, sale_date);

create table public.sale_lines (
  id bigint generated always as identity primary key,
  sale_id uuid not null references public.sales (id),
  product_id uuid not null references public.products (id),
  batch_id uuid references public.stock_batches (id),
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price > 0),
  consign_price integer,
  purchase_price integer,
  line_total integer not null,
  constraint sale_lines_total check (line_total = quantity * unit_price)
);

create index sale_lines_sale_idx on public.sale_lines (sale_id);
create index sale_lines_product_idx on public.sale_lines (product_id);

alter table public.sales enable row level security;
alter table public.sale_lines enable row level security;

-- Penjualan tidak bisa diubah atau dihapus. Satu-satunya pengecualian:
-- mengisi total dan rujukan jurnal sekali, saat penjualan dibuat.
create function public.sales_guard()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE'
    and old.journal_entry_id is null
    and new.journal_entry_id is not null
    and (to_jsonb(new) - 'total_amount' - 'journal_entry_id')
      = (to_jsonb(old) - 'total_amount' - 'journal_entry_id') then
    return new;
  end if;
  raise exception 'Penjualan tidak bisa diubah atau dihapus. Buat koreksi.' using errcode = 'P0001';
end;
$$;

create trigger sales_immutable
before update or delete on public.sales
for each row execute function public.sales_guard();

create trigger sale_lines_immutable
before update or delete on public.sale_lines
for each row execute function public.journal_block_changes();

-- Pengelola melihat semua penjualan; petugas melihat penjualan hari
-- ini dan catatannya sendiri.
create policy "sales: baca"
on public.sales for select to authenticated
using (
  public.can_view_ledger()
  or created_by = auth.uid()
  or (public.has_role('petugas') and sale_date = public.school_today())
);

create policy "sale_lines: baca"
on public.sale_lines for select to authenticated
using (exists (select 1 from public.sales s where s.id = sale_id));

revoke all on public.sales from anon;
revoke all on public.sale_lines from anon;
revoke insert, update, delete, truncate on public.sales from authenticated;
revoke insert, update, delete, truncate on public.sale_lines from authenticated;

/**
 * Menjual satu produk ke dalam penjualan yang sudah dibuat. Mengurangi
 * stok dari batch terlama dan mengembalikan baris jurnalnya.
 * Tidak bisa dipanggil langsung dari aplikasi.
 */
create function public.sale_add_item(p_sale_id uuid, p_product_id uuid, p_quantity integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_product public.products;
  v_batch public.stock_batches;
  v_need integer := p_quantity;
  v_take integer;
  v_lines jsonb := '[]'::jsonb;
  v_available integer;
  v_amount integer;
begin
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Jumlah harus lebih dari 0.' using errcode = 'P0001';
  end if;

  select * into v_product from public.products where id = p_product_id;
  if not found then
    raise exception 'Produk tidak ditemukan.' using errcode = 'P0001';
  end if;
  if not v_product.is_active then
    raise exception '% tidak aktif.', v_product.name using errcode = 'P0001';
  end if;

  -- Jasa: tidak ada stok, harga dari produk.
  if v_product.kind = 'service' then
    v_amount := p_quantity * v_product.sale_price;
    insert into public.sale_lines (sale_id, product_id, quantity, unit_price, line_total)
    values (p_sale_id, v_product.id, p_quantity, v_product.sale_price, v_amount);
    return jsonb_build_array(
      jsonb_build_object('account', '1101', 'debit', v_amount),
      jsonb_build_object('account', '4103', 'credit', v_amount)
    );
  end if;

  select coalesce(sum(remaining), 0) into v_available
  from public.stock_batches where product_id = v_product.id;
  if v_available < p_quantity then
    raise exception 'Stok % tidak cukup: tersedia %, diminta %.', v_product.name, v_available, p_quantity
      using errcode = 'P0001';
  end if;

  for v_batch in
    select * from public.stock_batches
    where product_id = v_product.id and remaining > 0
    order by created_at, id
    for update
  loop
    exit when v_need = 0;
    v_take := least(v_need, v_batch.remaining);
    v_amount := v_take * v_batch.sale_price;

    insert into public.sale_lines (
      sale_id, product_id, batch_id, quantity, unit_price, consign_price, purchase_price, line_total
    ) values (
      p_sale_id, v_product.id, v_batch.id, v_take, v_batch.sale_price,
      v_batch.consign_price, v_batch.purchase_price, v_amount
    );

    insert into public.stock_movements (batch_id, product_id, movement_type, quantity, created_by)
    values (v_batch.id, v_product.id, 'sold', -v_take, auth.uid());

    v_lines := v_lines || jsonb_build_array(jsonb_build_object('account', '1101', 'debit', v_amount));

    if v_product.owner_type = 'consignor' then
      v_lines := v_lines || jsonb_build_array(
        jsonb_build_object('account', '2101', 'credit', v_take * v_batch.consign_price,
                           'consignor_id', v_product.consignor_id),
        jsonb_build_object('account', '4101', 'credit', v_amount - v_take * v_batch.consign_price)
      );
    else
      v_lines := v_lines || jsonb_build_array(jsonb_build_object('account', '4102', 'credit', v_amount));
      if v_batch.purchase_price is not null then
        v_lines := v_lines || jsonb_build_array(
          jsonb_build_object('account', '5101', 'debit', v_take * v_batch.purchase_price),
          jsonb_build_object('account', '1201', 'credit', v_take * v_batch.purchase_price)
        );
      end if;
    end if;

    v_need := v_need - v_take;
  end loop;

  return v_lines;
end;
$$;

revoke execute on function public.sale_add_item(uuid, uuid, integer) from public, anon, authenticated;

/** Menyelesaikan penjualan: menghitung total dan membuat jurnalnya. */
create function public.sale_finish(p_sale_id uuid, p_lines jsonb, p_description text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total integer;
  v_entry uuid;
begin
  select coalesce(sum(line_total), 0) into v_total from public.sale_lines where sale_id = p_sale_id;
  if v_total = 0 then
    raise exception 'Penjualan kosong.' using errcode = 'P0001';
  end if;

  v_entry := public.post_journal(public.school_today(), p_description, 'sale', p_sale_id, p_lines);

  update public.sales set total_amount = v_total, journal_entry_id = v_entry where id = p_sale_id;

  return v_total;
end;
$$;

revoke execute on function public.sale_finish(uuid, jsonb, text) from public, anon, authenticated;

/**
 * Catat penjualan per pembelian (barang awet dan jasa) oleh petugas terjadwal.
 * p_items: [{"product_id": "...", "quantity": 2}, ...]
 * Mengembalikan id penjualan dan total resmi.
 */
create function public.record_sale(p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sale_id uuid;
  v_item jsonb;
  v_lines jsonb := '[]'::jsonb;
  v_total integer;
  v_kind public.product_kind;
begin
  perform public.require_on_shift();

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Pilih paling sedikit satu barang.' using errcode = 'P0001';
  end if;

  insert into public.sales (sale_method, total_amount, created_by)
  values ('per_purchase', 0, auth.uid())
  returning id into v_sale_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select kind into v_kind from public.products where id = (v_item ->> 'product_id')::uuid;
    if v_kind = 'food' then
      raise exception 'Makanan harian dicatat lewat hitung sisa, bukan per pembelian.' using errcode = 'P0001';
    end if;
    v_lines := v_lines || public.sale_add_item(
      v_sale_id, (v_item ->> 'product_id')::uuid, (v_item ->> 'quantity')::integer
    );
  end loop;

  v_total := public.sale_finish(v_sale_id, v_lines, 'Penjualan');
  return jsonb_build_object('sale_id', v_sale_id, 'total', v_total);
end;
$$;

revoke execute on function public.record_sale(jsonb) from public, anon;
grant execute on function public.record_sale(jsonb) to authenticated;
