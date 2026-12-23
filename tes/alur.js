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
const klik = x => { const el = elemen(x); if (!el) throw Error('gak ketemu: ' + x); el.click(); };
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
};

// alur.html?masuk cuma ngejalanin bagian itu, tanpa apa-apa semuanya
for (const bagian of location.search ? [location.search.slice(1)] : Object.keys(tes)) {
  try { await tes[bagian](); } catch (e) { hasil.push({nama: `${bagian} selesai sampai akhir`, lolos: false, info: `${e.stack}\nlembar: ${teks('#lembar').slice(0, 300)}\nisi: ${teks('#isi').slice(0, 400)}`}); }
}
await fetch('/tes/hasil', {method: 'POST', body: JSON.stringify(hasil)});
