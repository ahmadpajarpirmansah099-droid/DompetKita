// Ngubah keadaan jadi HTML. Gak nyimpan apa-apa dan gak nyentuh halamannya langsung.
// k = {layar, bulan, saring, tutupMata, terakhir, hariIni, data}, isi data-nya dijelasin di hitung.js
import {LOGO, ikon} from './ikon.js';

export const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const huruf = nama => esc([...nama][0].toUpperCase());
const orang = (k, id) => k.data.anggota.find(a => a.id === id);

export const isiAwas = teks => teks && ikon('awas') + `<span>${esc(teks)}</span>`;
const awas = (teks = '') => `<p class="awas" role="alert"${teks ? '' : ' hidden'}>${isiAwas(teks)}</p>`;
const polaPanel = '<svg class="pola" viewBox="0 0 400 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><use href="#p-panel"/></svg>';

// ---------- sebelum datanya ada ----------
const sampul = (isi, kelas = '') => `<section class="panel sampul ${kelas}">${polaPanel}<h1 class="merek">${LOGO}DompetKita</h1><p>${isi}</p></section>`;
export const layarMemuat = () => sampul('Sebentar…', 'penuh');
export const layarGagal = teks => `${sampul('Belum bisa dibuka')}
  <div class="lantai"><section class="kartu lapor" id="gagal"><p>${esc(teks)}</p><button class="utama" data-aksi="cobaLagi">Coba lagi</button></section></div>`;
export const layarMasuk = (teks = '') => `${sampul('Catatan uang berdua')}
  <div class="lantai"><form class="kartu lapor" id="masuk" data-form="masuk" novalidate><h2>Masuk</h2>
    <label class="isian">Email<input type="email" name="email" autocomplete="username" autocapitalize="none" spellcheck="false"></label>
    <label class="isian">Password<input type="password" name="password" autocomplete="current-password"></label>
    ${awas(teks)}<button class="utama">Masuk</button></form></div>`;

// ---------- halaman ----------
export const menu = k => [['beranda', 'Beranda'], ['trading', 'Trading'], ['', 'Catat'], ['riwayat', 'Riwayat'], ['profil', 'Profil']].map(([layar, nama]) => {
  const kini = layar === k.layar;
  if (!layar) return `<button class="catat" data-aksi="catat" data-jenis="keluar"><span class="alas">${ikon('tambah')}</span>${nama}</button>`;
  return `<button data-aksi="ke" data-layar="${layar}"${kini ? ' aria-current="page"' : ''}><span class="alas">${layar === 'profil' ? `<span class="muka">${huruf(orang(k, k.data.saya).nama)}</span>`
    : ikon(layar === 'riwayat' && kini ? 'riwayat-aktif' : layar)}</span>${nama}</button>`;
}).join('');

export const halaman = {
  beranda: () => '',
};
