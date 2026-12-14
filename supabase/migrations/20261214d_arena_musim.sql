-- Arena Musim: monthly seasonal mode ladder (4 tiers: Kasu, Tan, Tane, Hikari).
-- Promotion: 3 wins in a row, or 5 wins in the current tier. No demotion. A new ladder every month (mkey = YYYY-MM, WIB).

create table if not exists public.arena_players (
  user_id uuid not null references auth.users(id) on delete cascade,
  mkey text not null,
  mode text not null,
  name text not null default 'Pemain',
  tier int not null default 0,
  streak int not null default 0,
  tier_wins int not null default 0,
  wins int not null default 0,
  losses int not null default 0,
  draws int not null default 0,
  games int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, mkey)
);
create index if not exists arena_players_board on public.arena_players (mkey, tier desc, wins desc);
alter table public.arena_players enable row level security;
drop policy if exists arena_players_read on public.arena_players;
create policy arena_players_read on public.arena_players for select to authenticated using (true);

-- one row per finished arena match, so a match is never counted twice
create table if not exists public.arena_matches (
  room_id uuid primary key,
  mkey text not null,
  mode text not null,
  p0 uuid, p1 uuid, bot boolean not null default false,
  winner int, reason text,
  created_at timestamptz not null default now()
);
alter table public.arena_matches enable row level security;

-- the matchmaking queue is shared with Ranked; kind keeps the two apart
alter table public.ranked_queue add column if not exists kind text not null default 'ranked';

create or replace function public.rq_pair(p_uid uuid)
 returns uuid
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare me public.ranked_queue; opp public.ranked_queue; w int;
begin
  select * into me from public.ranked_queue where user_id = p_uid for update;
  if not found or me.matched_with is not null or me.room_id is not null then return null; end if;
  w := 100 + 50 * floor(extract(epoch from now() - me.joined_at) / 10)::int;
  select * into opp from public.ranked_queue q
   where q.user_id <> p_uid and q.matched_with is null and q.room_id is null
     and q.kind = me.kind
     and q.seen_at > now() - interval '8 seconds'
     and abs(q.rating - me.rating) <= greatest(w, 100 + 50 * floor(extract(epoch from now() - q.joined_at) / 10)::int)
   order by q.joined_at
   for update skip locked limit 1;
  if not found then return null; end if;
  update public.ranked_queue set matched_with = opp.user_id, matched_at = now() where user_id = p_uid;
  update public.ranked_queue set matched_with = p_uid, matched_at = now() where user_id = opp.user_id;
  return opp.user_id;
end $function$;
