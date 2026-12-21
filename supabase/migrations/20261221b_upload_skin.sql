-- Upload skin dari Dashboard Toko: skin & paket baru tanpa ubah kode.
-- File: storage bucket publik 'arts' (<set>/<cid>.webp preview ber-watermark, <set>/<cid>.bin terenkripsi)
-- dan 'artc' (<set>/<cid>.c.bin versi lawan). Kunci di theme_keys (art:/artc:). Hanya edge function shop yang menulis.
create table if not exists public.shop_items (
  id text primary key,            -- art:<set>-<cid> | pack:<set>-<nama>
  kind text not null check (kind in ('art','pack')),
  set text not null,              -- huruf kecil/angka, diawali 'u'
  set_name text,
  cid int,                        -- kartu 0..47 (skin)
  cards int[],                    -- isi paket
  n text not null,                -- nama Indonesia
  e text,                         -- nama Inggris
  price int,                      -- harga dasar paket (skin pakai harga skin bawaan)
  ver int not null default 1,     -- naik tiap gambar diganti (?v= di URL)
  created_at timestamptz not null default now(),
  created_by uuid
);
alter table public.shop_items enable row level security;
revoke all on public.shop_items from anon, authenticated;
insert into storage.buckets (id, name, public) values ('arts', 'arts', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('artc', 'artc', true) on conflict (id) do nothing;
