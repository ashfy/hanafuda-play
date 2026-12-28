-- Dollar orders (Polar, shop_orders.cur = 'usd', amount in cents) are kept out of the rupiah totals of the analytics dashboard
-- and get their own totals: rev.usd and rev.allusd. Sandbox orders (HPQ-) are not money and are left out.
-- dev_analytics is long and only these expressions change, so it is edited in place; running this twice changes nothing.
do $$
declare d text := pg_get_functiondef('public.dev_analytics(integer)'::regprocedure); f text := 'filter (where cur = ''idr'')';
begin
  if position('allusd' in d) > 0 then return; end if;
  d := replace(d, 'coalesce(sum(amount),0) from shop_orders', 'coalesce(sum(amount) ' || f || ',0) from shop_orders');
  d := replace(d, '    ''pending'', (select count(*) from shop_orders where status = ''pending''',
    '    ''usd'', (select coalesce(sum(amount),0) from shop_orders where status = ''paid'' and order_id like ''HPP-%'' and coalesce(paid_at,created_at) >= since),' || chr(10) ||
    '    ''allusd'', (select coalesce(sum(amount),0) from shop_orders where status = ''paid'' and order_id like ''HPP-%''),' || chr(10) ||
    '    ''pending'', (select count(*) from shop_orders where status = ''pending''');
  if (length(d) - length(replace(d, f, ''))) / length(f) <> 3 or position('allusd' in d) = 0 then
    raise exception 'dev_analytics has changed, edit it by hand';
  end if;
  execute d;
end $$;
