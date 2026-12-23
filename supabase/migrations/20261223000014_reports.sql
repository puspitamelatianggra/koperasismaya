-- Unit 16: buku besar dan laporan.
-- Semua angka laporan dihitung dari jurnal untuk rentang tanggal
-- (misalnya satu semester). Hanya untuk ketua, sekretaris, bendahara,
-- dan pimpinan. Pimpinan hanya melihat: tidak ada fungsi tulis yang
-- mengizinkan peran pimpinan.

create function public.ledger_report(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if not public.can_view_ledger() then
    raise exception 'Laporan hanya untuk pengelola dan pimpinan.' using errcode = '42501';
  end if;
  if p_from is null or p_to is null or p_from > p_to then
    raise exception 'Rentang tanggal tidak valid.' using errcode = 'P0001';
  end if;

  with lines as (
    select l.account_code, l.debit, l.credit, l.consignor_id, e.entry_date, e.source_type
    from public.journal_lines l
    join public.journal_entries e on e.id = l.entry_id
  ),
  cash_accounts as (select unnest(array['1101', '1102']) as code)
  select jsonb_build_object(
    'from', p_from,
    'to', p_to,

    -- Arus kas (kas laci + kas bendahara).
    'cash_opening', (
      select coalesce(sum(debit - credit), 0) from lines
      where account_code in (select code from cash_accounts) and entry_date < p_from),
    'cash_closing', (
      select coalesce(sum(debit - credit), 0) from lines
      where account_code in (select code from cash_accounts) and entry_date <= p_to),
    'cash_flows', coalesce((
      select jsonb_agg(jsonb_build_object('source', source_type, 'cash_in', cash_in, 'cash_out', cash_out)
                       order by source_type)
      from (
        select l.source_type, sum(l.debit)::bigint as cash_in, sum(l.credit)::bigint as cash_out
        from lines l
        where l.account_code in (select code from cash_accounts)
          and l.entry_date between p_from and p_to
          -- Perpindahan antar kas (isi laci, serah terima) bukan arus kas.
          and l.source_type not in ('drawer_fill', 'handover')
        group by l.source_type
      ) x), '[]'::jsonb),

    -- Laba rugi periode.
    'income_statement', coalesce((
      select jsonb_agg(jsonb_build_object('code', a.code, 'name', a.name, 'type', a.account_type, 'amount', x.amount)
                       order by a.sort_order)
      from public.accounts a
      join (
        select account_code,
               sum(case when a2.account_type = 'income' then credit - debit else debit - credit end)::bigint as amount
        from lines join public.accounts a2 on a2.code = lines.account_code
        where entry_date between p_from and p_to and a2.account_type in ('income', 'expense')
        group by account_code
      ) x on x.account_code = a.code), '[]'::jsonb),
    'net_profit', (
      select coalesce(sum(case when a.account_type = 'income' then l.credit - l.debit
                               else -(l.debit - l.credit) end), 0)
      from lines l join public.accounts a on a.code = l.account_code
      where l.entry_date between p_from and p_to and a.account_type in ('income', 'expense')),

    -- Posisi akhir periode: harta, utang, modal.
    'balances', coalesce((
      select jsonb_agg(jsonb_build_object('code', a.code, 'name', a.name, 'type', a.account_type, 'balance', x.balance)
                       order by a.sort_order)
      from public.accounts a
      join (
        select account_code,
               sum(case when a2.account_type in ('asset', 'expense') then debit - credit else credit - debit end)::bigint as balance
        from lines join public.accounts a2 on a2.code = lines.account_code
        where entry_date <= p_to and a2.account_type in ('asset', 'liability', 'equity')
        group by account_code
      ) x on x.account_code = a.code), '[]'::jsonb),
    'retained_profit', (
      select coalesce(sum(case when a.account_type = 'income' then l.credit - l.debit
                               else -(l.debit - l.credit) end), 0)
      from lines l join public.accounts a on a.code = l.account_code
      where l.entry_date <= p_to and a.account_type in ('income', 'expense')),

    -- Utang per penitip pada akhir periode.
    'consignor_payables', coalesce((
      select jsonb_agg(jsonb_build_object('consignor_id', c.id, 'name', c.name, 'balance', x.balance) order by c.name)
      from (
        select consignor_id, sum(credit - debit)::bigint as balance
        from lines
        where account_code = '2101' and consignor_id is not null and entry_date <= p_to
        group by consignor_id
        having sum(credit - debit) <> 0
      ) x join public.consignors c on c.id = x.consignor_id), '[]'::jsonb),

    -- Fee petugas periode.
    'fees', coalesce((
      select jsonb_agg(jsonb_build_object('user_id', p.id, 'name', p.full_name, 'days', x.days,
                                          'accrued', x.accrued, 'paid', coalesce(y.paid, 0)) order by p.full_name)
      from (
        select user_id, count(*)::integer as days, sum(amount)::bigint as accrued
        from public.shift_fees where fee_date between p_from and p_to group by user_id
      ) x
      join public.profiles p on p.id = x.user_id
      left join (
        select user_id, sum(amount)::bigint as paid
        from public.fee_payments where payment_date between p_from and p_to group by user_id
      ) y on y.user_id = x.user_id), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

grant execute on function public.ledger_report(date, date) to authenticated;
