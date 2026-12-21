-- Dashboard Toko (Developer): harga, promo, label, tampil/sembunyi per produk.
-- Hanya dibaca/ditulis edge function shop (service role). Tanpa policy = tertutup untuk anon/authenticated.
create table if not exists public.shop_catalog (
  id text primary key,            -- art:<set>-<cid> | pack:<set>-<nama> | <tema> | '*'
  price int,                      -- harga normal (null = harga bawaan di kode)
  sale int,                       -- harga promo (null = tanpa promo)
  sale_from timestamptz,
  sale_to timestamptz,
  label text,                     -- '', 'baru', 'terlaris', 'terbatas'
  hidden boolean not null default false,
  banner boolean not null default false,
  pin boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table public.shop_catalog enable row level security;
revoke all on public.shop_catalog from anon, authenticated;
