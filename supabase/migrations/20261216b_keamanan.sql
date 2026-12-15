-- Security review 16 Dec 2026
-- 1) Orders remember what they unlock (filled by shop at checkout), so shop-notify needs no copy of the pack list.
alter table public.shop_orders add column if not exists items text[];
-- 2) Rooms nobody touched for 2 days are deleted every night (03:00 WIB); room_state and room_ticks go with them
--    (on delete cascade). Match history stays in ranked_matches / arena_matches.
select cron.schedule('rooms-cleanup', '0 20 * * *', $$delete from public.rooms where updated_at < now() - interval '2 days';$$);
