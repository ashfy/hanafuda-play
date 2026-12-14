-- Old 6-letter friend codes are no longer accepted: only the 8-digit Profil ID.
create or replace function public.profile_get(p_id text default null, p_uid uuid default null)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare me uuid := auth.uid(); p players; f friendships; rel text := 'none'; vis boolean; rk ranked_players;
  act jsonb := null; h2h jsonb := null; mutual int := 0; q text; n int;
begin
  if me is null then raise exception 'Masuk dulu.'; end if;
  if p_uid is not null then
    select * into p from players where user_id = p_uid;
  else
    q := regexp_replace(coalesce(p_id,''), '[^0-9]', '', 'g');
    select * into p from players where pid = q;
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
  vis := rel in ('self','friend') or (p.privacy = 'public' and rel <> 'blocked');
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
    'id', p.user_id, 'pid', p.pid, 'name', p.name, 'avatar', p.avatar, 'rel', rel, 'full', vis,
    'privacy', case when rel = 'self' then p.privacy end,
    'joined', p.created_at,
    'friends', n, 'mutual', mutual,
    'rank', case when rk.user_id is null then null else jsonb_build_object('rating', rk.rating, 'games', rk.games, 'wins', rk.wins, 'losses', rk.losses, 'draws', rk.draws, 'peak', rk.peak, 'placement', rk.placement) end,
    'bio', case when vis then p.bio end,
    'showcase', case when vis then to_jsonb(p.showcase) end,
    'stats', case when vis then p.pstats end,
    'seen', case when rel in ('self','friend') then p.last_seen end,
    'act', act, 'h2h', h2h);
end $$;

create or replace function public.friend_add(p_code text)
returns text language plpgsql security definer set search_path=public as $$
declare me uuid := auth.uid(); other uuid; f public.friendships; lo uuid; hi uuid; q text;
begin
  if not public.is_real_user() then raise exception 'Masuk dengan Google dulu.'; end if;
  if not exists (select 1 from players where user_id = me) then raise exception 'Profil belum siap, coba lagi.'; end if;
  q := regexp_replace(coalesce(p_code,''),'[^0-9]','','g');
  select user_id into other from players where pid = q;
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
