-- Public player profile: Profil ID, bio, privacy, showcase, stats snapshot, activity feed.
alter table public.players
  add column if not exists pid text,
  add column if not exists bio text not null default '',
  add column if not exists privacy text not null default 'public',
  add column if not exists showcase int[] not null default '{}',
  add column if not exists pstats jsonb not null default '{}'::jsonb;
do $$ begin
  alter table public.players add constraint players_privacy_chk check (privacy in ('public','friends'));
exception when duplicate_object then null; end $$;
create unique index if not exists players_pid_key on public.players(pid);

create or replace function public.gen_pid() returns text language plpgsql volatile set search_path=public as $$
declare c text;
begin
  loop
    c := (10000000 + floor(random()*90000000))::bigint::text;
    exit when not exists (select 1 from players where pid = c);
  end loop;
  return c;
end $$;

create or replace function public.players_set_pid() returns trigger language plpgsql set search_path=public as $$
begin if new.pid is null then new.pid := public.gen_pid(); end if; return new; end $$;
drop trigger if exists players_pid on public.players;
create trigger players_pid before insert on public.players for each row execute function public.players_set_pid();
update public.players set pid = public.gen_pid() where pid is null;
alter table public.players alter column pid set not null;

-- self-reported activity (story progress); ranked results and purchases come from their own tables
create table if not exists public.activity (
  id bigserial primary key,
  user_id uuid not null references public.players(user_id) on delete cascade,
  kind text not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists activity_user_idx on public.activity(user_id, created_at desc);
alter table public.activity enable row level security;

create or replace function public.me_profile_set(p_bio text, p_privacy text, p_showcase int[], p_stats jsonb)
returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.is_real_user() then raise exception 'Masuk dengan Google dulu.'; end if;
  if p_privacy is not null and p_privacy not in ('public','friends') then raise exception 'Privasi tidak dikenal.'; end if;
  if p_showcase is not null and (cardinality(p_showcase) > 5 or exists (select 1 from unnest(p_showcase) x where x is null or x < 0 or x > 47)) then raise exception 'Etalase tidak valid.'; end if;
  if p_stats is not null and (jsonb_typeof(p_stats) <> 'object' or length(p_stats::text) > 1500) then raise exception 'Statistik tidak valid.'; end if;
  update players set
    bio = case when p_bio is null then bio else left(btrim(p_bio), 120) end,
    privacy = coalesce(p_privacy, privacy),
    showcase = coalesce(p_showcase, showcase),
    pstats = coalesce(p_stats, pstats)
  where user_id = auth.uid();
end $$;

create or replace function public.activity_add(p_kind text, p_meta jsonb)
returns void language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid();
begin
  if not public.is_real_user() then return; end if;
  if p_kind not in ('dojo','story') then raise exception 'Jenis aktivitas tidak dikenal.'; end if;
  if jsonb_typeof(p_meta) <> 'object' or length(p_meta::text) > 200 then raise exception 'Aktivitas tidak valid.'; end if;
  if not exists (select 1 from players where user_id = me) then return; end if;
  if exists (select 1 from activity where user_id = me and kind = p_kind and meta = p_meta) then return; end if;
  if (select count(*) from activity where user_id = me and created_at > now() - interval '1 day') >= 30 then return; end if;
  insert into activity(user_id, kind, meta) values (me, p_kind, p_meta);
end $$;

create or replace function public.profile_get(p_id text default null, p_uid uuid default null)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare me uuid := auth.uid(); p players; f friendships; rel text := 'none'; full boolean; rk ranked_players;
  act jsonb := null; h2h jsonb := null; mutual int := 0; q text; n int;
begin
  if me is null then raise exception 'Masuk dulu.'; end if;
  if p_uid is not null then
    select * into p from players where user_id = p_uid;
  else
    q := regexp_replace(coalesce(p_id,''), '[^A-Za-z0-9]', '', 'g');
    select * into p from players where pid = q or code = upper(q) limit 1;
  end if;
  if p.user_id is null then return null; end if;
  if p.user_id = me then rel := 'self';
  else
    select * into f from friendships where a = least(me, p.user_id) and b = greatest(me, p.user_id);
    if found then
      if f.status = 'blocked' then
        if f.blocked_by <> me then return null; end if;
        rel := 'blocked';
      elsif f.status = 'accepted' then rel := 'friend';
      elsif f.requested_by = me then rel := 'out';
      else rel := 'in'; end if;
    end if;
  end if;
  full := rel in ('self','friend') or (p.privacy = 'public' and rel <> 'blocked');
  select * into rk from ranked_players where user_id = p.user_id;
  if rel in ('self','friend') then
    select coalesce(jsonb_agg(x order by (x->>'at') desc), '[]'::jsonb) into act from (
      select x from (
        select jsonb_build_object('k', a.kind, 'm', a.meta, 'at', a.created_at) x from activity a where a.user_id = p.user_id
        union all
        select jsonb_build_object('k','rk','at', m.created_at, 'm', jsonb_build_object(
            'w', case when m.winner is null or m.winner < 0 then 0.5 when (m.winner = 0) = (m.p0 = p.user_id) then 1 else 0 end,
            'd', case when m.p0 = p.user_id then m.d0 else m.d1 end,
            'r', case when m.p0 = p.user_id then m.r0 else m.r1 end,
            'bot', coalesce(m.bot,false),
            'o', case when coalesce(m.bot,false) then null else (select o.name from ranked_players o where o.user_id = case when m.p0 = p.user_id then m.p1 else m.p0 end) end))
          from ranked_matches m where p.user_id in (m.p0, m.p1)
        union all
        select jsonb_build_object('k','own','at', t.created_at, 'm', jsonb_build_object('t', t.theme))
          from theme_owned t where t.user_id = p.user_id
      ) s(x) order by (x->>'at') desc limit 12
    ) z;
  end if;
  if rel <> 'self' then
    select count(*) into mutual from friendships f1 join friendships f2
      on (case when f1.a = me then f1.b else f1.a end) = (case when f2.a = p.user_id then f2.b else f2.a end)
      where me in (f1.a, f1.b) and p.user_id in (f2.a, f2.b) and f1.status = 'accepted' and f2.status = 'accepted';
    select jsonb_build_object(
      'w', count(*) filter (where (winner = 0 and p0 = me) or (winner = 1 and p1 = me)),
      'l', count(*) filter (where (winner = 0 and p0 = p.user_id) or (winner = 1 and p1 = p.user_id)),
      'n', count(*)) into h2h
      from ranked_matches where (p0 = me and p1 = p.user_id) or (p1 = me and p0 = p.user_id);
  end if;
  select count(*) into n from friendships where p.user_id in (a, b) and status = 'accepted';
  return jsonb_build_object(
    'id', p.user_id, 'pid', p.pid, 'name', p.name, 'avatar', p.avatar, 'rel', rel, 'full', full,
    'privacy', case when rel = 'self' then p.privacy end,
    'joined', p.created_at,
    'friends', n, 'mutual', mutual,
    'rank', case when rk.user_id is null then null else jsonb_build_object('rating', rk.rating, 'games', rk.games, 'wins', rk.wins, 'losses', rk.losses, 'draws', rk.draws, 'peak', rk.peak, 'placement', rk.placement) end,
    'bio', case when full then p.bio end,
    'showcase', case when full then to_jsonb(p.showcase) end,
    'stats', case when full then p.pstats end,
    'seen', case when rel in ('self','friend') then p.last_seen end,
    'act', act, 'h2h', h2h);
end $$;

-- friend codes: accept the new Profil ID (8 digits) as well as the old 6-letter code
create or replace function public.friend_add(p_code text)
returns text language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); other uuid; f public.friendships; lo uuid; hi uuid; q text;
begin
  if not public.is_real_user() then raise exception 'Masuk dengan Google dulu.'; end if;
  if not exists (select 1 from players where user_id = me) then raise exception 'Profil belum siap, coba lagi.'; end if;
  q := upper(regexp_replace(coalesce(p_code,''),'[^A-Za-z0-9]','','g'));
  select user_id into other from players where pid = q or code = q limit 1;
  if other is null then return 'notfound'; end if;
  if other = me then return 'self'; end if;
  lo := least(me,other); hi := greatest(me,other);
  select * into f from friendships where a = lo and b = hi;
  if found then
    if f.status = 'blocked' then return 'blocked'; end if;
    if f.status = 'accepted' then return 'already'; end if;
    if f.requested_by = me then return 'pending'; end if;
    update friendships set status = 'accepted', updated_at = now() where a = lo and b = hi;
    return 'accepted';
  end if;
  if (select count(*) from friendships where requested_by = me and status = 'pending' and created_at > now() - interval '1 day') >= 30
    then raise exception 'Terlalu banyak permintaan hari ini.'; end if;
  insert into friendships(a,b,status,requested_by) values (lo,hi,'pending',me);
  return 'sent';
end $$;

drop function if exists public.friends_list();
create function public.friends_list()
returns table(user_id uuid, name text, avatar text, code text, pid text, status text, requested_by uuid, blocked_by uuid, last_seen timestamptz, unread integer, last_body text, last_kind text, last_at timestamptz, last_from uuid)
language sql stable security definer set search_path=public as $$
  with me as (select auth.uid() id), f as (
    select case when fr.a = me.id then fr.b else fr.a end other, fr.status, fr.requested_by, fr.blocked_by
    from friendships fr, me where me.id in (fr.a, fr.b) and public.is_real_user())
  select p.user_id, p.name, p.avatar, case when f.status = 'accepted' then p.code end, p.pid, f.status, f.requested_by, f.blocked_by,
    case when f.status = 'accepted' then p.last_seen end,
    (select count(*)::int from messages m, me where m.recipient = me.id and m.sender = f.other and m.read_at is null and m.kind <> 'invite_end'),
    lm.body, lm.kind, lm.created_at, lm.sender
  from f join players p on p.user_id = f.other
  left join lateral (select m.body, m.kind, m.created_at, m.sender from messages m, me
     where ((m.sender = me.id and m.recipient = f.other) or (m.sender = f.other and m.recipient = me.id)) and m.kind <> 'invite_end'
     order by m.created_at desc, m.id desc limit 1) lm on true
  where not (f.status = 'blocked' and f.blocked_by <> (select id from me))
$$;

revoke all on function public.me_profile_set(text,text,int[],jsonb), public.activity_add(text,jsonb), public.profile_get(text,uuid), public.friends_list(), public.friend_add(text) from public, anon;
grant execute on function public.me_profile_set(text,text,int[],jsonb), public.activity_add(text,jsonb), public.profile_get(text,uuid), public.friends_list(), public.friend_add(text) to authenticated;
revoke all on function public.gen_pid() from public, anon, authenticated;
