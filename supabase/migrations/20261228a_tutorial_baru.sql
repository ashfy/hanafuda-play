-- Developer → Tutorial baru (#tutorbaru): berapa pemain masuk, tamat, melewati, minta bantuan, dan berhenti di tiap ronde.
-- Hanya membaca analytics_events (event tut3_* dari tutor3.js). Akun developer tidak dihitung.
create or replace function public.dev_tut3(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare since timestamptz := now() - make_interval(days => least(greatest(coalesce(p_days, 30), 1), 180));
begin
  if not av_admin() then raise exception 'khusus developer'; end if;
  return (
    with ev as (
      select vid, name, case when data->>'r' ~ '^[1-3]$' then (data->>'r')::int end r
      from analytics_events
      where name like 'tut3\_%' and at >= since and (uid is null or uid not in (select user_id from shop_admins))),
    pl as (select vid, max(r) filter (where name = 'tut3_round') mx, bool_or(name = 'tut3_done') dn from ev group by vid)
    select jsonb_build_object(
      'n', (select count(*) from pl where mx is not null),
      'done', (select count(*) from pl where mx is not null and dn),
      'r', (select jsonb_agg(jsonb_build_object('r', g,
        'in', (select count(distinct vid) from ev where name = 'tut3_round' and r = g),
        'ok', (select count(distinct vid) from ev where name = 'tut3_ok' and r = g),
        'skip', (select count(distinct vid) from ev where name = 'tut3_skip' and r = g),
        'help', (select count(distinct vid) from ev where name = 'tut3_help' and r = g),
        'stop', (select count(*) from pl where mx = g and not dn)) order by g) from generate_series(1, 3) g)));
end $$;
revoke all on function public.dev_tut3(int) from public, anon;
grant execute on function public.dev_tut3(int) to authenticated;
