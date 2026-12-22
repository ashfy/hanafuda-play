-- Menu Developer: kotak "Perlu dicek", catatan error, pengumuman, cari pemain.
-- Semua fungsi dev_* dan announce_admin hanya untuk shop_admins (av_admin()); tabelnya tertutup untuk browser.

-- tanda "sudah dicek": kind = error (ref = md5 pesan) | order (ref = order_id)
create table if not exists public.dev_ack (
  kind text not null, ref text not null, at timestamptz not null default now(), by uuid,
  primary key (kind, ref));
create table if not exists public.announcements (
  id bigint generated always as identity primary key,
  t_id text not null default '', t_en text not null default '',
  link text not null default '',             -- halaman tujuan (#arena -> 'arena'), kosong = tanpa tombol
  live boolean not null default false,
  from_at timestamptz, until_at timestamptz, -- kosong = tanpa batas
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), by uuid);
alter table public.dev_ack enable row level security;
alter table public.announcements enable row level security;
revoke all on public.dev_ack, public.announcements from anon, authenticated;
grant all on public.dev_ack, public.announcements to service_role;
create index if not exists analytics_events_uid_at on public.analytics_events (uid, at) where uid is not null;

-- 1. Perlu dicek -------------------------------------------------------------
-- order bermasalah: gagal dibuat; lunas tapi barangnya belum masuk; belum lunas > 1 jam (maks 3 hari, mungkin notifikasi Midtrans terlewat)
create or replace function public.dev_orders_bad() returns table (o shop_orders, why text)
language sql stable security definer set search_path = public as $$
  select q.o, q.why from (
    select o, case
      when o.status = 'error' and o.created_at > now() - interval '30 days' then 'error'
      when o.status = 'paid' and exists (
        select 1 from unnest(coalesce(nullif(o.items, '{}'), case when o.theme like 'pack:%' then '{}'::text[] else array[o.theme] end)) it
        where not exists (select 1 from theme_owned t where t.user_id = o.user_id and t.theme in (it, '*'))) then 'undelivered'
      when o.status = 'pending' and o.created_at between now() - interval '3 days' and now() - interval '1 hour' then 'pending'
    end why
    from shop_orders o where o.user_id not in (select user_id from shop_admins)) q
  where q.why is not null and not exists (select 1 from dev_ack a where a.kind = 'order' and a.ref = (q.o).order_id) $$;

create or replace function public.dev_inbox(p_full boolean default false) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare f int; c int; o int; r jsonb;
begin
  if not av_admin() then raise exception 'khusus developer'; end if;
  select count(distinct path) into f from avatar_reports where done is null;
  select count(*) into c from chat_reports where not seen;
  select count(*) into o from dev_orders_bad();
  r := jsonb_build_object('n', f + c + o, 'photo', f, 'chat', c, 'order', o);
  if not p_full then return r; end if;
  return r || jsonb_build_object(
    'chats', coalesce((select jsonb_agg(x) from (
      select jsonb_build_object('id', cr.id, 'at', cr.at, 'lines', cr.lines, 'uid', cr.reported,
        'who', coalesce(p.name, pf.name, 'Pemain'), 'pid', p.pid, 'by', coalesce(p2.name, pf2.name, 'Pemain'),
        'total', (select count(*) from chat_reports z where z.reported = cr.reported)) x
      from chat_reports cr
      left join players p on p.user_id = cr.reported left join profiles pf on pf.id = cr.reported
      left join players p2 on p2.user_id = cr.reporter left join profiles pf2 on pf2.id = cr.reporter
      where not cr.seen order by cr.at desc limit 50) z), '[]'),
    'orders', coalesce((select jsonb_agg(x) from (
      select jsonb_build_object('id', (b.o).order_id, 'why', b.why, 'at', (b.o).created_at, 'rp', (b.o).amount, 'p', (b.o).theme,
        'uid', (b.o).user_id, 'who', coalesce(p.name, 'Pemain'), 'pid', p.pid) x
      from dev_orders_bad() b left join players p on p.user_id = (b.o).user_id order by (b.o).created_at desc limit 50) z), '[]'));
end $$;

create or replace function public.dev_ack_set(p_kind text, p_ref text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not av_admin() then raise exception 'khusus developer'; end if;
  if p_kind = 'chat' then update chat_reports set seen = true where id = p_ref::bigint; return; end if;
  if p_kind not in ('error', 'order') or length(coalesce(p_ref, '')) not between 1 and 80 then raise exception 'jenis tidak dikenal'; end if;
  insert into dev_ack(kind, ref, by) values (p_kind, p_ref, auth.uid())
    on conflict (kind, ref) do update set at = now(), by = excluded.by;
end $$;

-- 3. Catatan error -----------------------------------------------------------
-- dikelompokkan per pesan; "beres" (dev_ack) hilang dari daftar sampai error yang sama muncul lagi
create or replace function public.dev_errors(p_days int default 30) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare since timestamptz := now() - make_interval(days => least(greatest(coalesce(p_days, 30), 1), 180));
begin
  if not av_admin() then raise exception 'khusus developer'; end if;
  return coalesce((select jsonb_agg(x order by x->>'last' desc) from (
    select jsonb_build_object('ref', md5(m), 'm', m, 'n', count(*), 'vis', count(distinct vid), 'last', max(at), 'first', min(at),
      'mine', bool_and(uid is not null and uid in (select user_id from shop_admins)),
      'acked', coalesce(max(at) <= (select a.at from dev_ack a where a.kind = 'error' and a.ref = md5(m)), false),
      'back', exists (select 1 from dev_ack a where a.kind = 'error' and a.ref = md5(m)),
      'src', (array_agg(data->>'src' order by at desc) filter (where coalesce(data->>'src', '') <> ''))[1],
      'st', (array_agg(data->>'st' order by at desc) filter (where coalesce(data->>'st', '') <> ''))[1],
      'v', to_jsonb((array_agg(distinct data->>'v') filter (where data->>'v' is not null))[1:6]),
      'pg', to_jsonb((array_agg(distinct data->>'pg') filter (where data->>'pg' is not null))[1:6]),
      'dv', to_jsonb((array_agg(distinct concat_ws(' · ', coalesce(nullif(data->>'md', ''), case dev when 'hp' then 'HP' when 'pc' then 'PC' else dev end), nullif(data->>'os', ''), br, case when pwa then 'app' end)))[1:8])) x
    from (select *, coalesce(data->>'m', '?') m from analytics_events where name = 'error' and at >= since) e
    group by m order by max(at) desc limit 100) z), '[]');
end $$;

-- 4. Pengumuman --------------------------------------------------------------
create or replace function public.announce_public() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', id, 'i', t_id, 'e', t_en, 'l', link, 'u', until_at) from announcements
  where live and (from_at is null or from_at <= now()) and (until_at is null or until_at > now())
  order by id desc limit 1 $$;

create or replace function public.announce_admin(p_act text default 'list', p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public as $$
declare i bigint := nullif(p->>'id', '')::bigint; ti text := btrim(coalesce(p->>'i', '')); te text := btrim(coalesce(p->>'e', ''));
  l text := coalesce(p->>'l', ''); f timestamptz := nullif(p->>'f', '')::timestamptz; u timestamptz := nullif(p->>'u', '')::timestamptz;
  on_ boolean := coalesce((p->>'live')::boolean, false);
begin
  if not av_admin() then raise exception 'khusus developer'; end if;
  if p_act = 'save' then
    if length(ti) > 200 or length(te) > 200 then raise exception 'Maksimal 200 huruf.'; end if;
    if ti = '' and te = '' then raise exception 'Isi teksnya dulu.'; end if;
    if on_ and (ti = '' or te = '') then raise exception 'Isi teks Indonesia dan Inggris dulu.'; end if;
    if l !~ '^[a-z-]{0,20}$' then raise exception 'Halaman tujuan tidak dikenal.'; end if;
    if f is not null and u is not null and u <= f then raise exception 'Tanggal selesai harus setelah tanggal mulai.'; end if;
    if on_ and u is not null and u <= now() then raise exception 'Tanggal selesai sudah lewat.'; end if;
    if i is null then insert into announcements(t_id, t_en, link, live, from_at, until_at, by) values (ti, te, l, on_, f, u, auth.uid());
    else update announcements set t_id = ti, t_en = te, link = l, live = on_, from_at = f, until_at = u, updated_at = now(), by = auth.uid() where id = i; end if;
  elsif p_act = 'off' then update announcements set live = false, updated_at = now() where id = i;
  elsif p_act = 'del' then delete from announcements where id = i;
  elsif p_act <> 'list' then raise exception 'aksi tidak dikenal'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'i', a.t_id, 'e', a.t_en, 'l', a.link, 'live', a.live, 'f', a.from_at, 'u', a.until_at,
    'at', a.created_at, 'now', a.id = (announce_public()->>'id')::bigint) order by a.id desc) from (select * from announcements order by id desc limit 50) a), '[]');
end $$;

-- 5. Cari pemain -------------------------------------------------------------
-- nama (sebagian), Profil ID, atau email (harus persis; email tidak pernah dikirim balik). Kosong = yang terakhir aktif.
create or replace function public.dev_player_find(p_q text default '') returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare q text := left(btrim(coalesce(p_q, '')), 80); d text := regexp_replace(q, '[^0-9]', '', 'g');
begin
  if not av_admin() then raise exception 'khusus developer'; end if;
  return coalesce((select jsonb_agg(x) from (
    select jsonb_build_object('uid', p.user_id, 'pid', p.pid, 'name', p.name, 'avatar', p.avatar, 'seen', p.last_seen) x
    from players p
    where q = '' or p.name ilike '%' || replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_') || '%'
      or (length(d) = 8 and p.pid = d)
      or (position('@' in q) > 1 and p.user_id in (select id from auth.users where lower(email) = lower(q)))
    order by p.last_seen desc nulls last limit 30) z), '[]');
end $$;

create or replace function public.dev_player(p_uid uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare p players; mk text := to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM');
begin
  if not av_admin() then raise exception 'khusus developer'; end if;
  select * into p from players where user_id = p_uid;
  if p.user_id is null then return null; end if;
  return jsonb_build_object(
    'uid', p.user_id, 'pid', p.pid, 'name', p.name, 'avatar', p.avatar, 'bio', p.bio, 'privacy', p.privacy, 'joined', p.created_at, 'seen', p.last_seen,
    'friends', (select count(*) from friendships where p_uid in (a, b) and status = 'accepted'),
    'save', (select jsonb_build_object('at', s.updated_at, 'story', s.data->'kk-story', 'stats', s.data->'kk-stats', 'tut', coalesce(s.data->>'hpo-tut', '0') not in ('0', 'null', 'false')) from saves s where s.user_id = p_uid),
    'rank', (select jsonb_build_object('rating', r.rating, 'games', r.games, 'w', r.wins, 'l', r.losses, 'd', r.draws, 'peak', r.peak, 'placement', r.placement) from ranked_players r where r.user_id = p_uid),
    'arena', (select jsonb_build_object('mode', a.mode, 'tier', a.tier, 'w', a.wins, 'l', a.losses, 'd', a.draws) from arena_players a where a.user_id = p_uid and a.mkey = mk limit 1),
    'owned', coalesce((select jsonb_agg(jsonb_build_object('t', t.theme, 's', t.source, 'at', t.created_at) order by t.created_at desc) from theme_owned t where t.user_id = p_uid), '[]'),
    'orders', coalesce((select jsonb_agg(x) from (select jsonb_build_object('id', o.order_id, 'p', o.theme, 'rp', o.amount, 'st', o.status, 'at', o.created_at) x from shop_orders o where o.user_id = p_uid order by o.created_at desc limit 20) z), '[]'),
    'reports', jsonb_build_object('chat', (select count(*) from chat_reports where reported = p_uid), 'photo', (select count(*) from avatar_reports where reported = p_uid and reporter not in (select user_id from shop_admins)),
      'blocked', coalesce((select blocked from player_avatar where user_id = p_uid), false)),
    'dev', coalesce((select jsonb_agg(x) from (select jsonb_build_object('at', max(at), 'md', data->>'md', 'os', data->>'os', 'v', max(data->>'v'), 'dev', dev, 'br', br, 'pwa', pwa) x
      from analytics_events where uid = p_uid and at > now() - interval '90 days' and name in ('page_load', 'visit', 'view') group by data->>'md', data->>'os', dev, br, pwa order by (max(data->>'v') is null), max(at) desc limit 4) z), '[]'),
    'errs', coalesce((select jsonb_agg(x) from (select jsonb_build_object('at', at, 'm', data->>'m', 'v', data->>'v') x from analytics_events where uid = p_uid and name = 'error' order by at desc limit 5) z), '[]'),
    'duels', coalesce((select jsonb_agg(x order by x->>'at' desc) from (
      select x from (
        (select jsonb_build_object('at', m.created_at, 'k', 'ranked', 'bot', coalesce(m.bot, false), 'why', m.reason, 'd', case when m.p0 = p_uid then m.d0 else m.d1 end,
          'r', case when m.winner is null or m.winner < 0 then 'draw' when (m.winner = 0) = (m.p0 = p_uid) then 'win' else 'lose' end,
          'o', (select n.name from players n where n.user_id = case when m.p0 = p_uid then m.p1 else m.p0 end)) x
          from ranked_matches m where p_uid in (m.p0, m.p1) order by m.created_at desc limit 40)
        union all
        (select jsonb_build_object('at', m.created_at, 'k', 'arena', 'md', m.mode, 'bot', coalesce(m.bot, false), 'why', m.reason,
          'r', case when m.winner is null or m.winner < 0 then 'draw' when (m.winner = 0) = (m.p0 = p_uid) then 'win' else 'lose' end,
          'o', (select n.name from players n where n.user_id = case when m.p0 = p_uid then m.p1 else m.p0 end))
          from arena_matches m where p_uid in (m.p0, m.p1) and m.mkey not like 'dev-%' order by m.created_at desc limit 40)
        union all
        (select jsonb_build_object('at', e.at, 'k', case when e.name = 'online_end' then 'teman' else coalesce(e.data->>'mode', '?') end, 'r', e.data->>'result', 'dojo', e.data->'dojo', 'mj', e.data->'mj', 'n', e.data->'rounds')
          from analytics_events e where e.uid = p_uid and (e.name = 'match_end' or (e.name = 'online_end' and coalesce(e.data->>'ranked', 'false') = 'false' and e.data->>'arena' is null)) order by e.at desc limit 40)
      ) u(x) order by x->>'at' desc limit 40) z), '[]'));
end $$;

revoke execute on function public.dev_orders_bad(), public.dev_inbox(boolean), public.dev_ack_set(text, text), public.dev_errors(int),
  public.announce_public(), public.announce_admin(text, jsonb), public.dev_player_find(text), public.dev_player(uuid) from public, anon, authenticated;
grant execute on function public.dev_inbox(boolean), public.dev_ack_set(text, text), public.dev_errors(int),
  public.announce_admin(text, jsonb), public.dev_player_find(text), public.dev_player(uuid) to authenticated;
grant execute on function public.announce_public() to anon, authenticated;
