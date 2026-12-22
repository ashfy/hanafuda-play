-- Security S, 22 Dec 2026
-- S5a) avatars: only Google profile pictures (lh3.googleusercontent.com and friends); anything else is dropped
create or replace function public.me_upsert(p_name text, p_avatar text)
 returns players
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare me uuid := auth.uid(); r public.players; c text; alpha text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; i int;
begin
  if not public.is_real_user() then raise exception 'Masuk dengan Google dulu.'; end if;
  p_name := left(coalesce(nullif(btrim(p_name),''),'Pemain'),20);
  if p_avatar is not null and (length(p_avatar) > 499 or p_avatar !~ '^https://[a-z0-9-]+\.googleusercontent\.com/[A-Za-z0-9/_=.%~-]+$') then p_avatar := null; end if;
  select * into r from players where user_id = me;
  if found then
    update players set name = p_name, avatar = p_avatar, last_seen = now() where user_id = me returning * into r;
    return r;
  end if;
  loop
    c := ''; for i in 1..6 loop c := c || substr(alpha, 1 + floor(random()*32)::int, 1); end loop;
    begin
      insert into players(user_id,name,avatar,code) values (me,p_name,p_avatar,c) returning * into r;
      return r;
    exception when unique_violation then end;
  end loop;
end $function$;

-- S3) Conversions API relay: events per visitor address, counted in the database (all edge instances together)
create table if not exists public.capi_hits (k text not null, at timestamptz not null default now());
create index if not exists capi_hits_k_at on public.capi_hits (k, at);
alter table public.capi_hits enable row level security;
revoke all on public.capi_hits from anon, authenticated;
create or replace function public.capi_rate(p_key text, p_max int default 40)
 returns boolean
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare n int;
begin
  delete from capi_hits where at < now() - interval '5 minutes';
  select count(*) into n from capi_hits where k = p_key and at > now() - interval '1 minute';
  if n >= p_max then return false; end if;
  insert into capi_hits(k) values (left(p_key, 80));
  return true;
end $function$;
revoke execute on function public.capi_rate(text, int) from public, anon, authenticated;
grant execute on function public.capi_rate(text, int) to service_role;

-- S4) duel chat & move ticks: private realtime channel room-<id>, only the two players of that room can listen or send
create policy "room players read" on realtime.messages for select to authenticated
  using (realtime.topic() like 'room-%' and exists (select 1 from public.rooms r where 'room-' || r.id::text = realtime.topic() and (select auth.uid()) in (r.host, r.guest)));
create policy "room players send" on realtime.messages for insert to authenticated
  with check (realtime.topic() like 'room-%' and exists (select 1 from public.rooms r where 'room-' || r.id::text = realtime.topic() and (select auth.uid()) in (r.host, r.guest)));
-- S4) reports from the duel chat: the reporter, the reported player, the room and the last lines they saw (text only)
create table if not exists public.chat_reports (
  id bigserial primary key, at timestamptz not null default now(),
  reporter uuid not null, reported uuid not null, room_id uuid, lines jsonb not null default '[]'::jsonb, seen boolean not null default false);
alter table public.chat_reports enable row level security;
revoke all on public.chat_reports from anon, authenticated;
create or replace function public.chat_report(p_room uuid, p_lines jsonb)
 returns boolean
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare me uuid := auth.uid(); r public.rooms; other uuid;
begin
  if me is null then raise exception 'Masuk dulu.'; end if;
  select * into r from rooms where id = p_room;
  if not found or me not in (r.host, r.guest) then raise exception 'Bukan pemain di ruangan ini.'; end if;
  other := case when me = r.host then r.guest else r.host end;
  if other is null then return false; end if;
  if exists (select 1 from chat_reports where reporter = me and room_id = p_room) then return true; end if;
  if (select count(*) from chat_reports where reporter = me and at > now() - interval '1 day') >= 10 then return false; end if;
  insert into chat_reports(reporter, reported, room_id, lines)
  values (me, other, p_room, case when jsonb_typeof(p_lines) = 'array' and length(p_lines::text) <= 2000 then p_lines else '[]'::jsonb end);
  return true;
end $function$;
revoke execute on function public.chat_report(uuid, jsonb) from public, anon;
grant execute on function public.chat_report(uuid, jsonb) to authenticated;

-- S5) table grants: clients never need TRUNCATE, TRIGGER or REFERENCES (applied as 20261222c_grant_rapih)
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;
create index if not exists capi_hits_at on public.capi_hits (at);
