-- Arena Musim: the tables were created without table privileges, so the room function (service_role) could not
-- write the ladder and players could not read the leaderboard. RLS still applies to authenticated.
grant select, insert, update, delete on public.arena_players to service_role;
grant select, insert, update, delete on public.arena_matches to service_role;
grant select on public.arena_players to authenticated;
