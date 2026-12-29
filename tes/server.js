// Server buat tes dan buat nyoba di laptop: berkas repo apa adanya, ditambah tiruan Supabase buat semua permintaan yang dipakai data.js.
// Nyoba sendiri: node tes/server.js, terus buka http://localhost:4173/tes/buka
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, join, sep} from 'node:path';
import {KATEGORI, namaKembar, saldo} from '../hitung.js';
import {PASSWORD, contoh} from './contoh.js';

const AKAR = join(import.meta.dirname, '..');
const JENIS = {'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.ttf': 'font/ttf'};
const AKUN = {satu: 'a1', dua: 'a2', asing: null};
const BUKA = `<!doctype html><meta charset="utf-8"><title>Versi contoh</title><script type="module">
  import {masukSebagai} from '/tes/contoh.js';
  await masukSebagai('satu'); location.replace('/');
</script>`;

let db = contoh(), mode = 'normal', kirim = 0, keluarDari = '';

// ---------- tiruan database, aturannya sama dengan database/01-dasar.sql ----------
const tolak = (status, isi) => { throw Object.assign(new Error('ditolak'), {status, isi}); };
const galat = (status, code, message) => tolak(status, {code, message, details: null, hint: null});
const dompet = id => db.dompet.find(d => d.id === id);
const jaga = (...baris) => { if (baris.some(x => dompet(x.dari)?.dihapus || dompet(x.ke)?.dihapus)) galat(400, 'P0001', 'DOMPET_DIHAPUS'); };

const KOSONG = {dari: null, ke: null, kategori: null, catatan: '', usd: null, firma: ''};
const KOLOM = ['id', 'jenis', 'rp', 'tgl', ...Object.keys(KOSONG)];
const PASANGAN = {
  masuk: x => !x.dari && x.ke, keluar: x => x.dari && !x.ke, pindah: x => x.dari && x.ke && x.dari !== x.ke,
  koreksi: x => !x.dari !== !x.ke, deposit: x => !x.ke, payout: x => !x.dari,
};
function periksa(x) {
  const lain = Object.keys(x).find(n => !KOLOM.includes(n) && !['oleh', 'dibuat'].includes(n));
  if (lain) galat(400, 'PGRST204', `Could not find the '${lain}' column of 'transaksi' in the schema cache`);
  if ([x.dari, x.ke, x.usd, x.tgl].includes('')) galat(400, '22P02', 'invalid input syntax');
  if ([x.catatan, x.firma, x.tgl].includes(null)) galat(400, '23502', 'null value violates not-null constraint');
  if ([x.dari, x.ke].some(id => id && !dompet(id))) galat(409, '23503', 'violates foreign key constraint');
  const trading = ['deposit', 'payout'].includes(x.jenis);
  if (!PASANGAN[x.jenis]?.(x) || !Number.isInteger(x.rp) || x.rp < 1 || x.rp > 999999999999 || !/^\d{4}-\d\d-\d\d$/.test(x.tgl)
    || (x.jenis === 'keluar') !== (x.kategori !== null) || (x.kategori !== null && !KATEGORI.includes(x.kategori))
    || (x.usd !== null && !(x.usd > 0)) || (!trading && (x.usd !== null || x.firma !== '')) || x.catatan.length > 60 || x.firma.length > 30)
    galat(400, '23514', 'new row for relation "transaksi" violates check constraint');
}
const catat = (x, oleh) => { const baru = {...KOSONG, ...x, oleh, dibuat: new Date().toISOString()}; periksa(baru); jaga(baru); db.transaksi.push(baru); };
function ubah(lama, x) { const baru = {...lama, ...x}; periksa(baru); jaga(lama, baru); Object.assign(lama, baru); }

const KOLOM_PROP = ['id', 'nama', 'saldo', 'modal', 'risiko', 'dd_harian', 'dd_total', 'target', 'konsistensi'], kecil = x => x.nama.toLowerCase();
function simpanProp(x) {
  const lain = Object.keys(x).find(n => !KOLOM_PROP.includes(n)), persen = n => n > 0 && n <= 100;
  if (lain) galat(400, 'PGRST204', `Could not find the '${lain}' column of 'prop_firm' in the schema cache`);
  if (x.nama !== x.nama.trim() || !x.nama || x.nama.length > 30 || !(x.saldo > 0) || (x.modal != null && !(x.modal > 0)) || !persen(x.risiko) || KOLOM_PROP.slice(5).some(n => x[n] !== null && !persen(x[n])))
    galat(400, '23514', 'new row for relation "prop_firm" violates check constraint');
  if (db.prop_firm.some(p => p.id !== x.id && kecil(p) === kecil(x))) galat(409, '23505', 'duplicate key value violates unique constraint "prop_firm_nama"');
  db.prop_firm = [...db.prop_firm.filter(p => p.id !== x.id), x];
}

const FUNGSI = {
  muat: (_, saya) => saya ? {saya, anggota: db.anggota, transaksi: db.transaksi, ...Object.fromEntries(['dompet', 'prop_firm'].map(n => [n, db[n].toSorted((a, b) => kecil(a) < kecil(b) ? -1 : 1)]))}
    : {saya: null, anggota: [], dompet: [], transaksi: [], prop_firm: []},
  koreksi_saldo({id_dompet, saldo_baru, tanggal}, saya) {
    if (!dompet(id_dompet) || dompet(id_dompet).dihapus) galat(400, 'P0001', 'DOMPET_DIHAPUS');
    const beda = saldo_baru - saldo(db.transaksi, id_dompet);
    if (beda) catat({id: crypto.randomUUID(), jenis: 'koreksi', rp: Math.abs(beda), dari: beda < 0 ? id_dompet : null, ke: beda > 0 ? id_dompet : null, tgl: tanggal}, saya);
  },
  tambah_dompet({id_dompet, id_pemilik, nama_dompet, saldo_awal, tanggal}, saya) {
    ubahDompet(dompet(id_dompet) ?? {id: id_dompet, pemilik: id_pemilik, dihapus: null}, {nama: nama_dompet});
    jaga({dari: id_dompet}); db.transaksi = db.transaksi.filter(x => x.id !== id_dompet);
    if (saldo_awal) catat({id: id_dompet, jenis: 'koreksi', rp: saldo_awal, ke: id_dompet, tgl: tanggal, catatan: 'Saldo awal'}, saya);
  },
};
function ubahDompet(d, isi) {
  const baru = {...d, ...isi};
  if (baru.nama !== baru.nama.trim() || !baru.nama || baru.nama.length > 20) galat(400, '23514', 'new row for relation "dompet" violates check constraint');
  if (!baru.dihapus && namaKembar(db, baru.pemilik, baru.nama, baru.id)) galat(409, '23505', 'duplicate key value violates unique constraint "dompet_nama_aktif"');
  if (!d.dihapus && baru.dihapus && saldo(db.transaksi, d.id)) galat(400, 'P0001', 'SALDO_BELUM_NOL');
  if (!dompet(d.id)) db.dompet.push(d);
  Object.assign(d, baru);
}

// saringan yang dipakai data.js cuma ?kolom=eq.nilai dan ?kolom=is.null
const cocok = (x, url) => [...url.searchParams].every(([n, v]) => v.startsWith('eq.') ? String(x[n]) === v.slice(3) : v === 'is.null' ? x[n] === null : true);
function rest(req, url, isi) {
  const nama = url.pathname.split('/').at(-1), akun = /^Bearer akses\.(\w+)$/.exec(req.headers.authorization)?.[1], saya = AKUN[akun];
  if (nama !== 'muat') kirim++;
  if (!akun) galat(401, '42501', `permission denied for ${nama}`);
  if (url.pathname.includes('/rpc/')) return FUNGSI[nama](isi, saya);
  const ini = req.method === 'POST' ? [] : db[nama].filter(x => saya && cocok(x, url));
  if (isi && 'oleh' in isi) galat(403, '42501', `permission denied for table ${nama}`);
  if (req.method === 'POST') {
    if (!saya) galat(403, '42501', 'new row violates row-level security policy');
    if (nama === 'prop_firm') return simpanProp(isi);
    const lama = db.transaksi.find(x => x.id === isi.id);
    if (lama && !/merge-duplicates/.test(req.headers.prefer)) galat(409, '23505', 'duplicate key value violates unique constraint "transaksi_pkey"');
    if (lama) ubah(lama, isi); else catat(isi, saya);
  }
  if (req.method === 'PATCH' && !Object.keys(isi).length) return [];  // sama kayak aslinya
  if (req.method === 'PATCH') ini.forEach(x => nama === 'dompet' ? ubahDompet(x, isi) : ubah(x, isi));
  if (req.method === 'DELETE') { if (nama === 'transaksi') jaga(...ini); db[nama] = db[nama].filter(x => !ini.includes(x)); }
  return /return=representation/.test(req.headers.prefer) ? ini : undefined;
}

// expires_at sengaja gak dikirim: jam di dalam tes bukan jam server, jadi dibiarin dihitung pustakanya dari expires_in
function auth(url, isi) {
  if (url.pathname.endsWith('/logout')) { keluarDari = url.searchParams.get('scope'); return undefined; }
  const akun = url.searchParams.get('grant_type') === 'refresh_token' ? isi.refresh_token.split('.')[1]
    : isi.password === PASSWORD && isi.email.endsWith('@contoh.test') ? isi.email.split('@')[0] : '';
  if (!(akun in AKUN)) tolak(400, {code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials'});
  return {access_token: 'akses.' + akun, token_type: 'bearer', expires_in: 3600, refresh_token: 'segar.' + akun,
    user: {id: 'akun-' + akun, aud: 'authenticated', role: 'authenticated', email: akun + '@contoh.test'}, weak_password: null};
}

// ---------- server ----------
async function berkas(alamat) {
  const f = join(AKAR, alamat === '/' ? 'index.html' : alamat);
  if (!f.startsWith(AKAR + sep)) throw Error('di luar repo');
  const isi = await readFile(f);
  // jam.js disisipin paling atas, jadi kebaca sebelum kode aplikasinya
  return f.endsWith('index.html') ? isi.toString().replace('<head>', '<head><script src="/tes/jam.js"></script>') : isi;
}

export function jalankan(port) {
  let lapor;
  const hasil = new Promise(r => lapor = r);
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://contoh'), alamat = decodeURIComponent(url.pathname);
    const jawab = (status, isi, jenis = 'application/json') => {
      res.writeHead(status, {'content-type': jenis + '; charset=utf-8', 'cache-control': 'no-store', connection: 'close'});  // close: biar browser gak ngirim ulang sendiri
      res.end(jenis === 'application/json' && isi !== undefined ? JSON.stringify(isi) : isi);
    };
    try {
      let teks = '';
      for await (const potong of req) teks += potong;
      const isi = teks ? JSON.parse(teks) : undefined;

      if (alamat === '/tes/hasil') { lapor(isi); return jawab(204); }
      if (alamat === '/tes/buka') { db = contoh(); mode = 'normal'; return jawab(200, BUKA, 'text/html'); }
      if (alamat === '/tes/atur') {
        if (isi.mode || isi.data) kirim = 0;
        if (isi.mode) mode = isi.mode;
        if (isi.data) db = isi.data;
        return jawab(200, {data: db, kirim, keluarDari});
      }
      if (mode === 'tanpa-pustaka' && alamat === '/vendor/supabase.js') return req.socket.destroy();
      if (/^\/(auth|rest)\/v1\//.test(alamat)) {
        const kini = mode;
        if (kini === 'putus-sekali') mode = 'normal';
        if (kini.startsWith('lambat')) await new Promise(r => setTimeout(r, 300));
        if (/^(putus|putus-sekali|lambat-putus)$/.test(kini)) return req.socket.destroy();
        if (kini === 'jeda') return jawab(540, 'Project paused', 'text/plain');
        const dapat = alamat.startsWith('/auth') ? auth(url, isi) : rest(req, url, isi);
        if (kini === 'catat-lalu-putus') return req.socket.destroy();
        return jawab(dapat === undefined ? 204 : 200, dapat);
      }
      if (alamat === '/pengaturan.js') return jawab(200, "export const ALAMAT = location.origin, KUNCI = 'sb_publishable_contoh';", 'text/javascript');
      jawab(200, await berkas(alamat), JENIS[extname(alamat) || '.html'] ?? 'text/plain');
    } catch (e) {
      if (e.isi) jawab(e.status, e.isi);
      else if (e.code === 'ENOENT') jawab(404, 'gak ada', 'text/plain');
      else { console.error(e); jawab(500, {code: 'XX000', message: String(e)}); }
    }
  });
  return new Promise(siap => server.listen(port, '127.0.0.1', () => siap({
    alamat: `http://127.0.0.1:${server.address().port}`, hasil, tutup() { server.closeAllConnections(); server.close(); },
  })));
}

if (import.meta.main) console.log(`Versi contoh: ${(await jalankan(4173)).alamat}/tes/buka`);
