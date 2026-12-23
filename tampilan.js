// Ngubah keadaan jadi HTML. Gak nyimpan apa-apa dan gak nyentuh halamannya langsung.
// k = {layar, bulan, saring, tutupMata, terakhir, hariIni, data}, isi data-nya dijelasin di hitung.js
import {BAGIAN, KATEGORI, NAMA_JENIS, angka, dompetAktif, dompetAwal, ringkasan, rupiah, saldo, saldoKartu, trading, urut} from './hitung.js';
import {LOGO, SAKU, hias, ikon, seni} from './ikon.js';

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

// ---------- tulisan ----------
export const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const huruf = nama => esc([...nama][0].toUpperCase());
const tgl = t => `${+t.slice(8)} ${BULAN[t.slice(5, 7) - 1]}`;
const rp = (k, n, plus) => k.tutupMata ? 'Rp••••••' : rupiah(n, plus);
const kecilRp = (teks, kecil) => kecil ? teks.replace('Rp', '<small>Rp</small>') : teks;

// angka besar yang jalan dari nilai lama ke nilai baru. Jalannya di gambar() (aplikasi.js), pakai bentuk() biar tulisannya sama
export const bentuk = (n, {kecil, plus}) => kecilRp(rupiah(n, plus), kecil);
const hitung = (k, kunci, n, cara = {}) =>
  `<span class="besar" data-hitung="${kunci}" data-nilai="${n}"${Object.keys(cara).map(c => ` data-${c}="1"`).join('')}>${kecilRp(rp(k, n, cara.plus), cara.kecil)}</span>`;

const orang = (k, id) => k.data.anggota.find(a => a.id === id);
const cari = (k, id) => k.data.dompet.find(d => d.id === id);
const namaDompet = (k, d) => `<i class="titik ${orang(k, d.pemilik).warna}"></i>${esc(d.nama)}${d.dihapus ? ' (dihapus)' : ''}`;
const tempat = (k, x) => [x.dari, x.ke].filter(Boolean).map(id => namaDompet(k, cari(k, id))).join(' ke ') || 'Saldo gak diubah';
const namaTransaksi = x => esc(x.catatan) || x.kategori
  || {masuk: 'Pemasukan', pindah: 'Pindah saldo', koreksi: 'Koreksi saldo', deposit: 'Deposit trading', payout: 'Payout trading'}[x.jenis];

export const isiAwas = teks => teks && ikon('awas') + `<span>${esc(teks)}</span>`;
const awas = (teks = '') => `<p class="awas" role="alert"${teks ? '' : ' hidden'}>${isiAwas(teks)}</p>`;

// ---------- potongan yang dipakai di beberapa halaman ----------
const polaPanel = '<svg class="pola" viewBox="0 0 400 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><use href="#p-panel"/></svg>';
const tombolMata = k => `<button class="mata" data-aksi="mata" aria-pressed="${k.tutupMata}" aria-label="Sembunyikan saldo">${ikon(k.tutupMata ? 'merem' : 'mata')}</button>`;

function baris(k, x) {
  const arah = x.jenis === 'pindah' ? 0 : x.ke || x.jenis === 'payout' ? 1 : -1;
  return `<button class="baris" data-aksi="buka" data-id="${x.id}">${seni(x.kategori?.toLowerCase() ?? (BAGIAN.trading.includes(x.jenis) ? 'trading' : x.jenis))}
    <span class="nama">${namaTransaksi(x)}</span><span class="uangnya${arah > 0 ? ' plus' : ''}">${arah ? rp(k, arah * x.rp, true) : rp(k, x.rp)}</span>
    <span class="sub">${tempat(k, x)}, ${tgl(x.tgl)}</span></button>`;
}

// kartu hero: tombol di Beranda, kotak biasa di popup-nya
function uang(k, a, tombol) {
  const n = dompetAktif(k.data, a.id).length, nilai = saldoKartu(k.data, a.id);
  const isi = `${hias(a.warna)}<span class="uang-atas"><b>${tombol ? 'Dompet ' + esc(a.nama) : 'Saldo'}</b><span>${n ? n + ' dompet' : 'belum ada dompet'}</span></span>`;
  return tombol ? `<button class="uang ${a.warna}" data-aksi="kartu" data-pemilik="${a.id}">${isi}${hitung(k, a.id, nilai)}<span class="lingkar">${ikon('kanan')}</span></button>`
    : `<div class="uang ${a.warna}">${isi}<span class="besar">${rp(k, nilai)}</span></div>`;
}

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
  beranda(k) {
    const {anggota, transaksi} = k.data, total = anggota.reduce((s, a) => s + saldoKartu(k.data, a.id), 0);
    const tulisTgl = gaya => new Date(k.hariIni + 'T00:00').toLocaleDateString('id-ID', gaya);
    return `<section class="panel">${polaPanel}
      <header><h1 class="merek">${LOGO}DompetKita</h1><span class="redup">${tulisTgl({weekday: 'long', day: 'numeric', month: 'short'})}</span></header>
      <div class="saldo"><div class="saldo-kiri">
          <div class="saldo-angka" style="--n:${angka(total).length + (total < 0)}">${hitung(k, 'total', total, {kecil: 1})}${tombolMata(k)}</div>
          <span class="sub">saldo berdua</span>
          <button class="bulan-ini" data-aksi="ke" data-layar="riwayat">${ikon('grafik')}<span><b>${rp(k, ringkasan(transaksi, k.hariIni.slice(0, 7)).keluar)}</b> terpakai di <i>${tulisTgl({month: 'long'})}${ikon('kanan', 'kecil')}</i></span></button></div>
        <div class="cepat"><button data-aksi="catat" data-jenis="masuk">${ikon('plus')}Pemasukan</button><button data-aksi="catat" data-jenis="keluar">${ikon('kurang')}Pengeluaran</button></div></div>
      <div class="pil-baris"><button data-aksi="catat" data-jenis="pindah">${ikon('pindah')}Pindah saldo${ikon('kanan', 'kecil')}</button>
        <button data-aksi="ke" data-layar="trading">${ikon('trading')}Trading ${rp(k, trading(transaksi).selisih, true)}${ikon('kanan', 'kecil')}</button></div></section>
    <div class="lantai"><div class="tumpuk">${anggota.map(a => uang(k, a, true)).join('')}${SAKU}</div>
      <section class="kartu"><h2>Catat pengeluaran</h2><div class="ubin-grid">${KATEGORI.map(n => `<button class="ubin" data-aksi="catat" data-jenis="keluar" data-kategori="${n}">${seni(n.toLowerCase())}${n}</button>`).join('')}</div></section>
      <div class="judul"><h2>Transaksi terakhir</h2><button class="pil-hijau" data-aksi="ke" data-layar="riwayat">Cek semua${ikon('panah')}</button></div>
      <section class="kartu">${urut(transaksi.filter(x => x.dari || x.ke)).slice(0, 5).map(x => baris(k, x)).join('') || '<p class="kosong">Belum ada transaksi. Catat yang pertama lewat tombol biru di bawah.</p>'}</section></div>`;
  },
};

// ---------- lembar ----------
const kepala = (judul, kembali) => `<div class="kepala">${kembali ? `<button type="button" class="tombol-ikon" data-aksi="kartu" data-pemilik="${kembali}" aria-label="Kembali">${ikon('kiri')}</button>`
  : `<button type="button" class="tombol-ikon" data-aksi="tutup" aria-label="Tutup">${ikon('tutup')}</button>`}<h2 id="judul">${judul}</h2></div>`;
const kaki = tombol => `<div class="kaki">${awas()}${tombol}</div>`;
const cap = (k, d) => `<span class="cap ${orang(k, d.pemilik).warna}">${d.nama.length <= 4 ? esc(d.nama) : huruf(d.nama)}</span>`;

// lebar isian nominal dihitung per angka, soalnya titik cuma 0,42 kali lebar angka
export const lebarAngka = teks => [...teks].reduce((n, c) => n + (c === '.' ? .42 : 1), 0) || 1;
const nominal = (nilai, label) => `<label class="nominal" style="--n:${lebarAngka(nilai)}">Rp<input name="rp" inputmode="numeric" autocomplete="off" placeholder="0" aria-label="${label}" data-uang data-fokus value="${nilai}">${ikon('pensil')}</label>`;

// isi satu baris pilihan dompet, dipakai di kotak terpilih dan di daftarnya. null = "Jangan ubah saldo", undefined = belum ada yang dipilih
export const barisDompet = (k, d, awalan) => d ? `${cap(k, d)}<span class="dua-baris"><b>${esc(d.nama)}</b><small>${awalan} ${esc(orang(k, d.pemilik).nama)}, ${rp(k, saldo(k.data.transaksi, d.id))}</small></span>`
  : d === null ? '<span class="cap">Rp</span><span class="dua-baris"><b>Jangan ubah saldo</b><small>Buat transaksi lama</small></span>'
  : `<span class="cap">?</span><span class="dua-baris"><b>Pilih dompet</b><small>${awalan} dompet mana</small></span>`;
function sumber(k, nama, dipilih, trading) {
  const pilihan = [...k.data.anggota.flatMap(a => dompetAktif(k.data, a.id)), ...(trading ? [null] : [])];
  if (!pilihan.length) return '<p>Belum ada dompet. Tambah dulu dari kartu di Beranda.</p>';
  return `<details class="sumber" data-awalan="${nama === 'dari' ? 'Dari' : 'Ke'}"><summary><span class="terpilih"></span><span class="panah">${ikon('bawah', 'kecil')}</span></summary>
    <div class="opsi">${pilihan.map(d => `<label>${barisDompet(k, d, 'Dompet')}${ikon('centang')}<input type="radio" name="${nama}" value="${d?.id ?? ''}"${(d?.id ?? null) === dipilih ? ' checked' : ''}></label>`).join('')}</div></details>`;
}

// x = isi form, nanti = semua transaksi kalau x jadi disimpan
export const rincian = (k, x, nanti) => !x.rp ? '' : [x.dari, x.ke].filter(Boolean).map(id => {
  const s = saldo(nanti, id);
  return `<dt>Saldo ${esc(cari(k, id).nama)} jadi</dt><dd${s < 0 ? ' class="minus"' : ''}>${rp(k, s)}</dd>`;
}).join('') + (x.usd ? `<dt>Kurs per dolar</dt><dd data-kurs>${rp(k, Math.round(x.rp / x.usd))}</dd>` : '');

export const lembar = {
  kartu(k, idAnggota, atur) {
    const a = orang(k, idAnggota);
    return `${kepala(`Dompet ${esc(a.nama)}`)}<div class="badan"><div class="tumpuk">${uang(k, a)}${SAKU}</div>
    <div class="judul"><h2>Daftar dompet</h2><button class="pil-hijau" data-aksi="tambah" data-pemilik="${a.id}">Tambah${ikon('plus')}</button></div>
    <div class="susun">${dompetAktif(k.data, a.id).map(d => `<div class="dompet">${cap(k, d)}<b>${esc(d.nama)}</b><span>${rp(k, saldo(k.data.transaksi, d.id))}</span>
      <button class="tombol-ikon" data-aksi="atur" data-id="${d.id}" aria-expanded="${atur === d.id}" aria-label="Atur ${esc(d.nama)}">${ikon('titik3')}</button>
      ${atur === d.id ? `<div class="atur"><button data-aksi="nama" data-id="${d.id}">Ubah nama</button><button data-aksi="koreksi" data-id="${d.id}">Koreksi saldo</button><button data-aksi="hapusDompet" data-id="${d.id}">Hapus</button></div>` : ''}</div>`).join('')
      || '<p class="kartu">Belum ada dompet. Tambah yang pertama, misalnya BCA atau Tunai.</p>'}</div></div>`;
  },
  tambah: (k, idAnggota) => `<form data-form="tambah" data-pemilik="${idAnggota}" novalidate>${kepala(`Tambah ke Dompet ${esc(orang(k, idAnggota).nama)}`, idAnggota)}<div class="badan"><section class="kartu isi-transaksi">
      <label class="isian">Nama dompet<input name="nama" maxlength="20" autocomplete="off" placeholder="Misalnya Mandiri" data-fokus></label>
      <label class="isian">Saldo awal (boleh dikosongin)<input name="rp" inputmode="numeric" autocomplete="off" placeholder="0" data-uang></label></section></div>${kaki('<button class="utama">Tambah dompet</button>')}</form>`,
  nama(k, id) {
    const d = cari(k, id);
    return `<form data-form="nama" data-id="${id}" novalidate>${kepala(`Ubah nama ${esc(d.nama)}`, d.pemilik)}<div class="badan"><section class="kartu">
      <label class="isian">Nama dompet<input name="nama" maxlength="20" autocomplete="off" value="${esc(d.nama)}" data-fokus></label></section></div>${kaki('<button class="utama">Simpan nama</button>')}</form>`;
  },
  koreksi(k, id, nilai = '') {
    const d = cari(k, id);
    return `<form data-form="koreksi" data-id="${id}" novalidate>${kepala(`Koreksi saldo ${esc(d.nama)}`, d.pemilik)}<div class="badan">
      <section class="kartu isi-transaksi"><p>Di aplikasi: <b>${rp(k, saldo(k.data.transaksi, id))}</b>. Isi saldo yang sebenarnya, selisihnya dicatat otomatis.</p>${nominal(nilai, 'Saldo sebenarnya')}</section></div>${kaki('<button class="utama">Simpan koreksi</button>')}</form>`;
  },
  hapusDompet(k, id) {
    const d = cari(k, id), sisa = saldo(k.data.transaksi, id), nama = esc(d.nama);
    return `${kepala(sisa ? `${nama} masih ada saldonya` : `Hapus ${nama}?`, d.pemilik)}
      <div class="badan"><p>${sisa ? `Sisa saldonya ${rp(k, sisa)}. Kosongin dulu, baru ${nama} bisa dihapus.` : 'Dompetnya hilang dari daftar. Riwayat transaksinya tetap ada.'}</p></div>
      ${kaki(sisa ? `${sisa > 0 && dompetAktif(k.data).length > 1 ? `<button class="utama" data-aksi="pindahin" data-id="${id}">Pindahin ke dompet lain</button>` : ''}<button class="kedua" data-aksi="koreksi" data-id="${id}" data-nilai="0">Koreksi jadi Rp0</button>`
        : `<button class="bahaya" data-aksi="hapusDompetYa" data-id="${id}">Hapus dompet</button>`)}`;
  },

  // lama = transaksi yang diubah, awal = isian yang udah kepilih duluan. Bagian yang kosong diisi segarkanForm() di aplikasi.js
  catat(k, jenis, lama, awal) {
    const terakhir = dompetAwal(k.data, k.terakhir), trading = BAGIAN.trading.includes(jenis), koreksi = jenis === 'koreksi';
    const x = lama ?? {dari: terakhir, ke: terakhir, rp: 0, usd: null, kategori: null, firma: '', catatan: '', tgl: k.hariIni, ...awal};
    return `<form data-form="catat"${lama ? ` data-id="${lama.id}"` : ''} novalidate>${kepala(lama ? 'Ubah transaksi' : trading ? 'Catat trading' : 'Catat transaksi')}
    <div class="badan">
      ${koreksi ? '<input type="hidden" name="jenis" value="koreksi">' : `<fieldset class="pilih" aria-label="Jenis">${(trading ? BAGIAN.trading : ['masuk', 'keluar', 'pindah']).map(j => `<label><input type="radio" name="jenis" value="${j}"${j === jenis ? ' checked' : ''}>${NAMA_JENIS[j]}</label>`).join('')}</fieldset>`}
      <section class="kartu isi-transaksi">
        ${[['dari', 'Dari dompet'], ['ke', 'Ke dompet']].map(([nama, label]) => koreksi ? `<input type="hidden" name="${nama}" value="${x[nama] ?? ''}">`
          : `<fieldset data-bagian="${nama}" aria-label="${label}">${sumber(k, nama, x[nama], trading)}</fieldset>`).join('')}
        ${nominal(x.rp ? angka(x.rp) : '', 'Nominal rupiah')}
        <div class="dua" data-bagian="trading"><label class="isian">Dolar (opsional)<input name="usd" inputmode="decimal" autocomplete="off" placeholder="100" value="${x.usd ? String(x.usd).replace('.', ',') : ''}"></label>
          <label class="isian">Prop firm (opsional)<input name="firma" maxlength="30" autocomplete="off" value="${esc(x.firma)}"></label></div>
        <dl class="rincian"></dl></section>
      <fieldset class="kartu isi-transaksi" data-bagian="kategori" aria-label="Kategori"><div class="ubin-grid kategori" style="margin:0">${KATEGORI.map(n => `<label class="ubin">${seni(n.toLowerCase())}${n}<input type="radio" name="kategori" value="${n}"${n === x.kategori ? ' checked' : ''}></label>`).join('')}</div></fieldset>
      <div class="selip"><label>${ikon('pesan')}<input name="catatan" maxlength="60" autocomplete="off" placeholder="Buat apa? (opsional)" aria-label="Catatan" value="${esc(x.catatan)}"></label>
        <label>${ikon('kalender')}<input type="date" name="tgl" aria-label="Tanggal" max="${k.hariIni}" value="${x.tgl}"></label></div>
    </div>${kaki(`<button class="utama"></button>${lama ? `<button type="button" class="polos" data-aksi="tanyaHapus" data-id="${lama.id}">Hapus transaksi</button>` : ''}`)}</form>`;
  },
  tanyaHapus(k, id) {
    const x = k.data.transaksi.find(y => y.id === id), nanti = k.data.transaksi.filter(y => y !== x);
    return `${kepala(`Hapus ${namaTransaksi(x)}?`)}<div class="badan"><p>Transaksi ${rp(k, x.rp)} tanggal ${tgl(x.tgl)} bakal hilang. ${[x.dari, x.ke].filter(Boolean).map(d => `Saldo ${esc(cari(k, d).nama)} jadi ${rp(k, saldo(nanti, d))}.`).join(' ')}</p></div>
      ${kaki(`<button class="bahaya" data-aksi="hapusYa" data-id="${id}">Hapus transaksi</button><button class="kedua" data-aksi="tutup">Batal</button>`)}`;
  },
};
