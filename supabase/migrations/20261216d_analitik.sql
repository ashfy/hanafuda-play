-- Analitik sendiri (16 Des 2026): pencatat kunjungan & event game tanpa cookie pihak ketiga,
-- plus dev_analytics() untuk dashboard #analitik (hanya shop_admins).
-- vid = id pengunjung acak di localStorage, sid = sesi (30 menit tanpa aktivitas = sesi baru).

create table if not exists public.analytics_events(
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  vid text not null,
  sid text not null,
  uid uuid,
  acct text,          -- google | guest | none
  name text not null,
  view text,
  data jsonb not null default '{}'::jsonb,
  tz text, lang text,
  dev text,           -- hp | pc
  br text,            -- browser
  pwa boolean not null default false
);
create index if not exists analytics_events_at on public.analytics_events(at);
create index if not exists analytics_events_name_at on public.analytics_events(name, at);
create index if not exists analytics_events_vid_at on public.analytics_events(vid, at);
alter table public.analytics_events enable row level security;
revoke all on public.analytics_events from anon, authenticated;

-- dipanggil browser (anon) lewat /rest/v1/rpc/track_events, maks 40 event per panggilan
create or replace function public.track_events(p jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare c jsonb; e jsonb; n int := 0; v text; s text; u uuid; d jsonb;
begin
  if jsonb_typeof(p) <> 'object' or jsonb_typeof(p->'e') <> 'array' or jsonb_typeof(p->'c') <> 'object' then return 0; end if;
  c := p->'c';
  v := left(coalesce(c->>'v',''), 40); s := left(coalesce(c->>'s',''), 40);
  if v !~ '^[a-z0-9]{6,40}$' or s !~ '^[a-z0-9]{6,40}$' then return 0; end if;
  if coalesce(c->>'u','') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then u := (c->>'u')::uuid; end if;
  for e in select x from jsonb_array_elements(p->'e') x limit 40 loop
    if jsonb_typeof(e) <> 'object' or coalesce(e->>'n','') !~ '^[a-z0-9_]{2,32}$' then continue; end if;
    d := case when jsonb_typeof(e->'d') = 'object' and length((e->'d')::text) <= 1500 then e->'d' else '{}'::jsonb end;
    insert into analytics_events(at, vid, sid, uid, acct, name, view, data, tz, lang, dev, br, pwa)
    values (
      now() - make_interval(secs => least(greatest(coalesce(case when e->>'a' ~ '^[0-9]{1,7}$' then (e->>'a')::int end, 0), 0), 86400)),
      v, s, u, left(c->>'k', 10), e->>'n', left(e->>'w', 30), d,
      left(c->>'z', 40), left(c->>'l', 12), left(c->>'d', 4), left(c->>'b', 16), coalesce((c->>'p')::boolean, false)
    );
    n := n + 1;
  end loop;
  return n;
exception when others then return n;
end $$;
revoke all on function public.track_events(jsonb) from public;
grant execute on function public.track_events(jsonb) to anon, authenticated;

-- dashboard: semua angka dalam satu panggilan, hari dihitung WIB
create or replace function public.dev_analytics(p_days int default 30) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  nd int := least(greatest(coalesce(p_days, 30), 1), 180);
  t0 date := (now() at time zone 'Asia/Jakarta')::date - (nd - 1);
  since timestamptz := (t0::timestamp at time zone 'Asia/Jakarta');
  mk text := to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM');
  r jsonb := '{}'::jsonb;
begin
  if not exists (select 1 from shop_admins where user_id = auth.uid()) then raise exception 'khusus developer'; end if;

  -- event tanpa akun developer
  create temp table ev on commit drop as
    select e.*, (e.at at time zone 'Asia/Jakarta')::date as dy from analytics_events e
    where e.at >= since - interval '31 days' and (e.uid is null or e.uid not in (select user_id from shop_admins));
  create temp table fv on commit drop as
    select vid, min((at at time zone 'Asia/Jakarta')::date) as d0 from analytics_events e where (e.uid is null or e.uid not in (select user_id from shop_admins))
    group by vid;
  create temp table gm on commit drop as  -- pemain = yang memulai/menyelesaikan duel atau tutorial
    select * from ev where name in ('match_start','match_end','online_end','tutorial_start','ranked_match','arena_match','online_create','online_join');

  -- seri harian
  r := r || jsonb_build_object('days', (select jsonb_agg(x order by x->>'d') from (
    select jsonb_build_object(
      'd', g::date,
      'vis', (select count(distinct vid) from ev where dy = g::date),
      'ses', (select count(distinct sid) from ev where dy = g::date),
      'pv',  (select count(*) from ev where dy = g::date and name = 'view'),
      'ply', (select count(distinct vid) from gm where dy = g::date),
      'nv',  (select count(*) from fv where d0 = g::date),
      'duel',(select count(*) from ev where dy = g::date and name in ('match_end','online_end')),
      'nu',  (select count(*) from auth.users where (created_at at time zone 'Asia/Jakarta')::date = g::date),
      'ng',  (select count(*) from auth.users where not coalesce(is_anonymous,false) and (created_at at time zone 'Asia/Jakarta')::date = g::date),
      'rk',  (select count(*) from ranked_matches where p0 not in (select user_id from shop_admins) and (created_at at time zone 'Asia/Jakarta')::date = g::date),
      'ar',  (select count(*) from arena_matches where mkey not like 'dev-%' and coalesce(p0::text,'') not in (select user_id::text from shop_admins) and (created_at at time zone 'Asia/Jakarta')::date = g::date),
      'rp',  (select coalesce(sum(amount),0) from shop_orders where status = 'paid' and (coalesce(paid_at,created_at) at time zone 'Asia/Jakarta')::date = g::date)
    ) x from generate_series(t0, t0 + (nd - 1), interval '1 day') g) q));

  -- 1. pemain
  r := r || jsonb_build_object('players', jsonb_build_object(
    'dau', (select count(distinct vid) from gm where at >= now() - interval '1 day'),
    'wau', (select count(distinct vid) from gm where at >= now() - interval '7 days'),
    'mau', (select count(distinct vid) from gm where at >= now() - interval '30 days'),
    'users', (select count(*) from auth.users),
    'google', (select count(*) from auth.users where not coalesce(is_anonymous,false)),
    'guest', (select count(*) from auth.users where coalesce(is_anonymous,false)),
    'online5', (select count(*) from players where last_seen >= now() - interval '5 minutes'),
    'acct', (select coalesce(jsonb_object_agg(k, n), '{}') from (select coalesce(acct,'none') k, count(distinct vid) n from ev where at >= since group by 1) a)
  ));

  -- 2. retensi (kohort: hari pertama terlihat dalam rentang)
  r := r || jsonb_build_object('ret', (select jsonb_build_object(
      'd1', jsonb_build_object('n', count(*) filter (where d0 <= cur - 1), 'k', count(*) filter (where d0 <= cur - 1 and exists (select 1 from ev where ev.vid = fv.vid and ev.dy = fv.d0 + 1))),
      'd7', jsonb_build_object('n', count(*) filter (where d0 <= cur - 7), 'k', count(*) filter (where d0 <= cur - 7 and exists (select 1 from ev where ev.vid = fv.vid and ev.dy = fv.d0 + 7))),
      'd30', jsonb_build_object('n', count(*) filter (where d0 <= cur - 30), 'k', count(*) filter (where d0 <= cur - 30 and exists (select 1 from analytics_events a where a.vid = fv.vid and (a.at at time zone 'Asia/Jakarta')::date = fv.d0 + 30))))
    from fv, (select (now() at time zone 'Asia/Jakarta')::date cur) c where d0 >= t0 - 30));

  -- 3. main
  r := r || jsonb_build_object('play', jsonb_build_object(
    'modes', jsonb_build_object(
      'story', (select count(*) from ev where at >= since and name = 'match_end' and data->>'mode' = 'story'),
      'bebas', (select count(*) from ev where at >= since and name = 'match_end' and data->>'mode' = 'bebas'),
      'teman', (select count(*) from ev where at >= since and name = 'online_end' and coalesce(data->>'ranked','false') = 'false' and data->>'arena' is null),
      'ranked', (select count(*) from ranked_matches where created_at >= since and p0 not in (select user_id from shop_admins)),
      'arena', (select count(*) from arena_matches where created_at >= since and mkey not like 'dev-%' and coalesce(p0::text,'') not in (select user_id::text from shop_admins)),
      'tutorial', (select count(*) from ev where at >= since and name = 'tutorial_done')),
    'dur', (select jsonb_build_object('ai', round(avg((data->>'dur')::numeric) filter (where name = 'match_end')/1000), 'on', round(avg((data->>'dur')::numeric) filter (where name = 'online_end')/1000))
            from ev where at >= since and data->>'dur' ~ '^[0-9]{1,8}$' and (data->>'dur')::bigint between 20000 and 7200000),
    'res', (select coalesce(jsonb_object_agg(k, n), '{}') from (select data->>'result' k, count(*) n from ev where at >= since and name = 'match_end' group by 1) a)
  ));

  -- 4. arena musim (bulan ini)
  r := r || jsonb_build_object('arena', jsonb_build_object(
    'mkey', mk,
    'mode', (select mode from arena_players where mkey = mk and user_id not in (select user_id from shop_admins) limit 1),
    'n', (select count(*) from arena_players where mkey = mk and user_id not in (select user_id from shop_admins)),
    'tiers', (select jsonb_build_array(count(*) filter (where tier = 0), count(*) filter (where tier = 1), count(*) filter (where tier = 2), count(*) filter (where tier >= 3)) from arena_players where mkey = mk and user_id not in (select user_id from shop_admins)),
    'games', (select coalesce(sum(games),0) from arena_players where mkey = mk and user_id not in (select user_id from shop_admins)),
    'bot', (select count(*) filter (where bot) from arena_matches where mkey = mk and coalesce(p0::text,'') not in (select user_id::text from shop_admins)),
    'pvp', (select count(*) filter (where not bot) from arena_matches where mkey = mk and coalesce(p0::text,'') not in (select user_id::text from shop_admins))
  ));

  -- 5. story: corong tamat dojo (menang laga ke-4 dojo itu)
  r := r || jsonb_build_object('story', jsonb_build_object(
    'start', (select count(distinct vid) from ev where at >= since and name = 'match_start' and data->>'mode' = 'story'),
    'dojo', (select jsonb_agg(c order by i) from (select i, (select count(distinct vid) from analytics_events a where a.name = 'match_end' and a.data->>'mode' = 'story' and a.data->>'result' = 'win' and a.data->>'dojo' = i::text and a.data->>'mj' = '3') c from generate_series(0, 11) i) z),
    'saves', (select jsonb_agg(c order by i) from (select i, (select count(*) from saves s where s.user_id not in (select user_id from shop_admins) and coalesce((s.data->'kk-story'->'m'->(i::text)->>3)::int, 0) > 0) c from generate_series(0, 11) i) z)
  ));

  -- 6. pendapatan
  r := r || jsonb_build_object('rev', jsonb_build_object(
    'paid', (select count(*) from shop_orders where status = 'paid' and coalesce(paid_at,created_at) >= since),
    'rp', (select coalesce(sum(amount),0) from shop_orders where status = 'paid' and coalesce(paid_at,created_at) >= since),
    'all', (select coalesce(sum(amount),0) from shop_orders where status = 'paid'),
    'pending', (select count(*) from shop_orders where status = 'pending' and created_at >= since),
    'top', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]') from (select it k, count(*) n from shop_orders o, unnest(coalesce(o.items, array[o.theme])) it where o.status = 'paid' group by 1 order by 2 desc limit 8) t),
    'pay', (select coalesce(jsonb_object_agg(coalesce(pay_type,'?'), n), '{}') from (select pay_type, count(*) n from shop_orders where status = 'paid' group by 1) p),
    'sup', (select count(distinct user_id) from theme_owned where source <> 'arena' and user_id not in (select user_id from shop_admins))
  ));

  -- 7. kesehatan
  r := r || jsonb_build_object('health', jsonb_build_object(
    'playing', (select count(*) from rooms where status = 'playing' and updated_at >= now() - interval '10 minutes'),
    'waiting', (select count(*) from rooms where status = 'waiting' and updated_at >= now() - interval '10 minutes'),
    'reasons', (select coalesce(jsonb_object_agg(k, n), '{}') from (select coalesce(reason,'?') k, count(*) n from (select reason from ranked_matches where created_at >= since and p0 not in (select user_id from shop_admins) union all select reason from arena_matches where created_at >= since and mkey not like 'dev-%' and coalesce(p0::text,'') not in (select user_id::text from shop_admins)) z group by 1) a),
    'errn', (select count(*) from ev where at >= since and name = 'error'),
    'errors', (select coalesce(jsonb_agg(jsonb_build_object('m', m, 'n', n) order by n desc), '[]') from (select left(data->>'m', 140) m, count(*) n from ev where at >= since and name = 'error' group by 1 order by 2 desc limit 8) t)
  ));

  -- 8–10. website
  r := r || jsonb_build_object('web', jsonb_build_object(
    'vis', (select count(distinct vid) from ev where at >= since),
    'ses', (select count(distinct sid) from ev where at >= since),
    'pv', (select count(*) from ev where at >= since and name = 'view'),
    'views', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]') from (select coalesce(view,'?') k, count(*) n from ev where at >= since and name = 'view' group by 1 order by 2 desc limit 12) t),
    'src', (select coalesce(jsonb_object_agg(k, n), '{}') from (select coalesce(data->>'src','langsung') k, count(*) n from ev where at >= since and name = 'visit' group by 1) t),
    'hosts', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]') from (select data->>'host' k, count(*) n from ev where at >= since and name = 'visit' and coalesce(data->>'host','') <> '' group by 1 order by 2 desc limit 8) t),
    'tz', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]') from (select coalesce(tz,'?') k, count(distinct vid) n from ev where at >= since group by 1 order by 2 desc limit 12) t),
    'lang', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]') from (select coalesce(split_part(lang,'-',1),'?') k, count(distinct vid) n from ev where at >= since group by 1 order by 2 desc limit 6) t),
    'dev', (select coalesce(jsonb_object_agg(k, n), '{}') from (select coalesce(dev,'?') k, count(distinct vid) n from ev where at >= since group by 1) t),
    'br', (select coalesce(jsonb_agg(jsonb_build_object('k', k, 'n', n) order by n desc), '[]') from (select coalesce(br,'?') k, count(distinct vid) n from ev where at >= since group by 1 order by 2 desc limit 8) t),
    'pwa', (select count(distinct vid) from ev where at >= since and pwa),
    'inst', (select count(*) from ev where at >= since and name = 'app_installed'),
    'funnel', jsonb_build_array(
      (select count(distinct vid) from ev where at >= since),
      (select count(distinct vid) from ev where at >= since and name = 'tutorial_start'),
      (select count(distinct vid) from gm where at >= since and name <> 'tutorial_start'),
      (select count(distinct vid) from ev where at >= since and (name = 'google_login' or acct = 'google')))
  ));

  -- 12. kecepatan muat (ms)
  r := r || jsonb_build_object('speed', (select coalesce(jsonb_agg(jsonb_build_object('dev', dev, 'n', n, 'ttfb', ttfb, 'fcp', fcp, 'lcp', lcp, 'load', ld, 'ready', rdy, 'p75', p75)), '[]') from (
    select coalesce(dev,'?') dev, count(*) n,
      percentile_cont(.5) within group (order by (data->>'ttfb')::numeric) ttfb,
      percentile_cont(.5) within group (order by (data->>'fcp')::numeric) fcp,
      percentile_cont(.5) within group (order by (data->>'lcp')::numeric) lcp,
      percentile_cont(.5) within group (order by (data->>'load')::numeric) ld,
      percentile_cont(.5) within group (order by (data->>'ready')::numeric) rdy,
      percentile_cont(.75) within group (order by (data->>'ready')::numeric) p75
    from ev where at >= since and name = 'page_load' group by 1) s));

  return r || jsonb_build_object('since', t0, 'nd', nd, 'at', now(), 'evtotal', (select count(*) from analytics_events), 'first', (select min(at) from analytics_events));
end $$;
revoke all on function public.dev_analytics(int) from public, anon;
grant execute on function public.dev_analytics(int) to authenticated;

-- simpan maks 13 bulan
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('analytics-cleanup', '17 3 * * *', $c$delete from public.analytics_events where at < now() - interval '400 days'$c$);
  end if;
end $$;
