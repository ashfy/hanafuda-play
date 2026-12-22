-- Meta Pixel & Conversions API (Developer → Pixel & CAPI, #pixel).
-- Token CAPI hanya bisa dibaca edge function capi (service role); tanpa policy = tertutup untuk anon/authenticated.
create table if not exists public.capi_config (
  id int primary key default 1 check (id = 1),
  pixel_id text not null default '',
  token text not null default '',       -- access token CAPI (rahasia, tidak pernah dikirim ke browser)
  test_code text not null default '',   -- test_event_code; kosong = data sungguhan
  pixel_on boolean not null default false,
  capi_on boolean not null default false,
  ipv6 boolean not null default true,   -- kirim alamat IPv6 pengunjung kalau ada
  skip_eu boolean not null default true,-- jangan lacak pengunjung Eropa (wajib izin dulu di sana)
  last_ok timestamptz,
  last_err text,
  last_err_at timestamptz,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table public.capi_config enable row level security;
revoke all on public.capi_config from anon, authenticated;
grant select, insert, update on public.capi_config to service_role;
insert into public.capi_config(id) values (1) on conflict do nothing;

-- setelan yang boleh diketahui browser: tanpa token, tanpa kode uji
create or replace function public.pixel_public() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object(
    'id', case when pixel_on or capi_on then pixel_id else '' end,
    'px', pixel_on and pixel_id <> '',
    'capi', capi_on and pixel_id <> '' and token <> '',
    'v6', ipv6, 'eu', skip_eu) from capi_config where id = 1), '{}'::jsonb) $$;
revoke all on function public.pixel_public() from public;
grant execute on function public.pixel_public() to anon, authenticated;
