-- Daftar prop firm di halaman Trading. Dipasang sekali sesudah 01-dasar.sql. Tabel yang lama gak disentuh.

create table public.prop_firm (
  id uuid primary key,  -- dibikin di HP, sama kayak transaksi
  nama text not null check (nama = btrim(nama) and char_length(nama) between 1 and 30),  -- paling panjang sama dengan transaksi.firma, soalnya payout dicocokin lewat nama
  saldo numeric(12, 2) not null check (saldo > 0),  -- dolar
  -- sisanya persen. Kosong = prop firm-nya gak punya aturan itu
  risiko numeric(5, 2) not null check (risiko > 0 and risiko <= 100),  -- sekali trade
  dd_harian numeric(5, 2) check (dd_harian > 0 and dd_harian <= 100),
  dd_total numeric(5, 2) check (dd_total > 0 and dd_total <= 100),
  target numeric(5, 2) check (target > 0 and target <= 100),
  konsistensi numeric(5, 2) check (konsistensi > 0 and konsistensi <= 100)
);
create unique index prop_firm_nama on public.prop_firm (lower(nama));

-- sama dengan yang di 01-dasar.sql, ditambah prop_firm. Izinnya ikut yang lama
create or replace function public.muat() returns json
language sql stable set search_path = '' as $$ select json_build_object(
  'saya', (select private.saya()),
  'anggota', (select coalesce(json_agg(a order by a.warna), '[]') from public.anggota a),
  'dompet', (select coalesce(json_agg(d order by lower(d.nama)), '[]') from public.dompet d),
  'transaksi', (select coalesce(json_agg(t order by t.tgl desc, t.dibuat desc), '[]') from public.transaksi t),
  'prop_firm', (select coalesce(json_agg(p order by lower(p.nama)), '[]') from public.prop_firm p)) $$;

alter table public.prop_firm enable row level security;
create policy anggota on public.prop_firm for all to authenticated using ((select private.saya()) is not null) with check ((select private.saya()) is not null);
revoke all on public.prop_firm from public, anon, authenticated;
grant select, insert, update, delete on public.prop_firm to authenticated;
