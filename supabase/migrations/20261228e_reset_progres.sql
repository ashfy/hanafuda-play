-- Developer → Reset progres (#resetprogres): mengulang progres akun developer SENDIRI (selalu auth.uid(), tidak menerima id lain).
-- Setiap reset menyimpan cadangan dulu, jadi bisa dikembalikan. Barang di theme_owned (skin/tema) tidak pernah disentuh.
-- p_kind: ranked | arena (Seasonal Arena bulan ini) | uji (tangga Arena uji, dev-*) ada di server;
--         story | tutorial | stats | teman ada di cloud save, browser mengirim isinya (p_data) untuk dicadangkan lalu menghapusnya sendiri.
create table if not exists public.dev_backup (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null, data jsonb not null, at timestamptz not null default now());
create index if not exists dev_backup_user_idx on public.dev_backup (user_id, at desc);
alter table public.dev_backup enable row level security;
revoke all on public.dev_backup from anon, authenticated;
grant all on public.dev_backup to service_role;

-- pola mkey untuk jenis arena
create or replace function public.dev_reset_mkey(p_kind text) returns text language sql stable set search_path = public as $$
  select case p_kind when 'arena' then to_char(now() at time zone 'Asia/Jakarta', 'YYYY-MM') when 'uji' then 'dev-%' end $$;

create or replace function public.dev_reset(p_kind text, p_data jsonb default null) returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); d jsonb;
begin
  if not av_admin() then raise exception 'khusus developer'; end if;
  if p_kind = 'ranked' then
    select to_jsonb(r) into d from ranked_players r where user_id = me;
    delete from ranked_players where user_id = me;
  elsif p_kind in ('arena', 'uji') then
    select jsonb_agg(to_jsonb(a)) into d from arena_players a where user_id = me and mkey like dev_reset_mkey(p_kind);
    delete from arena_players where user_id = me and mkey like dev_reset_mkey(p_kind);
  elsif p_kind in ('story', 'tutorial', 'stats', 'teman') then
    d := nullif(p_data, '{}'::jsonb);
    if length(d::text) > 200000 then raise exception 'terlalu besar'; end if;
  else raise exception 'jenis tidak dikenal'; end if;
  if d is not null then insert into dev_backup (user_id, kind, data) values (me, p_kind, d); end if;
end $$;

-- kembalikan satu cadangan. Keadaan sekarang dicadangkan dulu lewat dev_reset, jadi ini juga bisa dibatalkan.
create or replace function public.dev_restore(p_id bigint, p_data jsonb default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); b dev_backup;
begin
  if not av_admin() then raise exception 'khusus developer'; end if;
  select * into b from dev_backup where id = p_id and user_id = me;
  if b.id is null then raise exception 'cadangan tidak ditemukan'; end if;
  -- cadangan arena bulan lalu tidak menimpa bulan ini: hanya baris dengan mkey yang sama
  if b.kind = 'arena' and b.data->0->>'mkey' <> dev_reset_mkey('arena') then raise exception 'cadangan ini dari musim lama'; end if;
  perform dev_reset(b.kind, p_data);
  if b.kind = 'ranked' then
    insert into ranked_players select * from jsonb_populate_record(null::ranked_players, b.data);
  elsif b.kind in ('arena', 'uji') then
    insert into arena_players select * from jsonb_populate_recordset(null::arena_players, b.data);
  end if;
  return jsonb_build_object('kind', b.kind, 'data', b.data);
end $$;

create or replace function public.dev_resets() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if not av_admin() then raise exception 'khusus developer'; end if;
  return jsonb_build_object(
    'ranked', (select to_jsonb(r) from ranked_players r where user_id = me),
    'arena', (select jsonb_agg(to_jsonb(a)) from arena_players a where user_id = me and mkey like dev_reset_mkey('arena')),
    'uji', (select jsonb_agg(to_jsonb(a)) from arena_players a where user_id = me and mkey like 'dev-%'),
    'backups', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'kind', b.kind, 'at', b.at, 'data', b.data) order by b.id desc)
      from dev_backup b where b.user_id = me), '[]'));
end $$;

revoke all on function public.dev_reset_mkey(text), public.dev_reset(text, jsonb), public.dev_restore(bigint, jsonb), public.dev_resets() from public, anon, authenticated;
grant execute on function public.dev_reset(text, jsonb), public.dev_restore(bigint, jsonb), public.dev_resets() to authenticated;
