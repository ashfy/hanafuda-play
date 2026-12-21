-- Skin upload berlaku untuk tema tertentu ('' = Klasik). Skin hanya dipakai saat tema itu aktif.
alter table public.shop_items add column if not exists th text not null default '';
