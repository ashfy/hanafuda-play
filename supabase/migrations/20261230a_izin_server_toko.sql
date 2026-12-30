-- Edge function shop & polar (service_role) ditolak membaca tabel ini, jadi pet tidak tampil untuk pemain dan bayar dolar gagal.
-- Tabel baru di proyek ini TIDAK otomatis bisa dibaca service_role: selalu tulis grant-nya. Sudah diterapkan 30 Des 2026.
grant select, insert, update, delete on public.shop_catalog, public.shop_items to service_role;
grant select on public.saves to service_role;
