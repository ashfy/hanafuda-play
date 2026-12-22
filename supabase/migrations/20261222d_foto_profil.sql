-- Foto profil pilihan pemain: foto Google (bawaan), gambar dari game, upload sendiri, atau tanpa foto.
-- players.avatar tetap berisi alamat gambar yang TAMPIL (dipakai profile_get, friends_list, dan duel).
-- Pilihan & foto Google asli disimpan terpisah di player_avatar (tidak bisa dibaca pemain lain).
create table if not exists public.player_avatar (
  user_id uuid primary key references auth.users(id) on delete cascade,
  g text,                               -- foto Google asli
  sel text,                             -- null = Google | none | g:<nama> | a:<set>-<cid> | up:<uid>/<file>.jpg
  blocked boolean not null default false, -- upload dimatikan oleh developer
  updated_at timestamptz not null default now());
create table if not exists public.avatar_reports (
  id bigserial primary key, at timestamptz not null default now(),
  reporter uuid not null, reported uuid not null, path text not null,
  hidden boolean not null default false, -- foto ini disembunyikan otomatis
  done text,                            -- null = belum ditinjau | ok | removed
  unique (reporter, path));
create index if not exists avatar_reports_path on public.avatar_reports (path);
alter table public.player_avatar enable row level security;
alter table public.avatar_reports enable row level security;
revoke all on public.player_avatar, public.avatar_reports from anon, authenticated;
revoke all on sequence public.avatar_reports_id_seq from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 204800, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 204800, allowed_mime_types = array['image/jpeg'];

create or replace function public.av_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from shop_admins where user_id = auth.uid()) $$;

-- pilihan -> alamat gambar
create or replace function public.av_url(p_sel text, p_g text) returns text
language plpgsql stable security definer set search_path = public as $$
declare v int; s text;
begin
  if p_sel is null then return p_g; end if;
  if p_sel like 'g:%' then return 'avatars/' || substr(p_sel, 3) || '.webp'; end if;
  if p_sel like 'up:%' then return 'https://kqlqewzwdbbupbewpbye.supabase.co/storage/v1/object/public/avatars/' || substr(p_sel, 4); end if;
  if p_sel like 'a:%' then
    s := substr(p_sel, 3);
    select ver into v from shop_items where id = 'art:' || s;
    if found then return 'https://kqlqewzwdbbupbewpbye.supabase.co/storage/v1/object/public/arts/' || replace(s, '-', '/') || '.webp?v=' || v; end if;
    return 'arts/' || replace(s, '-', '/') || '.webp';
  end if;
  return null;
end $$;

-- foto upload sedang ditinjau (disembunyikan otomatis, belum diputuskan developer)
create or replace function public.av_held(p_uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from avatar_reports where reported = p_uid and hidden and done is null) $$;

-- boleh upload: akun Google, tidak diblokir, tidak sedang ditinjau, maksimal 5 file tersimpan
create or replace function public.av_can_upload() returns boolean
language sql stable security definer set search_path = public, storage as $$
  select is_real_user()
    and not exists (select 1 from player_avatar where user_id = auth.uid() and blocked)
    and not av_held(auth.uid())
    and (select count(*) from storage.objects where bucket_id = 'avatars' and name like auth.uid()::text || '/%') < 5 $$;

-- file yang laporannya belum ditinjau tidak bisa dihapus pemiliknya
create or replace function public.av_reported(p_path text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from avatar_reports where path = p_path and done is null) $$;

create policy "avatar upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and name ~ ('^' || (select auth.uid())::text || '/[a-z0-9]{8,40}\.jpg$') and public.av_can_upload());
create policy "avatar read own" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.av_admin()));
create policy "avatar delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (public.av_admin() or ((storage.foldername(name))[1] = (select auth.uid())::text and not public.av_reported(name))));

-- login: foto Google disimpan, tetapi yang tampil mengikuti pilihan pemain
create or replace function public.me_upsert(p_name text, p_avatar text)
 returns players language plpgsql security definer set search_path to 'public'
as $function$
declare me uuid := auth.uid(); r public.players; c text; alpha text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; i int; s text; shown text;
begin
  if not public.is_real_user() then raise exception 'Masuk dengan Google dulu.'; end if;
  p_name := left(coalesce(nullif(btrim(p_name),''),'Pemain'),20);
  if p_avatar is not null and (length(p_avatar) > 499 or p_avatar !~ '^https://[a-z0-9-]+\.googleusercontent\.com/[A-Za-z0-9/_=.%~-]+$') then p_avatar := null; end if;
  insert into player_avatar as a (user_id, g) values (me, p_avatar)
    on conflict (user_id) do update set g = excluded.g returning a.sel into s;
  shown := av_url(s, p_avatar);
  select * into r from players where user_id = me;
  if found then
    update players set name = p_name, avatar = shown, last_seen = now() where user_id = me returning * into r;
    return r;
  end if;
  loop
    c := ''; for i in 1..6 loop c := c || substr(alpha, 1 + floor(random()*32)::int, 1); end loop;
    begin
      insert into players(user_id,name,avatar,code) values (me,p_name,shown,c) returning * into r;
      return r;
    exception when unique_violation then end;
  end loop;
end $function$;

-- pilihanku sekarang, untuk pop-up Ubah foto
create or replace function public.me_avatar() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('sel', a.sel, 'g', a.g, 'blocked', a.blocked, 'held', av_held(a.user_id))
  from player_avatar a where a.user_id = auth.uid() $$;

-- ganti foto. Sensei/Kaisar dikunci di browser saja (Story dimainkan offline); skin dicek kepemilikannya.
create or replace function public.me_avatar_set(p_sel text) returns text
language plpgsql security definer set search_path = public, storage as $$
declare me uuid := auth.uid(); a player_avatar; u text; p text;
begin
  if not is_real_user() then raise exception 'Masuk dengan Google dulu.'; end if;
  select * into a from player_avatar where user_id = me;
  if not found or not exists (select 1 from players where user_id = me) then raise exception 'Profil belum siap, coba lagi.'; end if;
  if p_sel is null or p_sel = 'none' or p_sel ~ '^g:(f([1-9]|1[0-2])|s([1-9]|1[0-2])|kaisar)$' then null;
  elsif p_sel ~ '^a:[a-z0-9]+-([0-9]|[1-3][0-9]|4[0-7])$' then
    if not av_admin() and not exists (select 1 from theme_owned where user_id = me and theme = 'art:' || substr(p_sel, 3)) then raise exception 'Skin ini belum kamu miliki.'; end if;
  elsif p_sel like 'up:%' then
    p := substr(p_sel, 4);
    if a.blocked then raise exception 'Upload foto dimatikan untuk akunmu.'; end if;
    if av_held(me) then raise exception 'Fotomu sedang ditinjau. Pilih gambar lain dulu.'; end if;
    if p !~ ('^' || me::text || '/[a-z0-9]{8,40}\.jpg$') or not exists (select 1 from storage.objects where bucket_id = 'avatars' and name = p) then raise exception 'Foto belum terunggah, coba lagi.'; end if;
    if exists (select 1 from avatar_reports where path = p and done = 'removed') then raise exception 'Foto ini tidak bisa dipakai.'; end if;
  else raise exception 'Pilihan foto tidak dikenal.'; end if;
  update player_avatar set sel = p_sel, updated_at = now() where user_id = me;
  u := av_url(p_sel, a.g);
  update players set avatar = u where user_id = me;
  return u;
end $$;

-- lapor foto upload. 2 pelapor berbeda (akun Google) = foto disembunyikan sampai ditinjau developer.
create or replace function public.avatar_report(p_uid uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); s text; p text;
begin
  if not is_real_user() then raise exception 'Masuk dengan Google dulu.'; end if;
  select sel into s from player_avatar where user_id = p_uid;
  if me = p_uid or s is null or s not like 'up:%' then return false; end if;
  p := substr(s, 4);
  if (select count(*) from avatar_reports where reporter = me and at > now() - interval '1 day') >= 10 then return false; end if;
  insert into avatar_reports(reporter, reported, path, done)
    values (me, p_uid, p, (select 'ok' from avatar_reports where path = p and done = 'ok' limit 1)) on conflict do nothing;
  if (select count(*) from avatar_reports where path = p and done is null) >= 2 then
    update avatar_reports set hidden = true where path = p and done is null;
    update player_avatar set sel = 'none', updated_at = now() where user_id = p_uid;
    update players set avatar = null where user_id = p_uid;
  end if;
  return true;
end $$;

-- Developer: daftar foto upload + laporan, dan keputusannya
create or replace function public.avatar_admin(p_act text default 'list', p_uid uuid default null, p_path text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not av_admin() then raise exception 'khusus developer'; end if;
  if p_act = 'ok' then
    select count(*) into n from avatar_reports where path = p_path and hidden and done is null;
    update avatar_reports set done = 'ok', hidden = false where path = p_path and done is null;
    -- kembalikan foto yang tadinya disembunyikan, kecuali pemain sudah memilih yang lain
    if n > 0 then
      update player_avatar set sel = 'up:' || p_path, updated_at = now() where user_id = p_uid and sel = 'none' and p_path like p_uid::text || '/%';
      if found then update players set avatar = av_url('up:' || p_path, null) where user_id = p_uid; end if;
    end if;
  elsif p_act = 'remove' then
    if p_path not like p_uid::text || '/%' then raise exception 'path salah'; end if;
    update avatar_reports set done = 'removed' where path = p_path;
    insert into avatar_reports(reporter, reported, path, done) values (auth.uid(), p_uid, p_path, 'removed')
      on conflict (reporter, path) do update set done = 'removed';
    update player_avatar set sel = 'none', updated_at = now() where user_id = p_uid and sel = 'up:' || p_path;
    if found then update players set avatar = null where user_id = p_uid; end if;
  elsif p_act in ('block', 'unblock') then
    update player_avatar set blocked = (p_act = 'block') where user_id = p_uid;
  end if;
  return coalesce((select jsonb_agg(x order by (x->>'n')::int desc, x->>'at' desc) from (
    select jsonb_build_object('uid', q.uid, 'path', q.path, 'name', p.name, 'pid', p.pid, 'blocked', coalesce(a.blocked, false),
      'used', coalesce(a.sel = 'up:' || q.path, false), 'at', a.updated_at,
      'n', (select count(*) from avatar_reports r where r.path = q.path and r.done is null),
      'hidden', exists (select 1 from avatar_reports r where r.path = q.path and r.hidden and r.done is null)) x
    from (select user_id uid, substr(sel, 4) path from player_avatar where sel like 'up:%'
          union select reported, path from avatar_reports where done is null
          union select user_id, null from player_avatar where blocked and coalesce(sel, '') not like 'up:%') q
    join players p on p.user_id = q.uid left join player_avatar a on a.user_id = q.uid limit 200) z), '[]'::jsonb);
end $$;

revoke execute on function public.av_url(text, text), public.av_held(uuid), public.av_admin(), public.av_can_upload(), public.av_reported(text),
  public.me_avatar(), public.me_avatar_set(text), public.avatar_report(uuid), public.avatar_admin(text, uuid, text) from public, anon, authenticated;
grant execute on function public.av_admin(), public.av_can_upload(), public.av_reported(text),
  public.me_avatar(), public.me_avatar_set(text), public.avatar_report(uuid), public.avatar_admin(text, uuid, text) to authenticated;

-- isi awal dari foto yang sekarang tampil
insert into public.player_avatar(user_id, g) select user_id, avatar from public.players on conflict do nothing;
