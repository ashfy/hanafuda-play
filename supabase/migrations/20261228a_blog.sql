-- Blog (hanafudaplay.com/blog/). Artikel ditulis di Developer > Blog, halamannya dibuat tools/blog-build.mjs (GitHub Action).
-- Tabel tertutup untuk browser: draf hanya lewat blog_admin (shop_admins), yang terbit lewat blog_public.
create table if not exists public.blog_posts (
  id bigint generated always as identity primary key,
  slug_id text not null unique, slug_en text unique,
  t_id text not null default '', t_en text not null default '',   -- judul
  d_id text not null default '', d_en text not null default '',   -- ringkasan (juga deskripsi di Google)
  b_id text not null default '', b_en text not null default '',   -- isi, format blogmd.js
  cover text not null default '',                                 -- 'cards:0,8,28' atau alamat gambar bucket blog
  live boolean not null default false,
  published_at timestamptz,                                       -- pertama kali terbit; sesudahnya slug terkunci
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), by uuid);
alter table public.blog_posts enable row level security;
revoke all on public.blog_posts from anon, authenticated;
grant all on public.blog_posts to service_role;

create or replace function public.blog_public() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'si', slug_id, 'se', slug_en, 'ti', t_id, 'te', t_en, 'di', d_id, 'de', d_en,
    'bi', b_id, 'be', b_en, 'cover', cover, 'pub', published_at, 'upd', updated_at) order by published_at desc, id desc), '[]')
  from blog_posts where live $$;

create or replace function public.blog_admin(p_act text default 'list', p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public as $$
declare i bigint := nullif(p->>'id', '')::bigint; o blog_posts; on_ boolean := coalesce((p->>'live')::boolean, false);
  si text := btrim(coalesce(p->>'si', '')); se text := nullif(btrim(coalesce(p->>'se', '')), '');
  ti text := btrim(coalesce(p->>'ti', '')); te text := btrim(coalesce(p->>'te', '')); di text := btrim(coalesce(p->>'di', '')); de text := btrim(coalesce(p->>'de', ''));
  bi text := coalesce(p->>'bi', ''); be text := coalesce(p->>'be', ''); cv text := btrim(coalesce(p->>'cover', '')); en boolean;
begin
  if not av_admin() then raise exception 'khusus developer'; end if;
  if i is not null then select * into o from blog_posts where id = i; if o.id is null then raise exception 'Artikel tidak ditemukan.'; end if; end if;
  if p_act = 'save' then
    en := te <> '' or btrim(be) <> '';
    if ti = '' then raise exception 'Isi judul Indonesia dulu.'; end if;
    if length(ti) > 120 or length(te) > 120 or length(di) > 300 or length(de) > 300 or length(bi) > 60000 or length(be) > 60000 then raise exception 'Teks terlalu panjang.'; end if;
    if o.published_at is not null then si := o.slug_id; se := coalesce(o.slug_en, se); end if;
    if not en and o.slug_en is null then se := null; end if;
    if si !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(si) > 80 or si = 'en' then raise exception 'Alamat artikel hanya huruf kecil, angka, dan tanda hubung.'; end if;
    if se is not null and (se !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(se) > 80) then raise exception 'Alamat Inggris hanya huruf kecil, angka, dan tanda hubung.'; end if;
    if exists (select 1 from blog_posts where (slug_id = si or slug_en = se) and id is distinct from i) then raise exception 'Alamat artikel sudah dipakai artikel lain.'; end if;
    if cv <> '' and cv !~ '^cards:[0-9]{1,2}(,[0-9]{1,2}){0,4}$' and cv !~ '^https://kqlqewzwdbbupbewpbye\.supabase\.co/storage/v1/object/public/blog/[a-z0-9]{8,40}\.jpg$' then raise exception 'Gambar sampul tidak dikenal.'; end if;
    if on_ and (di = '' or btrim(bi) = '') then raise exception 'Isi ringkasan dan isi artikel Indonesia dulu.'; end if;
    if on_ and en and (te = '' or de = '' or btrim(be) = '' or se is null) then raise exception 'Versi Inggris belum lengkap. Lengkapi, atau kosongkan judul dan isinya.'; end if;
    if i is null then
      insert into blog_posts(slug_id, slug_en, t_id, t_en, d_id, d_en, b_id, b_en, cover, live, published_at, by)
        values (si, se, ti, te, di, de, bi, be, cv, on_, case when on_ then now() end, auth.uid()) returning id into i;
    else update blog_posts set slug_id = si, slug_en = se, t_id = ti, t_en = te, d_id = di, d_en = de, b_id = bi, b_en = be, cover = cv, live = on_,
      published_at = coalesce(published_at, case when on_ then now() end), updated_at = now(), by = auth.uid() where id = i; end if;
  elsif p_act = 'off' then update blog_posts set live = false, updated_at = now() where id = i;
  elsif p_act = 'del' then delete from blog_posts where id = i;
  elsif p_act <> 'list' then raise exception 'aksi tidak dikenal'; end if;
  return jsonb_build_object('id', i, 'list', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'si', b.slug_id, 'se', b.slug_en, 'ti', b.t_id, 'te', b.t_en,
    'di', b.d_id, 'de', b.d_en, 'bi', b.b_id, 'be', b.b_en, 'cover', b.cover, 'live', b.live, 'pub', b.published_at, 'upd', b.updated_at) order by b.id desc) from blog_posts b), '[]'));
end $$;

revoke execute on function public.blog_public(), public.blog_admin(text, jsonb) from public, anon, authenticated;
grant execute on function public.blog_public() to anon, authenticated;
grant execute on function public.blog_admin(text, jsonb) to authenticated;

-- gambar artikel: publik dibaca, hanya admin yang upload/hapus
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('blog', 'blog', true, 3145728, array['image/jpeg']) on conflict (id) do nothing;
create policy "blog upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'blog' and name ~ '^[a-z0-9]{8,40}\.jpg$' and public.av_admin());
create policy "blog read admin" on storage.objects for select to authenticated using (bucket_id = 'blog' and public.av_admin());
create policy "blog delete" on storage.objects for delete to authenticated using (bucket_id = 'blog' and public.av_admin());
