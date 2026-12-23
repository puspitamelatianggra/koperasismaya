-- Unit 17: ringkasan ketua dan "Perlu dicek".
-- Mengumpulkan hal yang perlu dilihat ketua:
--   * selisih kas yang belum selesai (semua tanggal),
--   * hari jaga yang lewat tanpa tutup kas,
--   * koreksi (pembatalan penjualan dan barang masuk),
--   * perubahan harga produk.
-- Koreksi, perubahan harga, dan tutup kas terlewat: p_days hari terakhir.

create function public.needs_attention(p_days integer default 14)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_since date := public.school_today() - p_days;
begin
  if not (public.has_role('ketua') or public.has_role('sekretaris') or public.has_role('bendahara')) then
    raise exception 'Hanya pengelola.' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'cash_differences', coalesce((
      select jsonb_agg(jsonb_build_object(
        'closing_id', s.id, 'date', s.closing_date, 'difference', s.difference, 'note', s.note,
        'closed_by', p.full_name) order by s.closing_date desc)
      from public.cash_closing_status s
      join public.profiles p on p.id = s.created_by
      where not s.is_settled), '[]'::jsonb),

    'missed_closings', coalesce((
      select jsonb_agg(jsonb_build_object(
        'date', sh.shift_date, 'main', pm.full_name, 'backup', pb.full_name) order by sh.shift_date desc)
      from public.shifts sh
      join public.profiles pm on pm.id = sh.main_user_id
      left join public.profiles pb on pb.id = sh.backup_user_id
      where sh.shift_date >= v_since
        and sh.shift_date < public.school_today()
        and not exists (select 1 from public.cash_closings c where c.closing_date = sh.shift_date)), '[]'::jsonb),

    'corrections', coalesce((
      select jsonb_agg(x order by x ->> 'at' desc) from (
        select jsonb_build_object(
          'kind', 'sale', 'at', v.created_at, 'by', p.full_name, 'reason', v.reason,
          'amount', s.total_amount, 'after_closing', v.after_closing, 'record_date', s.sale_date) as x
        from public.sale_voids v
        join public.sales s on s.id = v.sale_id
        join public.profiles p on p.id = v.created_by
        where v.created_at >= v_since
        union all
        select jsonb_build_object(
          'kind', 'receipt', 'at', v.created_at, 'by', p.full_name, 'reason', v.reason,
          'amount', null, 'after_closing', v.after_closing, 'record_date', b.received_on,
          'product', pr.name, 'quantity', b.quantity_received)
        from public.receipt_voids v
        join public.stock_batches b on b.id = v.batch_id
        join public.products pr on pr.id = b.product_id
        join public.profiles p on p.id = v.created_by
        where v.created_at >= v_since
      ) y), '[]'::jsonb),

    'price_changes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'at', h.changed_at, 'by', p.full_name, 'product', pr.name, 'sku', pr.sku,
        'old_sale', h.old_sale_price, 'new_sale', h.new_sale_price,
        'old_consign', h.old_consign_price, 'new_consign', h.new_consign_price) order by h.changed_at desc)
      from public.product_price_history h
      join public.products pr on pr.id = h.product_id
      join public.profiles p on p.id = h.changed_by
      where h.old_sale_price is not null and h.changed_at >= v_since), '[]'::jsonb),

    'today', jsonb_build_object(
      'sales', (select coalesce(sum(s.total_amount), 0) from public.sales s
                where s.sale_date = public.school_today()
                  and not exists (select 1 from public.sale_voids v where v.sale_id = s.id)),
      'drawer', public.account_balance('1101'),
      'treasurer', public.account_balance('1102'),
      'consignor_payable', public.account_balance('2101'),
      'closed', public.is_day_closed(null)
    )
  );
end;
$$;

grant execute on function public.needs_attention(integer) to authenticated;
