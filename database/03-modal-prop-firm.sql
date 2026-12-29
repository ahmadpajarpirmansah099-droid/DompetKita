-- Modal awal tiap akun prop firm, soalnya target sama batas DD dihitung dari modal awal, bukan dari saldo sekarang.
-- Dipasang sekali sesudah 02-prop-firm.sql. Isi yang lama gak disentuh: kosong = belum diisi, dianggap sama dengan saldonya. muat() ikut bawa kolom ini sendiri
alter table public.prop_firm add column modal numeric(12, 2) check (modal > 0);  -- dolar
