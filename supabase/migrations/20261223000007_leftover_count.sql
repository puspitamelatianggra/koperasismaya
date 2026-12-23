-- Unit 8: hitung sisa makanan.
-- Petugas mengisi sisa dan rusak per makanan sebelum tutup kas.
-- Terjual = stok - sisa - rusak, dicatat sebagai penjualan (jurnal sama
-- dengan unit 7). Untuk titipan: sisa dibawa pulang penitip ('returned'),
-- rusak dikembalikan dan tidak dibayar ('damaged'). Untuk makanan milik
-- koperasi: sisa tetap di stok, rusak menjadi beban koperasi.

create table public.leftover_counts (
  id uuid primary key default gen_random_uuid(),
  count_date date not null default public.school_today(),
  sale_id uuid references public.sales (id),
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id)
);

create index leftover_counts_date_idx on public.leftover_counts (count_date);

create table public.leftover_count_lines (
  id bigint generated always as identity primary key,
  count_id uuid not null references public.leftover_counts (id),
  product_id uuid not null references public.products (id),
  on_hand integer not null check (on_hand >= 0),
  leftover integer not null check (leftover >= 0),
  damaged integer not null check (damaged >= 0),
  sold integer not null check (sold >= 0),
  constraint leftover_count_lines_sum check (sold + leftover + damaged = on_hand)
);

create index leftover_count_lines_count_idx on public.leftover_count_lines (count_id);

alter table public.leftover_counts enable row level security;
alter table public.leftover_count_lines enable row level security;

-- Hitungan tidak bisa diubah. Pengecualian: mengisi rujukan penjualan
-- sekali, saat hitungan dibuat.
create function public.leftover_counts_guard()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE'
    and old.sale_id is null
    and new.sale_id is not null
    and (to_jsonb(new) - 'sale_id') = (to_jsonb(old) - 'sale_id') then
    return new;
  end if;
  raise exception 'Hitung sisa tidak bisa diubah atau dihapus. Buat koreksi.' using errcode = 'P0001';
end;
$$;

create trigger leftover_counts_immutable
before update or delete on public.leftover_counts
for each row execute function public.leftover_counts_guard();

create trigger leftover_count_lines_immutable
before update or delete on public.leftover_count_lines
for each row execute function public.journal_block_changes();

create policy "leftover_counts: baca"
on public.leftover_counts for select to authenticated
using (public.can_view_ledger() or public.has_role('petugas'));

create policy "leftover_count_lines: baca"
on public.leftover_count_lines for select to authenticated
using (exists (select 1 from public.leftover_counts c where c.id = count_id));

revoke all on public.leftover_counts from anon;
revoke all on public.leftover_count_lines from anon;
revoke insert, update, delete, truncate on public.leftover_counts from authenticated;
revoke insert, update, delete, truncate on public.leftover_count_lines from authenticated;

/**
 * Mengeluarkan barang dari stok, batch terlama dulu, tanpa penjualan.
 * Mengembalikan nilai harga beli yang keluar (untuk barang koperasi).
 */
create function public.stock_remove_fifo(
  p_product_id uuid,
  p_quantity integer,
  p_type public.stock_movement_type,
  p_reason text default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_batch public.stock_batches;
  v_need integer := p_quantity;
  v_take integer;
  v_cost integer := 0;
begin
  if p_quantity <= 0 then
    return 0;
  end if;

  for v_batch in
    select * from public.stock_batches
    where product_id = p_product_id and remaining > 0
    order by created_at, id
    for update
  loop
    exit when v_need = 0;
    v_take := least(v_need, v_batch.remaining);
    insert into public.stock_movements (batch_id, product_id, movement_type, quantity, reason, created_by)
    values (v_batch.id, p_product_id, p_type, -v_take, p_reason, auth.uid());
    v_cost := v_cost + v_take * coalesce(v_batch.purchase_price, 0);
    v_need := v_need - v_take;
  end loop;

  if v_need > 0 then
    raise exception 'Stok tidak cukup.' using errcode = 'P0001';
  end if;
  return v_cost;
end;
$$;

revoke execute on function public.stock_remove_fifo(uuid, integer, public.stock_movement_type, text)
  from public, anon, authenticated;

/**
 * Hitung sisa makanan oleh petugas terjadwal.
 * p_items: [{"product_id": "...", "leftover": 3, "damaged": 0}, ...]
 */
create function public.record_leftover_count(p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count_id uuid;
  v_sale_id uuid;
  v_item jsonb;
  v_product public.products;
  v_on_hand integer;
  v_leftover integer;
  v_damaged integer;
  v_sold integer;
  v_sale_lines jsonb := '[]'::jsonb;
  v_loss_lines jsonb := '[]'::jsonb;
  v_cost integer;
  v_total integer := 0;
  v_seen uuid[] := '{}';
begin
  perform public.require_on_shift();

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Isi sisa paling sedikit satu makanan.' using errcode = 'P0001';
  end if;

  insert into public.leftover_counts (created_by) values (auth.uid()) returning id into v_count_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_product from public.products where id = (v_item ->> 'product_id')::uuid;
    if not found then
      raise exception 'Produk tidak ditemukan.' using errcode = 'P0001';
    end if;
    if v_product.kind <> 'food' then
      raise exception '% bukan makanan. Catat lewat penjualan biasa.', v_product.name using errcode = 'P0001';
    end if;
    if v_product.id = any (v_seen) then
      raise exception '% diisi dua kali.', v_product.name using errcode = 'P0001';
    end if;
    v_seen := v_seen || v_product.id;

    v_leftover := coalesce((v_item ->> 'leftover')::integer, 0);
    v_damaged := coalesce((v_item ->> 'damaged')::integer, 0);
    if v_leftover < 0 or v_damaged < 0 then
      raise exception 'Sisa dan rusak tidak boleh minus.' using errcode = 'P0001';
    end if;

    select coalesce(sum(remaining), 0) into v_on_hand
    from public.stock_batches where product_id = v_product.id;

    v_sold := v_on_hand - v_leftover - v_damaged;
    if v_sold < 0 then
      raise exception 'Sisa dan rusak % (% + %) lebih banyak dari stok %.',
        v_product.name, v_leftover, v_damaged, v_on_hand using errcode = 'P0001';
    end if;

    insert into public.leftover_count_lines (count_id, product_id, on_hand, leftover, damaged, sold)
    values (v_count_id, v_product.id, v_on_hand, v_leftover, v_damaged, v_sold);

    if v_sold > 0 then
      if v_sale_id is null then
        insert into public.sales (sale_method, total_amount, created_by)
        values ('leftover_count', 0, auth.uid())
        returning id into v_sale_id;
      end if;
      v_sale_lines := v_sale_lines || public.sale_add_item(v_sale_id, v_product.id, v_sold);
    end if;

    if v_product.owner_type = 'consignor' then
      -- Titipan: rusak dikembalikan tanpa dibayar, sisa dibawa pulang.
      perform public.stock_remove_fifo(v_product.id, v_damaged, 'damaged', 'Rusak, dikembalikan ke penitip');
      perform public.stock_remove_fifo(v_product.id, v_leftover, 'returned', 'Sisa dibawa pulang penitip');
    else
      -- Milik koperasi: sisa tetap di stok, rusak menjadi beban.
      v_cost := public.stock_remove_fifo(v_product.id, v_damaged, 'damaged', 'Rusak');
      if v_cost > 0 then
        v_loss_lines := v_loss_lines || jsonb_build_array(
          jsonb_build_object('account', '5204', 'debit', v_cost),
          jsonb_build_object('account', '1201', 'credit', v_cost)
        );
      end if;
    end if;
  end loop;

  if v_sale_id is not null then
    v_total := public.sale_finish(v_sale_id, v_sale_lines, 'Penjualan makanan (hitung sisa)');
    update public.leftover_counts set sale_id = v_sale_id where id = v_count_id;
  end if;

  if jsonb_array_length(v_loss_lines) > 0 then
    perform public.post_journal(public.school_today(), 'Makanan koperasi rusak', 'leftover_count', v_count_id, v_loss_lines);
  end if;

  return jsonb_build_object('count_id', v_count_id, 'sale_id', v_sale_id, 'total', v_total);
end;
$$;

revoke execute on function public.record_leftover_count(jsonb) from public, anon;
grant execute on function public.record_leftover_count(jsonb) to authenticated;
