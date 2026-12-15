-- Arena Musim rewards for reaching Hikari (tier 3) on a month's real ladder, kept forever:
-- Ninja / Samurai / Shogun = that mode's Ame skin; Matsuri = the festival theme (Kontemporer for now).
-- Mode by month (WIB): Dec 2026 = Shogun; from 2027 Jan Ninja, Feb Samurai, Mar Shogun, Apr Matsuri, ...
-- Developer test ladders (mkey dev-<mode>) never grant. The shop lists source 'arena' themes as usable rewards.
create or replace function public.arena_hikari_reward()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare m int; art text;
begin
  if new.tier < 3 or new.mkey !~ '^\d{4}-\d{2}$' then return new; end if;
  if tg_op = 'UPDATE' and old.tier >= 3 then return new; end if;
  if new.mkey = '2026-12' then art := 'art:ameshogun-40';
  else
    m := split_part(new.mkey, '-', 2)::int;
    art := (array['art:ameninja-40','art:amesamurai-40','art:ameshogun-40','kontemporer'])[((m - 1) % 4) + 1];
  end if;
  if art is not null then
    insert into public.theme_owned (user_id, theme, source, ref) values (new.user_id, art, 'arena', new.mkey)
    on conflict (user_id, theme) do update set source = 'arena', ref = excluded.ref;
  end if;
  return new;
end $function$;
revoke all on function public.arena_hikari_reward() from public, anon, authenticated;
