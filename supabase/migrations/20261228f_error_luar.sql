-- Errors from outside the game (scripts the visitor's browser or an extension puts in the page) are kept apart.
-- New rows carry data.x (1 = outside, 0 = game), decided in the browser by HPO_ERRX in sim.js.
-- Rows from before hpo-v260 have no x: a masked "Script error." or an error in the page itself on line 1-15, where it has no script.
create or replace function public.err_ext(d jsonb) returns boolean language sql immutable set search_path to 'public' as $$
  select case when d ? 'x' then coalesce(d->>'x' = '1', false)
    else (coalesce(d->>'m', '') ~* '^Script error\.?$' and coalesce(d->>'st', '') = '')
      or (not d ? 'fr' and coalesce(d->>'src', '') ~ '^(index\.html)?:([1-9]|1[0-5])$') end $$;
revoke execute on function public.err_ext(jsonb) from public, anon, authenticated;

do $do$
declare s text; a text; b text;
begin
  s := pg_get_functiondef('public.dev_analytics(integer)'::regprocedure);
  a := $a$'errn', (select count(*) from ev where at >= since and name = 'error'),$a$;
  b := $b$'errn', (select count(*) from ev where at >= since and name = 'error' and not err_ext(data)),
    'errx', (select count(*) from ev where at >= since and name = 'error' and err_ext(data)),$b$;
  if strpos(s, a) = 0 then raise exception 'dev_analytics: errn'; end if;
  s := replace(s, a, b);
  a := $a$from ev where at >= since and name = 'error' group by 1 order by 2 desc limit 8$a$;
  if strpos(s, a) = 0 then raise exception 'dev_analytics: errors'; end if;
  s := replace(s, a, $b$from ev where at >= since and name = 'error' and not err_ext(data) group by 1 order by 2 desc limit 8$b$);
  execute s;

  s := pg_get_functiondef('public.dev_errors(integer)'::regprocedure);
  a := $a$'mine', bool_and($a$;
  if strpos(s, a) = 0 then raise exception 'dev_errors: mine'; end if;
  -- one game row is enough to keep the message in the game list
  execute replace(s, a, $b$'ext', bool_and(err_ext(data)), 'mine', bool_and($b$);
end $do$;
