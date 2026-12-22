-- Review 22 Dec 2026
-- S2) track_events: the account comes from the login when the browser sends one (c.u is only used without a token),
--     and a flood is cut off: at most 300 events per visitor in 10 minutes and 3000 events in all per minute.
create or replace function public.track_events(p jsonb)
 returns integer
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare c jsonb; e jsonb; n int := 0; v text; s text; u uuid; d jsonb;
begin
  if jsonb_typeof(p) <> 'object' or jsonb_typeof(p->'e') <> 'array' or jsonb_typeof(p->'c') <> 'object' then return 0; end if;
  c := p->'c';
  v := left(coalesce(c->>'v',''), 40); s := left(coalesce(c->>'s',''), 40);
  if v !~ '^[a-z0-9]{6,40}$' or s !~ '^[a-z0-9]{6,40}$' then return 0; end if;
  if (select count(*) from analytics_events where vid = v and at > now() - interval '10 minutes') >= 300 then return 0; end if;
  if (select count(*) from analytics_events where at > now() - interval '1 minute') >= 3000 then return 0; end if;
  u := auth.uid();
  if u is null and coalesce(c->>'u','') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then u := (c->>'u')::uuid; end if;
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
end $function$;

-- K5) RLS: auth.uid() once per query instead of once per row
alter policy "insert own profile" on public.profiles with check (id = (select auth.uid()));
alter policy "update own profile" on public.profiles using (id = (select auth.uid())) with check (id = (select auth.uid()));
alter policy "participants read room" on public.rooms using (host = (select auth.uid()) or guest = (select auth.uid()));
alter policy "own orders" on public.shop_orders using (user_id = (select auth.uid()));
alter policy "own themes" on public.theme_owned using (user_id = (select auth.uid()));
