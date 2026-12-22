-- 22 Des 2026: dashboard analitik menghitung event baru 'online_start' sebagai "pemain" (mulai duel online/ranked/arena).
-- Event baru dari game.html: online_start, online_quit, match_quit, tutorial_quit.
do $$ declare d text := pg_get_functiondef('public.dev_analytics'::regproc); begin
  if position('''online_start''' in d) = 0 then
    d := replace(d, '''online_create'',''online_join'')', '''online_create'',''online_join'',''online_start'')');
    execute d;
  end if; end $$;
