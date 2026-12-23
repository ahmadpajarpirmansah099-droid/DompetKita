-- Tes aturan database. Dijalanin utuh di SQL Editor atau lewat konektor, waktu tabelnya masih kosong semua.
-- Bloknya selalu diakhiri galat, jadi semua yang dikerjain di dalamnya batal sendiri. Lolos kalau galatnya bilang
-- "HASIL n dari n lolos." S dan D anggota, X akun yang gak terdaftar. md5('bca')::uuid cuma cara gampang bikin id yang tetap.
do $tes$
declare
  s uuid := md5('S'); d uuid := md5('D'); x uuid := md5('X');
begin
  if exists (select 1 from public.anggota) or exists (select 1 from public.transaksi) then raise exception 'Gak jadi: tabelnya udah ada isinya.'; end if;

  insert into auth.users (id) values (s), (d), (x);
  insert into public.anggota (id, akun, nama, warna) values (md5('a1')::uuid, s, 'Satu', 'biru'), (md5('a2')::uuid, d, 'Dua', 'emas');
  create temp table hasil (nama text, lolos boolean, dapat text) on commit drop;
  execute $buat$
    create function pg_temp.coba(nama text, akun uuid, perintah text, harap text) returns void language plpgsql as $f$
    declare dapat text;
    begin
      perform set_config('request.jwt.claims', json_build_object('sub', akun)::text, true);
      perform set_config('role', case when akun is null then 'anon' else 'authenticated' end, true);
      begin execute perintah into dapat; exception when others then dapat := sqlstate || ' ' || sqlerrm; end;
      perform set_config('role', 'none', true);
      insert into hasil values (nama, coalesce(dapat, '-') like harap, dapat);
    end $f$ $buat$;

  -- dompet
  perform pg_temp.coba('S nambah BCA', s, $$select public.tambah_dompet(md5('bca')::uuid, md5('a1')::uuid, 'BCA', 5000000, '2026-11-30')$$, '');
  perform pg_temp.coba('S nambah BCA, kiriman ulang', s, $$select public.tambah_dompet(md5('bca')::uuid, md5('a1')::uuid, 'BCA', 5000000, '2026-11-30')$$, '');
  perform pg_temp.coba('kiriman ulang gak jadi dobel', s, $$select concat_ws('|', (select count(*) from public.dompet), count(*), sum(rp), min(catatan)) from public.transaksi where ke = md5('bca')::uuid$$, '1|1|5000000|Saldo awal');
  perform pg_temp.coba('D langsung pakai dompetnya', d, $$insert into public.transaksi (id, jenis, rp, dari, kategori, tgl) values (md5('t0')::uuid, 'keluar', 100000, md5('bca')::uuid, 'Makan', '2026-12-01') returning rp$$, '100000');
  perform pg_temp.coba('S nambah BCA, kiriman ulang sesudah dipakai', s, $$select public.tambah_dompet(md5('bca')::uuid, md5('a1')::uuid, 'BCA', 5000000, '2026-11-30')$$, '');
  perform pg_temp.coba('pengeluaran D tetap keitung', s, $$select private.saldo(md5('bca')::uuid)$$, '4900000');
  perform pg_temp.coba('S hapus pengeluaran D', s, $$delete from public.transaksi where id = md5('t0')::uuid returning rp$$, '100000');
  perform pg_temp.coba('nama kembar ditolak', s, $$select public.tambah_dompet(md5('lain')::uuid, md5('a1')::uuid, 'bca', 0, '2026-11-30')$$, '23505%');
  perform pg_temp.coba('D ganti nama dompet S', d, $$update public.dompet set nama = 'BCA Utama' where id = md5('bca')::uuid returning nama$$, 'BCA Utama');

  -- tanpa login, dan akun yang gak terdaftar. Dites sesudah ada isinya, biar "0 baris" ada artinya
  perform pg_temp.coba('tanpa login, baca transaksi', null, $$select count(*) from public.transaksi$$, '42501%');
  perform pg_temp.coba('tanpa login, baca dompet', null, $$select count(*) from public.dompet$$, '42501%');
  perform pg_temp.coba('tanpa login, baca anggota', null, $$select count(*) from public.anggota$$, '42501%');
  perform pg_temp.coba('tanpa login, muat()', null, $$select public.muat()$$, '42501%');
  perform pg_temp.coba('tanpa login, koreksi_saldo()', null, $$select public.koreksi_saldo(md5('bca')::uuid, 1, '2026-12-01')$$, '42501%');
  perform pg_temp.coba('tanpa login, tambah_dompet()', null, $$select public.tambah_dompet(md5('x')::uuid, md5('a1')::uuid, 'X', 0, '2026-12-01')$$, '42501%');
  perform pg_temp.coba('X baca semua tabel', x, $$select concat_ws('|', (select count(*) from public.transaksi), (select count(*) from public.dompet), (select count(*) from public.anggota))$$, '0|0|0');
  perform pg_temp.coba('X, saya di muat() kosong', x, $$select public.muat()->>'saya'$$, '-');
  perform pg_temp.coba('X nyatet pengeluaran', x, $$insert into public.transaksi (id, jenis, rp, dari, kategori, tgl) values (md5('x1')::uuid, 'keluar', 1000, md5('bca')::uuid, 'Makan', '2026-12-01')$$, '42501%');  -- tanpa returning, biar yang nolak aturan nulisnya, bukan aturan bacanya
  perform pg_temp.coba('X nambah dompet', x, $$select public.tambah_dompet(md5('x')::uuid, md5('a1')::uuid, 'X', 0, '2026-12-01')$$, '42501%');
  perform pg_temp.coba('X koreksi saldo', x, $$select public.koreksi_saldo(md5('bca')::uuid, 1, '2026-12-01')$$, 'P0001 DOMPET_DIHAPUS');
  perform pg_temp.coba('X ganti nama dompet', x, $$update public.dompet set nama = 'X' returning nama$$, '-');
  perform pg_temp.coba('X ubah transaksi', x, $$update public.transaksi set rp = 1 returning id$$, '-');
  perform pg_temp.coba('X hapus transaksi', x, $$delete from public.transaksi returning id$$, '-');

  -- catat
  perform pg_temp.coba('S catat pengeluaran', s, $$insert into public.transaksi (id, jenis, rp, dari, kategori, tgl) values (md5('t1')::uuid, 'keluar', 150000, md5('bca')::uuid, 'Makan', '2026-12-01') returning rp$$, '150000');
  perform pg_temp.coba('D kirim id yang sama', d, $$insert into public.transaksi (id, jenis, rp, dari, kategori, tgl) values (md5('t1')::uuid, 'keluar', 175000, md5('bca')::uuid, 'Makan', '2026-12-01')
    on conflict (id) do update set id = excluded.id, jenis = excluded.jenis, rp = excluded.rp, dari = excluded.dari, kategori = excluded.kategori, tgl = excluded.tgl returning rp$$, '175000');
  perform pg_temp.coba('tetap satu baris, yang nyatet tetap S', s, $$select concat_ws('|', count(*), sum(rp), bool_and(oleh = md5('a1')::uuid)) from public.transaksi where jenis = 'keluar'$$, '1|175000|t');
  perform pg_temp.coba('keluar tanpa kategori', s, $$insert into public.transaksi (id, jenis, rp, dari, tgl) values (md5('g')::uuid, 'keluar', 1, md5('bca')::uuid, '2026-12-01') returning id$$, '23514%');
  perform pg_temp.coba('kategori ngarang', s, $$insert into public.transaksi (id, jenis, rp, dari, kategori, tgl) values (md5('g')::uuid, 'keluar', 1, md5('bca')::uuid, 'Jajan', '2026-12-01') returning id$$, '23514%');
  perform pg_temp.coba('masuk pakai kategori', s, $$insert into public.transaksi (id, jenis, rp, ke, kategori, tgl) values (md5('g')::uuid, 'masuk', 1, md5('bca')::uuid, 'Makan', '2026-12-01') returning id$$, '23514%');
  perform pg_temp.coba('nominal 0', s, $$insert into public.transaksi (id, jenis, rp, ke, tgl) values (md5('g')::uuid, 'masuk', 0, md5('bca')::uuid, '2026-12-01') returning id$$, '23514%');
  perform pg_temp.coba('pindah ke dompet yang sama', s, $$insert into public.transaksi (id, jenis, rp, dari, ke, tgl) values (md5('g')::uuid, 'pindah', 1, md5('bca')::uuid, md5('bca')::uuid, '2026-12-01') returning id$$, '23514%');
  perform pg_temp.coba('masuk yang dari-nya diisi', s, $$insert into public.transaksi (id, jenis, rp, dari, ke, tgl) values (md5('g')::uuid, 'masuk', 1, md5('bca')::uuid, md5('bca')::uuid, '2026-12-01') returning id$$, '23514%');
  perform pg_temp.coba('pengeluaran pakai dolar', s, $$insert into public.transaksi (id, jenis, rp, dari, kategori, tgl, usd) values (md5('g')::uuid, 'keluar', 1, md5('bca')::uuid, 'Makan', '2026-12-01', 1) returning id$$, '23514%');
  perform pg_temp.coba('jenis ngarang', s, $$insert into public.transaksi (id, jenis, rp, ke, tgl) values (md5('g')::uuid, 'hadiah', 1, md5('bca')::uuid, '2026-12-01') returning id$$, '23514%');
  perform pg_temp.coba('ngaku dicatat orang lain', s, $$insert into public.transaksi (id, jenis, rp, ke, tgl, oleh) values (md5('g')::uuid, 'masuk', 1, md5('bca')::uuid, '2026-12-01', md5('a2')::uuid) returning id$$, '42501%');
  perform pg_temp.coba('ganti yang nyatet', s, $$update public.transaksi set oleh = md5('a2')::uuid returning id$$, '42501%');

  -- koreksi dan hapus dompet. Saldo BCA sebelumnya 5.000.000 - 175.000
  perform pg_temp.coba('koreksi BCA jadi 4.000.000', s, $$select public.koreksi_saldo(md5('bca')::uuid, 4000000, '2026-12-02')$$, '');
  perform pg_temp.coba('selisihnya kecatet di dari', s, $$select concat_ws('|', private.saldo(md5('bca')::uuid), rp, dari = md5('bca')::uuid, ke is null) from public.transaksi where jenis = 'koreksi' and tgl = '2026-12-02'$$, '4000000|825000|t|t');
  perform pg_temp.coba('hapus BCA yang masih bersaldo', s, $$update public.dompet set dihapus = now() where id = md5('bca')::uuid returning nama$$, 'P0001 SALDO_BELUM_NOL');
  perform pg_temp.coba('S nambah Tunai', s, $$select public.tambah_dompet(md5('tunai')::uuid, md5('a1')::uuid, 'Tunai', 500000, '2026-11-30')$$, '');
  perform pg_temp.coba('koreksi Tunai jadi 0', s, $$select public.koreksi_saldo(md5('tunai')::uuid, 0, '2026-12-02')$$, '');
  perform pg_temp.coba('hapus Tunai', s, $$update public.dompet set dihapus = now() where id = md5('tunai')::uuid returning nama$$, 'Tunai');
  perform pg_temp.coba('catat ke dompet terhapus', s, $$insert into public.transaksi (id, jenis, rp, ke, tgl) values (md5('g')::uuid, 'masuk', 1, md5('tunai')::uuid, '2026-12-02') returning id$$, 'P0001 DOMPET_DIHAPUS');
  perform pg_temp.coba('ubah transaksi dompet terhapus', s, $$update public.transaksi set rp = 1 where ke = md5('tunai')::uuid returning id$$, 'P0001 DOMPET_DIHAPUS');
  perform pg_temp.coba('hapus transaksi dompet terhapus', s, $$delete from public.transaksi where ke = md5('tunai')::uuid returning id$$, 'P0001 DOMPET_DIHAPUS');
  perform pg_temp.coba('koreksi dompet terhapus', s, $$select public.koreksi_saldo(md5('tunai')::uuid, 1, '2026-12-02')$$, 'P0001 DOMPET_DIHAPUS');
  perform pg_temp.coba('bikin Tunai baru', s, $$select public.tambah_dompet(md5('tunai2')::uuid, md5('a1')::uuid, 'Tunai', 0, '2026-12-02')$$, '');

  -- trading, dan yang gak boleh ditulis langsung
  perform pg_temp.coba('deposit tanpa ngubah saldo', s, $$insert into public.transaksi (id, jenis, rp, tgl, usd, firma) values (md5('t2')::uuid, 'deposit', 1650000, '2026-12-02', 100, 'Prop A') returning rp$$, '1650000');
  perform pg_temp.coba('semua saldo tetap', s, $$select concat_ws('|', private.saldo(md5('bca')::uuid), private.saldo(md5('tunai')::uuid), private.saldo(md5('tunai2')::uuid))$$, '4000000|0|0');
  perform pg_temp.coba('nulis ke anggota', s, $$update public.anggota set nama = 'X' returning id$$, '42501%');
  perform pg_temp.coba('hapus baris dompet', s, $$delete from public.dompet returning id$$, '42501%');
  perform pg_temp.coba('S muat()', s, $$select concat_ws('|', m->>'saya' = md5('a1')::uuid::text, json_array_length(m->'anggota'), json_array_length(m->'dompet'), json_array_length(m->'transaksi')) from (select public.muat() m) q$$, 't|2|3|6');

  raise exception 'HASIL % dari % lolos. %', (select count(*) filter (where lolos) from hasil), (select count(*) from hasil),
    (select coalesce(string_agg(nama || ' -> ' || coalesce(dapat, '-'), '; '), '') from hasil where lolos is not true);
end $tes$;
