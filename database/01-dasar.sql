-- Tabel, aturan akses, dan fungsi DompetKita. Dipasang sekali di database kosong.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table public.anggota (
  id uuid primary key default gen_random_uuid(),
  akun uuid unique references auth.users (id) on delete set null,  -- akun bisa dibikin ulang tanpa kehilangan data
  nama text not null,
  warna text not null unique check (warna in ('biru', 'emas'))     -- unik, jadi paling banyak dua orang
);

create function private.saya() returns uuid
language sql stable security definer set search_path = '' as
$$ select id from public.anggota where akun = (select auth.uid()) $$;

create table public.dompet (
  id uuid primary key,
  pemilik uuid not null references public.anggota (id),
  nama text not null check (nama = btrim(nama) and char_length(nama) between 1 and 20),
  dihapus timestamptz
);
create unique index dompet_nama_aktif on public.dompet (pemilik, lower(nama)) where dihapus is null;

create table public.transaksi (
  id uuid primary key,  -- dibikin di HP, jadi kiriman ulang gak jadi catatan dobel
  jenis text not null,
  rp bigint not null check (rp between 1 and 999999999999),
  dari uuid references public.dompet (id),
  ke uuid references public.dompet (id),
  kategori text check (kategori in ('Makan', 'Belanja', 'Tagihan', 'Transport', 'Rumah', 'Kesehatan', 'Hiburan', 'Lainnya')),
  tgl date not null,
  catatan text not null default '' check (char_length(catatan) <= 60),
  usd numeric(12, 2) check (usd > 0),
  firma text not null default '' check (char_length(firma) <= 30),
  oleh uuid not null default private.saya() references public.anggota (id),
  dibuat timestamptz not null default now(),
  constraint pasangan check (case jenis
    when 'masuk' then dari is null and ke is not null
    when 'keluar' then dari is not null and ke is null
    when 'pindah' then dari is not null and ke is not null and dari <> ke
    when 'koreksi' then (dari is null) <> (ke is null)
    when 'deposit' then ke is null
    when 'payout' then dari is null
    else false end),
  constraint kategori_pas check ((jenis = 'keluar') = (kategori is not null)),
  constraint khusus_trading check (jenis in ('deposit', 'payout') or (usd is null and firma = ''))
);

create function private.saldo(d uuid) returns bigint
language sql stable security definer set search_path = '' as
$$ select coalesce(sum(case when ke = d then rp else -rp end), 0)::bigint from public.transaksi where d in (dari, ke) $$;

-- transaksi yang nyangkut ke dompet terhapus gak bisa ditambah, diubah, atau dihapus
create function private.jaga_transaksi() returns trigger
language plpgsql security definer set search_path = '' as $$
declare kena uuid[] := array[old.dari, old.ke, new.dari, new.ke];
begin
  perform 1 from public.dompet where id = any (kena) order by id for share;
  if exists (select 1 from public.dompet where id = any (kena) and dihapus is not null) then raise exception 'DOMPET_DIHAPUS'; end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
create trigger jaga before insert or update or delete on public.transaksi for each row execute function private.jaga_transaksi();

create function private.jaga_dompet() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if private.saldo(new.id) <> 0 then raise exception 'SALDO_BELUM_NOL'; end if;
  return new;
end $$;
create trigger jaga before update of dihapus on public.dompet for each row
  when (old.dihapus is null and new.dihapus is not null) execute function private.jaga_dompet();

-- selisihnya dihitung di sini, bukan di HP, biar benar walaupun HP satunya baru aja nyatet
create function public.koreksi_saldo(id_dompet uuid, saldo_baru bigint, tanggal date) returns void
language plpgsql set search_path = '' as $$
declare beda bigint;
begin
  perform 1 from public.dompet where id = id_dompet and dihapus is null for update;
  if not found then raise exception 'DOMPET_DIHAPUS'; end if;
  beda := saldo_baru - private.saldo(id_dompet);
  if beda <> 0 then
    insert into public.transaksi (id, jenis, rp, dari, ke, tgl) values (gen_random_uuid(), 'koreksi', abs(beda),
      case when beda < 0 then id_dompet end, case when beda > 0 then id_dompet end, tanggal);
  end if;
end $$;

-- nomor saldo awalnya sama dengan nomor dompetnya, jadi kiriman ulang nimpa saldo awal itu aja, walaupun dompetnya udah kepakai
create function public.tambah_dompet(id_dompet uuid, id_pemilik uuid, nama_dompet text, saldo_awal bigint, tanggal date) returns void
language plpgsql set search_path = '' as $$
begin
  insert into public.dompet (id, pemilik, nama) values (id_dompet, id_pemilik, nama_dompet)
    on conflict (id) do update set nama = excluded.nama;
  delete from public.transaksi where id = id_dompet;
  if saldo_awal > 0 then
    insert into public.transaksi (id, jenis, rp, ke, tgl, catatan) values (id_dompet, 'koreksi', saldo_awal, id_dompet, tanggal, 'Saldo awal');
  end if;
end $$;

-- semua data dalam satu jawaban: gak kena batas jumlah baris, dan isinya dari saat yang sama
create function public.muat() returns json
language sql stable set search_path = '' as $$ select json_build_object(
  'saya', (select private.saya()),
  'anggota', (select coalesce(json_agg(a order by a.warna), '[]') from public.anggota a),
  'dompet', (select coalesce(json_agg(d order by lower(d.nama)), '[]') from public.dompet d),
  'transaksi', (select coalesce(json_agg(t order by t.tgl desc, t.dibuat desc), '[]') from public.transaksi t)) $$;

alter table public.anggota enable row level security;
alter table public.dompet enable row level security;
alter table public.transaksi enable row level security;
create policy baca on public.anggota for select to authenticated using ((select private.saya()) is not null);
create policy anggota on public.dompet for all to authenticated using ((select private.saya()) is not null) with check ((select private.saya()) is not null);
create policy anggota on public.transaksi for all to authenticated using ((select private.saya()) is not null) with check ((select private.saya()) is not null);

revoke all on public.anggota, public.dompet, public.transaksi from public, anon, authenticated;
grant select on public.anggota, public.dompet, public.transaksi to authenticated;
grant insert (id, pemilik, nama), update (nama, dihapus) on public.dompet to authenticated;
grant insert (id, jenis, rp, dari, ke, kategori, tgl, catatan, usd, firma), delete on public.transaksi to authenticated;
grant update (id, jenis, rp, dari, ke, kategori, tgl, catatan, usd, firma) on public.transaksi to authenticated;  -- id ikut, dipakai kiriman ulang

revoke execute on all functions in schema private from public, anon;
grant execute on function private.saya(), private.saldo(uuid) to authenticated;
revoke execute on function public.muat(), public.koreksi_saldo(uuid, bigint, date), public.tambah_dompet(uuid, uuid, text, bigint, date) from public, anon;
grant execute on function public.muat(), public.koreksi_saldo(uuid, bigint, date), public.tambah_dompet(uuid, uuid, text, bigint, date) to authenticated;
