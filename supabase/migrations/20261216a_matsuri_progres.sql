-- Matsuri Mode (Developer trial, 16 Dec 2026): the festival theme opens two months per counted duel.
-- Progress per player per Matsuri lives on the ladder row (arena_players, one row per mkey), so a new
-- Matsuri (new month key) starts again from Jan-Feb. Developer trial ladder: mkey 'dev-matsuri'.
alter table public.arena_players add column if not exists mprog int not null default 0;
-- no new table; the existing grants on arena_players cover the new column
grant select, insert, update, delete on public.arena_players to service_role;
grant select on public.arena_players to authenticated;
