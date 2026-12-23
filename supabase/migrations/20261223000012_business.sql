-- Unit 14: usaha sendiri.
-- Belanja stok oleh bendahara: satu batch dengan harga beli.
--   Jurnal: Persediaan (D) / Kas bendahara (K).
-- Saat terjual, sale_add_item (unit 7) membukukan
--   Kas laci (D) / Penjualan barang koperasi (K) dan
--   Harga pokok (D) / Persediaan (K) sebesar harga beli batch.
-- Biaya bahan jasa (kertas, tinta): Beban bahan jasa (D) / Kas bendahara (K).

create table public.stock_purchases (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null unique references public.stock_batches (id),
  total_amount integer not null check (total_amount > 0),
  receipt_path text,
  note text,
  journal_entry_id uuid not null references public.journal_entries (id),
  purchase_date date not null default public.school_today(),
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id)
);

create table public.service_expenses (
  id uuid primary key default gen_random_uuid(),
  description text not null check (length(trim(description)) > 0),
  amount integer not null check (amount > 0),
  receipt_path text,
  journal_entry_id uuid not null references public.journal_entries (id),
  expense_date date not null default public.school_today(),
  created_at timestamptz not null default now(),
  created_by uuid not null references public.profiles (id)
);

alter table public.stock_purchases enable row level security;
alter table public.service_expenses enable row level security;

create trigger stock_purchases_immutable before update or delete on public.stock_purchases
for each row execute function public.journal_block_changes();
create trigger service_expenses_immutable before update or delete on public.service_expenses
for each row execute function public.journal_block_changes();

create policy "stock_purchases: baca" on public.stock_purchases for select to authenticated
using (public.can_view_ledger());
create policy "service_expenses: baca" on public.service_expenses for select to authenticated
using (public.can_view_ledger());

revoke all on public.stock_purchases, public.service_expenses from anon;
revoke insert, update, delete, truncate on public.stock_purchases, public.service_expenses from authenticated;

create function public.record_stock_purchase(
  p_product_id uuid,
  p_quantity integer,
  p_unit_price integer,
  p_receipt_path text default null,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_product public.products;
  v_total integer;
  v_batch_id uuid;
  v_purchase_id uuid := gen_random_uuid();
  v_entry uuid;
begin
  if not public.has_role('bendahara') then
    raise exception 'Belanja stok dicatat bendahara.' using errcode = '42501';
  end if;
  if p_quantity is null or p_quantity <= 0 or p_unit_price is null or p_unit_price <= 0 then
    raise exception 'Isi jumlah dan harga beli per barang.' using errcode = 'P0001';
  end if;

  select * into v_product from public.products where id = p_product_id;
  if not found or not v_product.is_active then
    raise exception 'Produk tidak ditemukan atau tidak aktif.' using errcode = 'P0001';
  end if;
  if v_product.owner_type <> 'cooperative' or v_product.kind = 'service' then
    raise exception 'Belanja stok hanya untuk barang milik koperasi.' using errcode = 'P0001';
  end if;

  v_total := p_quantity * p_unit_price;
  if public.account_balance('1102') < v_total then
    raise exception 'Kas bendahara tidak cukup untuk belanja %.', v_total using errcode = 'P0001';
  end if;

  insert into public.stock_batches (product_id, quantity_received, remaining, sale_price, purchase_price, created_by)
  values (v_product.id, p_quantity, p_quantity, v_product.sale_price, p_unit_price, auth.uid())
  returning id into v_batch_id;

  insert into public.stock_movements (batch_id, product_id, movement_type, quantity, reason, created_by)
  values (v_batch_id, v_product.id, 'received', p_quantity, 'Belanja stok', auth.uid());

  v_entry := public.post_journal(
    public.school_today(),
    format('Belanja %s %s @%s', p_quantity, v_product.name, p_unit_price),
    'stock_purchase', v_purchase_id,
    jsonb_build_array(
      jsonb_build_object('account', '1201', 'debit', v_total),
      jsonb_build_object('account', '1102', 'credit', v_total)
    )
  );

  insert into public.stock_purchases (id, batch_id, total_amount, receipt_path, note, journal_entry_id, created_by)
  values (v_purchase_id, v_batch_id, v_total, nullif(trim(coalesce(p_receipt_path, '')), ''),
          nullif(trim(coalesce(p_note, '')), ''), v_entry, auth.uid());

  return jsonb_build_object('purchase_id', v_purchase_id, 'batch_id', v_batch_id, 'total', v_total);
end;
$$;

revoke execute on function public.record_stock_purchase(uuid, integer, integer, text, text) from public, anon;
grant execute on function public.record_stock_purchase(uuid, integer, integer, text, text) to authenticated;

create function public.record_service_expense(p_description text, p_amount integer, p_receipt_path text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := gen_random_uuid();
  v_entry uuid;
begin
  if not public.has_role('bendahara') then
    raise exception 'Biaya bahan jasa dicatat bendahara.' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_description, ''))) = 0 then
    raise exception 'Isi nama bahan, misalnya kertas HVS 1 rim.' using errcode = 'P0001';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Isi jumlah biaya.' using errcode = 'P0001';
  end if;
  if public.account_balance('1102') < p_amount then
    raise exception 'Kas bendahara tidak cukup.' using errcode = 'P0001';
  end if;

  v_entry := public.post_journal(
    public.school_today(), 'Bahan jasa: ' || trim(p_description), 'service_expense', v_id,
    jsonb_build_array(
      jsonb_build_object('account', '5202', 'debit', p_amount),
      jsonb_build_object('account', '1102', 'credit', p_amount)
    )
  );

  insert into public.service_expenses (id, description, amount, receipt_path, journal_entry_id, created_by)
  values (v_id, trim(p_description), p_amount, nullif(trim(coalesce(p_receipt_path, '')), ''), v_entry, auth.uid());
  return v_id;
end;
$$;

revoke execute on function public.record_service_expense(text, integer, text) from public, anon;
grant execute on function public.record_service_expense(text, integer, text) to authenticated;

/**
 * Ringkasan usaha sendiri untuk rentang tanggal (default: semua).
 * Laba kotor barang = penjualan barang koperasi - harga pokok.
 */
create function public.business_summary(p_from date default null, p_to date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_from date := coalesce(p_from, '1900-01-01');
  v_to date := coalesce(p_to, '2999-12-31');
  v_sales bigint;
  v_cogs bigint;
  v_service bigint;
  v_service_cost bigint;
  v_loss bigint;
begin
  if not public.can_view_ledger() then
    raise exception 'Hanya pengelola dan pimpinan.' using errcode = '42501';
  end if;

  select
    coalesce(sum(case when l.account_code = '4102' then l.credit - l.debit end), 0),
    coalesce(sum(case when l.account_code = '5101' then l.debit - l.credit end), 0),
    coalesce(sum(case when l.account_code = '4103' then l.credit - l.debit end), 0),
    coalesce(sum(case when l.account_code = '5202' then l.debit - l.credit end), 0),
    coalesce(sum(case when l.account_code = '5204' then l.debit - l.credit end), 0)
  into v_sales, v_cogs, v_service, v_service_cost, v_loss
  from public.journal_lines l
  join public.journal_entries e on e.id = l.entry_id
  where e.entry_date between v_from and v_to;

  return jsonb_build_object(
    'goods_sales', v_sales,
    'cogs', v_cogs,
    'gross_profit', v_sales - v_cogs,
    'service_income', v_service,
    'service_costs', v_service_cost,
    'goods_losses', v_loss,
    'inventory_value', public.account_balance('1201')
  );
end;
$$;

grant execute on function public.business_summary(date, date) to authenticated;
