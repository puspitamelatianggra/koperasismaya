-- Unit 9: barang hilang, pengembalian, dan cek stok fisik.
-- Semua oleh petugas terjadwal, wajib beralasan, tercatat dengan nama
-- dan waktu. Jurnal:
--   Titipan hilang:      Beban titipan hilang (D) / Utang penitip (K)
--                        sebesar harga setor (penitip tetap dibayar).
--   Titipan rusak/ditarik: tanpa jurnal (barang kembali ke penitip).
--   Koperasi hilang/rusak: Beban barang koperasi (D) / Persediaan (K)
--                        sebesar harga beli.
--   Cek fisik lebih:     stok ditambah ke batch terbaru; barang koperasi
--                        Persediaan (D) / Beban barang koperasi (K).

/**
 * Mengeluarkan barang (batch terlama dulu) dan mengembalikan baris
 * jurnal kerugiannya. Tidak bisa dipanggil dari aplikasi.
 */
create function public.stock_write_off(
  p_product_id uuid,
  p_quantity integer,
  p_type public.stock_movement_type,
  p_reason text
)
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
begin
  select * into v_product from public.products where id = p_product_id;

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

    if v_product.owner_type = 'consignor' and p_type = 'lost' then
      v_lines := v_lines || jsonb_build_array(
        jsonb_build_object('account', '5203', 'debit', v_take * v_batch.consign_price),
        jsonb_build_object('account', '2101', 'credit', v_take * v_batch.consign_price,
                           'consignor_id', v_product.consignor_id)
      );
    elsif v_product.owner_type = 'cooperative' and v_batch.purchase_price is not null then
      v_lines := v_lines || jsonb_build_array(
        jsonb_build_object('account', '5204', 'debit', v_take * v_batch.purchase_price),
        jsonb_build_object('account', '1201', 'credit', v_take * v_batch.purchase_price)
      );
    end if;

    v_need := v_need - v_take;
  end loop;

  if v_need > 0 then
    raise exception 'Stok % tidak cukup.', v_product.name using errcode = 'P0001';
  end if;
  return v_lines;
end;
$$;

revoke execute on function public.stock_write_off(uuid, integer, public.stock_movement_type, text)
  from public, anon, authenticated;

/**
 * Barang keluar di luar penjualan: hilang, rusak, atau ditarik penitip.
 */
create function public.record_stock_out(
  p_product_id uuid,
  p_type public.stock_movement_type,
  p_quantity integer,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_product public.products;
  v_lines jsonb;
  v_label text;
begin
  perform public.require_on_shift();

  if p_type not in ('lost', 'damaged', 'returned') then
    raise exception 'Jenis barang keluar tidak dikenal.' using errcode = 'P0001';
  end if;
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Jumlah harus lebih dari 0.' using errcode = 'P0001';
  end if;
  if length(trim(coalesce(p_reason, ''))) = 0 then
    raise exception 'Isi alasannya.' using errcode = 'P0001';
  end if;

  select * into v_product from public.products where id = p_product_id;
  if not found or v_product.kind = 'service' then
    raise exception 'Produk tidak punya stok.' using errcode = 'P0001';
  end if;
  if p_type = 'returned' and v_product.owner_type <> 'consignor' then
    raise exception 'Hanya barang titipan yang bisa ditarik penitip.' using errcode = 'P0001';
  end if;

  v_lines := public.stock_write_off(p_product_id, p_quantity, p_type, trim(p_reason));

  v_label := case p_type when 'lost' then 'hilang' when 'damaged' then 'rusak' else 'ditarik penitip' end;
  if jsonb_array_length(v_lines) > 0 then
    perform public.post_journal(
      public.school_today(),
      format('%s %s %s: %s', p_quantity, v_product.name, v_label, trim(p_reason)),
      'stock_out', p_product_id, v_lines
    );
  end if;
end;
$$;

revoke execute on function public.record_stock_out(uuid, public.stock_movement_type, integer, text) from public, anon;
grant execute on function public.record_stock_out(uuid, public.stock_movement_type, integer, text) to authenticated;

/**
 * Cek stok fisik. p_items: [{"product_id": "...", "counted": 12, "reason": "..."}]
 * Kurang dicatat sebagai hilang, lebih sebagai penyesuaian. Alasan wajib
 * kalau ada selisih.
 */
create function public.record_stock_count(p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_product public.products;
  v_counted integer;
  v_on_hand integer;
  v_diff integer;
  v_reason text;
  v_batch public.stock_batches;
  v_lines jsonb := '[]'::jsonb;
  v_changed integer := 0;
begin
  perform public.require_on_shift();

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Isi hasil hitung.' using errcode = 'P0001';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_product from public.products where id = (v_item ->> 'product_id')::uuid;
    if not found or v_product.kind = 'service' then
      raise exception 'Produk tidak punya stok.' using errcode = 'P0001';
    end if;

    v_counted := (v_item ->> 'counted')::integer;
    if v_counted is null or v_counted < 0 then
      raise exception 'Hasil hitung % tidak boleh kosong atau minus.', v_product.name using errcode = 'P0001';
    end if;

    select coalesce(sum(remaining), 0) into v_on_hand from public.stock_batches where product_id = v_product.id;
    v_diff := v_counted - v_on_hand;
    continue when v_diff = 0;

    v_reason := trim(coalesce(v_item ->> 'reason', ''));
    if length(v_reason) = 0 then
      raise exception 'Isi alasan selisih %: tercatat %, dihitung %.', v_product.name, v_on_hand, v_counted
        using errcode = 'P0001';
    end if;
    v_reason := format('Cek fisik: tercatat %s, dihitung %s. %s', v_on_hand, v_counted, v_reason);

    if v_diff < 0 then
      v_lines := v_lines || public.stock_write_off(v_product.id, -v_diff, 'lost', v_reason);
    else
      select * into v_batch from public.stock_batches
      where product_id = v_product.id
      order by created_at desc, id desc limit 1
      for update;
      if not found then
        raise exception '% belum pernah masuk. Catat lewat barang masuk.', v_product.name using errcode = 'P0001';
      end if;
      insert into public.stock_movements (batch_id, product_id, movement_type, quantity, reason, created_by)
      values (v_batch.id, v_product.id, 'adjustment', v_diff, v_reason, auth.uid());
      if v_product.owner_type = 'cooperative' and v_batch.purchase_price is not null then
        v_lines := v_lines || jsonb_build_array(
          jsonb_build_object('account', '1201', 'debit', v_diff * v_batch.purchase_price),
          jsonb_build_object('account', '5204', 'credit', v_diff * v_batch.purchase_price)
        );
      end if;
    end if;
    v_changed := v_changed + 1;
  end loop;

  if jsonb_array_length(v_lines) > 0 then
    perform public.post_journal(public.school_today(), 'Selisih cek stok fisik', 'stock_count', null, v_lines);
  end if;

  return jsonb_build_object('changed', v_changed);
end;
$$;

revoke execute on function public.record_stock_count(jsonb) from public, anon;
grant execute on function public.record_stock_count(jsonb) to authenticated;
