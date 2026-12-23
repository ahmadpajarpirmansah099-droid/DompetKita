// Tes alur, jalan di dalam browser (tes/alur.html) lewat server contoh. Dijalanin otomatis sama tes/alur.test.js.
import {PASSWORD, contoh, masukSebagai} from './contoh.js';

// ---------- alat ----------
const F = document.querySelector('iframe'), hasil = [];
let w, geser = 0;
window.jamTes = () => Date.now() + geser;
window.lapor = teks => hasil.push({nama: 'gak ada galat', lolos: false, info: teks});

const tidur = ms => new Promise(r => setTimeout(r, ms));
const q = sel => w.document.querySelector(sel), qa = sel => [...w.document.querySelectorAll(sel)];
const elemen = x => typeof x === 'string' ? q(x) : x;
const teks = x => (elemen(x)?.textContent ?? '').replace(/\s+/g, ' ').trim();
const atas = sel => q(sel).getBoundingClientRect().top, bawah = sel => q(sel).getBoundingClientRect().bottom;
const klik = x => { const el = elemen(x); if (!el) throw Error('gak ketemu: ' + x); el.click(); };
const isi = (nama, nilai) => { const e = q(`#lembar [name=${nama}]`); e.value = nilai; e.dispatchEvent(new w.Event('input', {bubbles: true})); };
const simpan = () => klik('#lembar .utama');
const sama = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const cek = (nama, lolos) => hasil.push({nama, lolos: !!lolos, info: lolos ? '' : `lembar: ${teks('#lembar').slice(0, 300)}\nisi: ${teks('#isi').slice(0, 400)}`});
async function tunggu(syarat, batas = 3000) {
  for (const mulai = performance.now(); ;) {
    try { if (syarat()) return true; } catch { /* belum */ }
    if (performance.now() - mulai > batas) return false;
    await tidur(20);
  }
}
const server = async atur => (await fetch('/tes/atur', {method: 'POST', body: JSON.stringify(atur)})).json();
const majuJam = jam => { geser += jam * 3600000; };
const balik = () => w.document.dispatchEvent(new w.Event('visibilitychange', {bubbles: true}));
async function kunjungi(alamat) {
  await new Promise(selesai => { F.onload = selesai; F.src = alamat; });
  w = F.contentWindow;
}
// alamatnya dibedain biar iframe-nya beneran muat ulang, bukan cuma pindah posisi
const muatUlang = () => kunjungi('/?' + Math.random());
async function buka({akun = null, data = contoh()}) {
  await kunjungi('about:blank');
  localStorage.clear(); F.style.height = '640px';
  geser = new Date(2026, 11, 23, 10) - Date.now();
  await server({mode: 'normal', data});
  if (akun) await masukSebagai(akun, jamTes());
  await muatUlang();
  if (!await tunggu(() => q('#masuk') || !q('#menu').hidden)) throw Error('aplikasinya gak kebuka');
}

// ---------- tes ----------
const tes = {
  async masuk() {
    const masuk = (email, sandi) => { q('#masuk [name=email]').value = email; q('#masuk [name=password]').value = sandi; klik('#masuk .utama'); };
    await buka({akun: null}); masuk('satu@contoh.test', 'salah');
    cek('password salah', await tunggu(() => teks('#masuk .awas') === 'Email atau password salah.') && q('#masuk [name=email]').value === 'satu@contoh.test');
    masuk('asing@contoh.test', PASSWORD);
    cek('akun lain ditolak', await tunggu(() => teks('#masuk .awas') === 'Akun ini gak punya akses ke DompetKita.') && q('#menu').hidden);
    masuk('satu@contoh.test', PASSWORD); cek('berhasil masuk', await tunggu(() => !q('#menu').hidden && !q('#masuk')));
    await muatUlang(); cek('cukup sekali per HP', await tunggu(() => !q('#menu').hidden));
  },

  async sinyal() {
    await buka({akun: 'satu'}); await server({mode: 'putus'}); majuJam(2); await muatUlang();
    cek('sinyal jelek, sesi lama habis', await tunggu(() => /Gak nyambung/.test(teks('#gagal')), 10000) && !q('#masuk'));
    await server({mode: 'normal'}); klik('[data-aksi=cobaLagi]'); cek('coba lagi', await tunggu(() => !q('#menu').hidden));
  },

  async jeda() {
    await buka({akun: 'satu'}); await server({mode: 'jeda'}); await muatUlang(); cek('database dijeda', await tunggu(() => /dijeda/.test(teks('#gagal'))));
    majuJam(2); await muatUlang(); await tunggu(() => q('#gagal'), 10000); await server({mode: 'normal'}); await muatUlang();
    cek('habis dijeda gak usah masuk ulang', await tunggu(() => !q('#menu').hidden));
  },

  async beranda() {
    await buka({akun: 'satu'});
    cek('angka PRD', teks('.saldo-angka .besar') === 'Rp12.670.000' && teks('.uang.biru .besar') === 'Rp3.100.000' && teks('.uang.emas .besar') === 'Rp9.570.000' && teks('.bulan-ini') === 'Rp200.000 terpakai di Desember');
    cek('nama dari database', teks('.uang.biru b') === 'Dompet Satu' && teks('.uang.emas b') === 'Dompet Dua');
    cek('dua kartu kelihatan tanpa digeser', bawah('.uang.emas .besar') < atas('#menu'));
    cek('5 transaksi terakhir', qa('#isi .baris').length === 5 && /Payout trading/.test(teks('#isi .baris')));
    klik('[data-aksi=mata]'); await muatUlang(); await tunggu(() => q('.saldo-angka'));
    cek('saldo tetap ketutup sesudah dibuka lagi', !/(Rp|\$)\d/.test(teks('#isi'))); klik('[data-aksi=mata]');
    majuJam(14); balik(); cek('lewat tengah malam', await tunggu(() => teks('.redup') === 'Kamis, 24 Des'));

    const tambahan = contoh(); tambahan.transaksi.push({...tambahan.transaksi[5], id: 'baru', rp: 100000});
    klik('.uang.emas'); await server({data: tambahan}); balik();
    cek('dicatat di HP lain, popup kartu ikut berubah', await tunggu(() => teks('#lembar .uang .besar') === 'Rp9.670.000' && teks('.saldo-angka .besar') === 'Rp12.770.000'));
    await server({mode: 'putus'}); balik();
    cek('gagal nyegarin, data lama tetap tampil', await tunggu(() => teks('#pesan') === 'Gak nyambung. Ini data terakhir.') && teks('.saldo-angka .besar') === 'Rp12.770.000');
  },

  async dompet() {
    await buka({akun: 'satu'}); klik('.uang.emas'); klik('[data-aksi=tambah]'); isi('nama', 'ocbc'); simpan();
    cek('nama kembar ditolak', teks('#lembar .awas') === 'ocbc udah ada di Dompet Dua. Pakai nama lain.');
    isi('nama', 'Mandiri'); isi('rp', '2000000'); simpan();
    cek('dompet baru langsung muncul', await tunggu(() => /Mandiri ?Rp2\.000\.000/.test(teks('.susun'))) && teks('#isi .uang.emas .besar') === 'Rp11.570.000');
    klik('[data-aksi=tambah]'); isi('nama', '"><img src=x>'); simpan();
    cek('nama aneh tampil apa adanya', await tunggu(() => teks('.susun').includes('"><img src=x>')) && !q('.susun img'));

    await buka({akun: 'satu'}); klik('.uang.biru'); klik('[data-aksi=atur][data-id=tunai]'); klik('[data-aksi=hapusDompet]');
    cek('hapus yang bersaldo ditolak', teks('#judul') === 'Tunai masih ada saldonya' && !q('[data-aksi=hapusDompetYa]'));
    klik('[data-aksi=koreksi]'); isi('rp', '0'); simpan(); cek('koreksi jadi 0', await tunggu(() => /Tunai ?Rp0/.test(teks('.susun'))));
    klik('[data-aksi=atur][data-id=tunai]'); klik('[data-aksi=hapusDompet]'); klik('[data-aksi=hapusDompetYa]');
    cek('dompet 0 hilang, riwayatnya tetap', await tunggu(() => !/Tunai/.test(teks('.susun'))) && (await server({})).data.transaksi.length === 10);

    await buka({akun: 'satu'}); klik('.uang.biru'); klik('[data-aksi=atur][data-id=tunai]'); klik('[data-aksi=nama]'); isi('nama', 'Uang saku'); simpan();
    cek('ubah nama', await tunggu(() => /Uang saku ?Rp450\.000/.test(teks('.susun')) && !/Tunai/.test(teks('.susun'))));

    const lain = contoh(); lain.dompet[1].dihapus = '2026-12-23T03:00:00Z';
    await buka({akun: 'satu'}); klik('.uang.biru'); klik('[data-aksi=atur][data-id=tunai]'); klik('[data-aksi=koreksi]'); isi('rp', '1000'); await server({data: lain}); simpan();
    cek('dompet dihapus dari HP lain', await tunggu(() => teks('#lembar .awas') === 'Dompetnya udah dihapus dari HP lain.'));
    klik('#lembar [aria-label=Kembali]'); cek('balik ke popup sesudah gagal, datanya disegarin', await tunggu(() => q('.susun') && !/Tunai/.test(teks('.susun'))));
    const banyak = contoh(); for (let i = 0; i < 9; i++) banyak.dompet.push({id: 'd' + i, pemilik: 'a1', nama: 'Zona ' + i, dihapus: null});
    await buka({akun: 'satu', data: banyak}); klik('.uang.biru'); klik('[data-aksi=atur][data-id=d8]');
    cek('titik tiga dompet paling bawah, pilihannya kelihatan', bawah('#lembar .atur') <= bawah('#lembar .badan') + 1);
    await buka({akun: 'satu', data: {...contoh(), dompet: [], transaksi: []}}); klik('.uang.biru');
    cek('kartu kosong', teks('#lembar .uang .besar') === 'Rp0' && /Tambah yang pertama/.test(teks('.susun')));
  },
};

// alur.html?masuk cuma ngejalanin bagian itu, tanpa apa-apa semuanya
for (const bagian of location.search ? [location.search.slice(1)] : Object.keys(tes)) {
  try { await tes[bagian](); } catch (e) { hasil.push({nama: `${bagian} selesai sampai akhir`, lolos: false, info: `${e.stack}\nlembar: ${teks('#lembar').slice(0, 300)}\nisi: ${teks('#isi').slice(0, 400)}`}); }
}
await fetch('/tes/hasil', {method: 'POST', body: JSON.stringify(hasil)});
