-- Tes aturan tabel prop_firm. Beda sama aturan.sql, yang ini boleh dijalanin waktu database-nya udah ada isinya: bloknya selalu
-- diakhiri galat, jadi semua yang dikerjain di dalamnya batal sendiri. Lolos kalau galatnya bilang "HASIL n dari n lolos."
-- Kalau berkas database yang belum dipasang ditempel di atasnya dan dikirim barengan, pemasangannya ikut batal. Jadi bisa dicoba dulu sebelum dipasang beneran.
-- S anggota yang udah ada, X akun yang gak terdaftar. Cuma nyentuh prop_firm, catatan lainnya cuma dihitung.
do $tes$
declare
  s uuid := (select akun from public.anggota where warna = 'biru'); x uuid := gen_random_uuid();
begin
  if s is null then raise exception 'Gak jadi: belum ada anggotanya.'; end if;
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

  perform pg_temp.coba('S nambah, aturan yang gak ada dikosongin', s, $$insert into public.prop_firm (id, nama, saldo, risiko, dd_harian, dd_total, target, konsistensi) values (md5('p1')::uuid, 'Tes Aturan', 50000, 1, null, 10, null, 40) returning saldo$$, '50000.00');
  perform pg_temp.coba('S kirim id yang sama', s, $$insert into public.prop_firm (id, nama, saldo, risiko, dd_harian, dd_total, target, konsistensi) values (md5('p1')::uuid, 'Tes Aturan', 45000.5, 0.75, 5, 10, 8, 40)
    on conflict (id) do update set id = excluded.id, nama = excluded.nama, saldo = excluded.saldo, risiko = excluded.risiko, dd_harian = excluded.dd_harian, dd_total = excluded.dd_total, target = excluded.target, konsistensi = excluded.konsistensi returning saldo$$, '45000.50');
  perform pg_temp.coba('tetap satu, dan muat() ikut bawa', s, $$select string_agg(concat_ws('|', p->>'saldo', p->>'risiko', p->>'dd_harian', p->>'target'), ';') from json_array_elements(public.muat()->'prop_firm') p where p->>'nama' = 'Tes Aturan'$$, '45000.50|0.75|5.00|8.00');
  -- modal: 03-modal-prop-firm.sql. Yang nyimpan tanpa modal itu aplikasi versi lama yang masih kebuka di HP
  perform pg_temp.coba('modalnya kosong kalau gak diisi, dan ikut di muat()', s, $$select string_agg(coalesce(p->>'modal', 'kosong'), ';') from json_array_elements(public.muat()->'prop_firm') p where p->>'nama' = 'Tes Aturan'$$, 'kosong');
  perform pg_temp.coba('modal 0', s, $$update public.prop_firm set modal = 0 where id = md5('p1')::uuid$$, '23514%');
  perform pg_temp.coba('S isi modal', s, $$insert into public.prop_firm (id, nama, saldo, modal, risiko) values (md5('p1')::uuid, 'Tes Aturan', 45000.5, 50000, 0.75) on conflict (id) do update set modal = excluded.modal returning modal$$, '50000.00');
  perform pg_temp.coba('aplikasi versi lama nyimpan lagi, modalnya gak ilang', s, $$insert into public.prop_firm (id, nama, saldo, risiko) values (md5('p1')::uuid, 'Tes Aturan', 46000, 0.75) on conflict (id) do update set saldo = excluded.saldo returning modal$$, '50000.00');
  perform pg_temp.coba('isi muat() yang lama tetap', s, $$select concat_ws('|', m->>'saya' is not null, json_array_length(m->'anggota') = (select count(*) from public.anggota), json_array_length(m->'dompet') = (select count(*) from public.dompet), json_array_length(m->'transaksi') = (select count(*) from public.transaksi)) from (select public.muat() m) q$$, 't|t|t|t');

  perform pg_temp.coba('nama kembar ditolak', s, $$insert into public.prop_firm (id, nama, saldo, risiko) values (md5('p2')::uuid, 'TES aturan', 1000, 1)$$, '23505%');
  perform pg_temp.coba('nama kosong', s, $$insert into public.prop_firm (id, nama, saldo, risiko) values (md5('p2')::uuid, '', 1000, 1)$$, '23514%');
  perform pg_temp.coba('nama ada spasi di ujung', s, $$insert into public.prop_firm (id, nama, saldo, risiko) values (md5('p2')::uuid, 'Tes 2 ', 1000, 1)$$, '23514%');
  perform pg_temp.coba('saldo 0', s, $$insert into public.prop_firm (id, nama, saldo, risiko) values (md5('p2')::uuid, 'Tes 2', 0, 1)$$, '23514%');
  perform pg_temp.coba('risiko kosong', s, $$insert into public.prop_firm (id, nama, saldo) values (md5('p2')::uuid, 'Tes 2', 1000)$$, '23502%');
  perform pg_temp.coba('risiko lewat 100', s, $$insert into public.prop_firm (id, nama, saldo, risiko) values (md5('p2')::uuid, 'Tes 2', 1000, 101)$$, '23514%');
  perform pg_temp.coba('target 0', s, $$insert into public.prop_firm (id, nama, saldo, risiko, target) values (md5('p2')::uuid, 'Tes 2', 1000, 1, 0)$$, '23514%');

  -- dites waktu ada isinya, biar "0 baris" ada artinya
  perform pg_temp.coba('tanpa login, baca', null, $$select count(*) from public.prop_firm$$, '42501%');
  perform pg_temp.coba('tanpa login, nambah', null, $$insert into public.prop_firm (id, nama, saldo, risiko) values (md5('p2')::uuid, 'Tes 2', 1000, 1)$$, '42501%');
  perform pg_temp.coba('tanpa login, muat()', null, $$select public.muat()$$, '42501%');
  perform pg_temp.coba('X baca', x, $$select concat_ws('|', (select count(*) from public.prop_firm), json_array_length(public.muat()->'prop_firm'))$$, '0|0');
  perform pg_temp.coba('X nambah', x, $$insert into public.prop_firm (id, nama, saldo, risiko) values (md5('p2')::uuid, 'Tes 2', 1000, 1)$$, '42501%');
  perform pg_temp.coba('X ubah', x, $$update public.prop_firm set saldo = 1 returning id$$, '-');
  perform pg_temp.coba('X hapus', x, $$delete from public.prop_firm returning id$$, '-');

  perform pg_temp.coba('S hapus', s, $$delete from public.prop_firm where id = md5('p1')::uuid returning nama$$, 'Tes Aturan');

  raise exception 'HASIL % dari % lolos. %', (select count(*) filter (where lolos) from hasil), (select count(*) from hasil),
    (select coalesce(string_agg(nama || ' -> ' || coalesce(dapat, '-'), '; '), '') from hasil where lolos is not true);
end $tes$;
