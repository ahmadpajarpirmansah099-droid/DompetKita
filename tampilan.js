// Ngubah keadaan jadi HTML. Gak nyimpan apa-apa dan gak nyentuh halamannya langsung.
// k = {layar, bulan, saring, tutupMata, terakhir, hariIni, kepasang, data}, isi data-nya dijelasin di hitung.js
import {BAGIAN, KATEGORI, NAMA_JENIS, PAIR, angka, catatanFirma, cekLot, dolar, dompetAktif, dompetAwal, hitungLot, namaKembar, rinciProp, ringkasan, rupiah, saldo, saldoKartu, trading, ukuranPip, urut} from './hitung.js';
import {LOGO, SAKU, hias, ikon, seni} from './ikon.js';

const WARNA = {Makan: '#E92221', Belanja: '#03B3F0', Tagihan: '#D4A913', Transport: '#078557', Rumah: '#8B3200', Kesehatan: '#F672BC', Hiburan: '#4A2CD4', Lainnya: '#7F8894'};
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

// ---------- tulisan ----------
export const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const huruf = nama => esc([...nama][0].toUpperCase());
const tgl = t => `${+t.slice(8)} ${BULAN[t.slice(5, 7) - 1]}`;
const namaBulan = b => `${BULAN[b.slice(5) - 1]} ${b.slice(0, 4)}`;
const rp = (k, n, plus) => k.tutupMata ? 'Rp••••••' : rupiah(n, plus);
const usd = (k, n) => k.tutupMata ? '$•••' : dolar(n);
const kecilRp = (teks, kecil) => kecil ? teks.replace('Rp', '<small>Rp</small>') : teks;

// angka besar yang jalan dari nilai lama ke nilai baru. Jalannya di gambar() (aplikasi.js), pakai bentuk() biar tulisannya sama
export const bentuk = (n, {kecil, plus}) => kecilRp(rupiah(n, plus), kecil);
const hitung = (k, kunci, n, cara = {}) =>
  `<span class="besar" data-hitung="${kunci}" data-nilai="${n}"${Object.keys(cara).map(c => ` data-${c}="1"`).join('')}>${kecilRp(rp(k, n, cara.plus), cara.kecil)}</span>`;

const orang = (k, id) => k.data.anggota.find(a => a.id === id);
const cari = (k, id) => k.data.dompet.find(d => d.id === id);
// nama banknya boleh sama di dua dompet. Kalau sama, nama orangnya ikut ditulis, misalnya "BCA Satu"
export const sebut = (k, {nama, pemilik}) => nama + (k.data.anggota.some(a => a.id !== pemilik && namaKembar(k.data, a.id, nama)) ? ' ' + orang(k, pemilik).nama : '');
const namaDompet = (k, d) => `<i class="titik ${orang(k, d.pemilik).warna}"></i>${esc(sebut(k, d))}${d.dihapus ? ' (dihapus)' : ''}`;
const tempat = (k, x) => [x.dari, x.ke].filter(Boolean).map(id => `<span>${namaDompet(k, cari(k, id))}</span>`).join(' ke ') || 'Saldo gak diubah';
const namaTransaksi = x => esc(x.catatan) || x.kategori
  || {masuk: 'Pemasukan', pindah: 'Pindah saldo', koreksi: 'Koreksi saldo', deposit: 'Deposit trading', payout: 'Payout trading'}[x.jenis];

export const isiAwas = teks => teks && ikon('awas') + `<span>${esc(teks)}</span>`;
const awas = (teks = '') => `<p class="awas" role="alert"${teks ? '' : ' hidden'}>${isiAwas(teks)}</p>`;

// ---------- potongan yang dipakai di beberapa halaman ----------
const polaPanel = '<svg class="pola" viewBox="0 0 400 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><use href="#p-panel"/></svg>';
const tombolMata = k => `<button class="mata" data-aksi="mata" aria-pressed="${k.tutupMata}" aria-label="Sembunyikan saldo">${ikon(k.tutupMata ? 'merem' : 'mata')}</button>`;

// saring = dompet yang lagi disaring, kanan = tulisan kecil di kanan bawah
function baris(k, x, {saring, kanan, judul = namaTransaksi(x), gambar = x.kategori?.toLowerCase() ?? (BAGIAN.trading.includes(x.jenis) ? 'trading' : x.jenis)} = {}) {
  const arah = x.jenis === 'pindah' && !saring ? 0 : (saring ? x.ke === saring : x.ke) || x.jenis === 'payout' ? 1 : -1;
  return `<button class="baris" data-aksi="buka" data-id="${x.id}">${seni(gambar)}
    <span class="nama">${judul}</span><span class="uangnya${arah > 0 ? ' plus' : ''}">${arah ? rp(k, arah * x.rp, true) : rp(k, x.rp)}</span>
    <span class="sub">${tempat(k, x)}, ${tgl(x.tgl)}</span> ${kanan ? `<span class="sub kanan">${kanan}</span>` : ''}</button>`;
}

const desimal = (n, maks, min = 0) => n.toLocaleString('id-ID', {minimumFractionDigits: min, maximumFractionDigits: maks});
const persen = n => n ? desimal(n, 2) + '%' : '–';
// ukuran akunnya, misalnya 50K, soalnya satu prop firm bisa punya beberapa akun
const capProp = (k, p) => `<span class="cap trading">${k.tutupMata ? huruf(p.nama) : rinciProp(p).modal.toLocaleString('en', {notation: 'compact'}).replace('.', ',')}</span>`;
const batang = maju => `<span class="batang"><i${maju < 100 ? '' : ' class="penuh"'} style="width:${maju}%"></i></span>`;
const naikTurun = (k, n) => `${n > 0 ? '+' : '−'}${usd(k, Math.abs(n))}`;
const profit = (k, {untung, modal}) => `${naikTurun(k, untung)} (${persen(Math.abs(untung) / modal * 100)})`;
function barisProp(k, p) {
  const {payout} = trading(catatanFirma(k.data.transaksi, p.nama)), {untung, target, kurang, maju} = rinciProp(p);
  return `<button class="baris" data-aksi="lihatProp" data-id="${p.id}">${capProp(k, p)}<span class="nama">${esc(p.nama)}</span><span class="uangnya">${usd(k, p.saldo)}</span>
    <span class="sub">${payout ? `Payout ${rp(k, payout)}` : 'Belum ada payout'}</span>${untung ? `<span class="sub kanan ${untung > 0 ? 'plus' : 'minus'}">${naikTurun(k, untung)}</span>` : ''}
    ${target ? `<span class="maju"><span>Target <b>${usd(k, target)}</b> (${persen(p.target)})</span> <span${kurang ? `>kurang ${usd(k, kurang)}` : ' class="plus">tercapai'}</span>${batang(maju)}</span>` : ''}</button>`;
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

  riwayat(k) {
    const {transaksi} = k.data, aktif = semuaDompet(k), dipilih = aktif.find(d => d.id === k.saring), saring = dipilih?.id ?? '';  // dompetnya udah dihapus = Semua
    const {isi, masuk, keluar, kategori} = ringkasan(transaksi, k.bulan, saring);
    const awal = transaksi.reduce((m, x) => (x.dari || x.ke) && x.tgl < m ? x.tgl : m, k.hariIni).slice(0, 7);
    let mulai = 0;
    const potongan = kategori.map(({nama, persen}) => {
      const garis = `<circle cx="20" cy="20" r="15.9155" stroke="${WARNA[nama]}" stroke-dasharray="${Math.max(persen - (kategori.length > 1 ? 1.4 : 0), .6)} 100" stroke-dashoffset="${-mulai}"/>`;
      mulai += persen; return garis;
    }).join('');
    return `<header class="atas"><h1>Riwayat</h1></header>
    <div class="saring"><button data-aksi="saring" data-id="" aria-pressed="${!saring}">Semua</button>${aktif.map(d => `<button data-aksi="saring" data-id="${d.id}" aria-pressed="${d.id === saring}">${namaDompet(k, d)}</button>`).join('')}</div>
    <section class="bulan"><button class="bulat" data-aksi="bulan" data-arah="-1" aria-label="Bulan sebelumnya"${k.bulan <= awal ? ' disabled' : ''}>${ikon('kiri')}</button>
      <p><span>Keluar di ${namaBulan(k.bulan)}</span><span class="besar">${kecilRp(rp(k, keluar), true)}</span><span>Masuk <b>${rp(k, masuk)}</b></span></p>
      <button class="bulat" data-aksi="bulan" data-arah="1" aria-label="Bulan berikutnya"${k.bulan >= k.hariIni.slice(0, 7) ? ' disabled' : ''}>${ikon('kanan')}</button></section>
    <div class="lantai">${kategori.length ? `<section class="kartu"><h2 class="tanya">${ikon('potong')}Ke mana aja uangnya?</h2>
        <div class="kat"><div><svg viewBox="0 0 40 40" aria-hidden="true">${potongan}</svg>
          <ul>${kategori.map(({nama, rp: n, persen}) => `<li>${seni(nama.toLowerCase())}<span>${nama}<small>${rp(k, n)}</small></span><span class="persen"><i style="background:${WARNA[nama]}"></i>${Math.round(persen) || '&lt;1'}%</span></li>`).join('')}</ul></div></div></section>` : ''}
      <section class="kartu"><h2 class="tanya">${ikon('riwayat')}Transaksi</h2>${isi.map(x => baris(k, x, {saring, kanan: `dicatat ${esc(orang(k, x.oleh).nama)}`})).join('') || `<p class="kosong">Belum ada transaksi${dipilih ? ' ' + esc(sebut(k, dipilih)) : ''} di ${namaBulan(k.bulan)}.</p>`}</section></div>`;
  },

  trading(k) {
    const {isi, deposit, payout, selisih, usdDeposit, usdPayout} = trading(k.data.transaksi);
    return `<div class="langit"><header class="atas"><h1>Dompet Trading</h1></header>
      <div class="lantai-saku tumpuk"><section class="uang trading">${hias('trading')}<span class="uang-atas"><b>Selisih</b><span>payout dikurangi deposit</span></span>
        <span class="baris-besar">${hitung(k, 'trading', selisih, {plus: 1})}${tombolMata(k)}</span>
        <span class="adu">${[['deposit', deposit, usdDeposit], ['payout', payout, usdPayout]].map(([jenis, n, dolarnya]) => `<span>Total ${jenis} <small>${usd(k, dolarnya)}</small> <b>${rp(k, n)}</b></span>`).join(' ')}</span></section>${SAKU}</div></div>
    <div class="lantai"><div class="ubin-grid tiga"><button class="ubin" data-aksi="lot">${seni('lot')}Kalkulator lot</button>${[['deposit', 'keluar'], ['payout', 'masuk']].map(([jenis, gambar]) => `<button class="ubin" data-aksi="catat" data-jenis="${jenis}">${seni(gambar)}${NAMA_JENIS[jenis]}</button>`).join('')}</div>
      <div class="judul"><h2>Daftar prop firm</h2><button class="pil-hijau" data-aksi="prop">Tambah${ikon('plus')}</button></div>
      <section class="kartu">${k.data.prop_firm.map(p => barisProp(k, p)).join('') || '<p class="kosong">Belum ada prop firm. Tambah akun yang dipunya, nanti lotnya kehitung sendiri.</p>'}</section>
      <div class="judul"><h2>Riwayat trading</h2></div>
      <section class="kartu">${isi.map(x => baris(k, x, {judul: esc(x.firma) || NAMA_JENIS[x.jenis], gambar: x.jenis === 'payout' ? 'masuk' : 'keluar', kanan: x.jenis + (x.usd ? ' ' + usd(k, x.usd) : '')})).join('')
        || '<p class="kosong">Belum ada deposit atau payout. Catat yang pertama lewat tombol di atas.</p>'}</section></div>`;
  },

  profil(k) {
    const {nama} = orang(k, k.data.saya);
    const pilihan = (aksi, gambar, judul, ket) => `<button class="menu-profil" data-aksi="${aksi}">${ikon(gambar)}<span>${judul}<small>${ket}</small></span>${ikon('kanan', 'kecil')}</button>`;
    return `<header class="atas"><h1>Profil</h1></header>
    <div class="lantai"><section class="kartu akun"><span class="muka">${huruf(nama)}</span>${esc(nama)}<small>Akun yang lagi masuk di HP ini</small></section>
      <section class="kartu">${k.kepasang ? '' : pilihan('pasang', 'hp', 'Download aplikasi', 'Pasang di layar utama HP ini')}${pilihan('unduh', 'unduh', 'Unduh salinan data', 'Satu berkas CSV, bisa dibuka di Google Sheets')}${pilihan('tanyaKeluar', 'akhiri', 'Keluar', 'Perlu password lagi buat masuk')}</section></div>`;
  },
};

// ---------- lembar ----------
const kepala = (judul, kembali, kanan = '') => `<div class="kepala">${kembali ? `<button type="button" class="tombol-ikon" data-aksi="kartu" data-pemilik="${kembali}" aria-label="Kembali">${ikon('kiri')}</button>`
  : `<button type="button" class="tombol-ikon" data-aksi="tutup" aria-label="Tutup">${ikon('tutup')}</button>`}<h2 id="judul">${judul}</h2>${kanan}</div>`;
const kaki = tombol => `<div class="kaki">${awas()}${tombol}</div>`;
const cap = (k, d) => `<span class="cap ${orang(k, d.pemilik).warna}">${d.nama.length <= 4 ? esc(d.nama) : huruf(d.nama)}</span>`;

// lebar isian nominal dihitung per angka, soalnya titik cuma 0,42 kali lebar angka
export const lebarAngka = teks => [...teks].reduce((n, c) => n + (c === '.' ? .42 : 1), 0) || 1;
const nominal = (nilai, label) => `<label class="nominal" style="--n:${lebarAngka(nilai)}">Rp<input name="rp" inputmode="numeric" autocomplete="off" placeholder="0" aria-label="${label}" data-uang data-fokus value="${nilai}">${ikon('pensil')}</label>`;

// isi satu baris pilihan bank, dipakai di kotak terpilih dan di daftarnya. null = "Jangan ubah saldo", undefined = belum ada yang dipilih
export const barisDompet = (k, d) => d ? `${cap(k, d)}<span class="dua-baris"><b>${esc(d.nama)}</b><small>Saldo ${rp(k, saldo(k.data.transaksi, d.id))}</small></span>`
  : d === null ? '<span class="cap">Rp</span><span class="dua-baris"><b>Jangan ubah saldo</b><small>Buat transaksi lama</small></span>'
  : '<span class="cap">?</span><span class="dua-baris"><b>Pilih dompet</b><small>Terus pilih bank atau tunai</small></span>';
const semuaDompet = k => k.data.anggota.flatMap(a => dompetAktif(k.data, a.id));  // dikelompokin per orang
// dompet siapa dulu, baru bank atau tunai di dalamnya. Dompet yang nyala dan isi daftarnya diatur segarkanForm() di aplikasi.js
function sumber(k, nama, dipilih, trading) {
  const pilihan = [...semuaDompet(k), ...(trading ? [null] : [])];
  if (!pilihan.length) return '<p>Belum ada dompet. Tambah dulu dari kartu di Beranda.</p>';
  return `<div class="orang">${nama === 'dari' ? 'Dari' : 'Ke'}<div class="pilih">${k.data.anggota.map(a => `<label class="${a.warna}"><input type="radio" name="kartu-${nama}" value="${a.id}">Dompet ${esc(a.nama)}</label>`).join('')}</div></div>
    <details class="sumber"><summary><span class="terpilih"></span><span class="panah">${ikon('bawah', 'kecil')}</span></summary>
    <div class="opsi">${pilihan.map(d => `<label>${barisDompet(k, d)}${ikon('centang')}<input type="radio" name="${nama}" value="${d?.id ?? ''}"${(d?.id ?? null) === dipilih ? ' checked' : ''}></label>`).join('')}</div></details>`;
}

// x = isi form, nanti = semua transaksi kalau x jadi disimpan
export const rincian = (k, x, nanti) => !x.rp ? '' : [x.dari, x.ke].filter(Boolean).map(id => {
  const s = saldo(nanti, id);
  return `<dt>Saldo ${esc(sebut(k, cari(k, id)))} jadi</dt><dd${s < 0 ? ' class="minus"' : ''}>${rp(k, s)}</dd>`;
}).join('') + (x.usd ? `<dt>Kurs per dolar</dt><dd data-kurs>${rp(k, Math.round(x.rp / x.usd))}</dd>` : '');

// p = prop firm-nya kalau hasil tradenya jadi disimpan
export function rincianHasil(k, p) {
  const r = rinciProp(p);
  return `<dt>Saldo jadi</dt> <dd>${usd(k, p.saldo)}</dd> <dt>Profit jadi</dt> <dd class="${r.untung < 0 ? 'minus' : 'plus'}">${r.untung ? profit(k, r) : usd(k, 0)}</dd>${r.target ? ` <dt>Target profit</dt> <dd>${r.kurang ? `kurang ${usd(k, r.kurang)}` : 'tercapai'}</dd>` : ''}`;
}

// lot tiap prop firm. x = {pair, sl, kurs} dari kalkulatornya. Barisnya udah ada sebelum lotnya keluar, biar isiannya gak loncat waktu diketik
export function hasilLot(k, x) {
  const kurang = cekLot(x), uangnya = n => usd(k, +n.toFixed(2));
  return `<p>${kurang ?? `Stop loss ${desimal(x.sl, 2)} pip, harga gerak ${desimal(x.sl * ukuranPip(x.pair), 5)}.`}</p>` + k.data.prop_firm.map(p => {
    const {lot, rugi, perLot} = kurang ? {} : hitungLot({...x, akun: p.saldo, risiko: p.risiko}), {dd_harian, dd_total} = rinciProp(p);
    const teks = lot === 0 ? `Lot paling kecil (0,01) aja udah rugi ${uangnya(perLot / 100)}, lewat dari risiko ${persen(p.risiko)}.`
      : lot && [dd_harian, dd_total].some(n => n && rugi > n - 1e-6) ? 'Sekali kena stop loss udah nyampe batas DD akun ini.' : '';
    return `<div class="baris">${capProp(k, p)}<span class="nama">${esc(p.nama)}</span><span class="uangnya">${lot ? desimal(lot, 2, 2) + '<small> lot</small>' : '–'}</span>
      <span class="sub">${usd(k, p.saldo)}, risiko ${persen(p.risiko)}</span><span class="sub kanan">${lot ? 'rugi ' + uangnya(rugi) : ''}</span>${teks && `<span class="awas">${isiAwas(teks)}</span>`}</div>`;
  }).join('');
}

export const lembar = {
  // pair = yang terakhir dipakai. Tulisan di atas isian stop loss dan harga, juga hasilnya, diisi segarkanLot() di aplikasi.js
  lot: (k, {pair}) => !k.data.prop_firm.length ? `${kepala('Kalkulator lot')}<div class="badan"><p>Lotnya dihitung dari saldo dan risiko tiap prop firm. Tambah akunnya dulu, cukup sekali.</p></div>${kaki('<button class="utama" data-aksi="prop">Tambah prop firm</button>')}`
    : `<form data-form="lot" novalidate>${kepala('Kalkulator lot')}<div class="badan"><section class="kartu isi-transaksi">
      <div class="dua"><label class="isian"><span></span><input name="sl" inputmode="decimal" autocomplete="off" placeholder="50" data-fokus></label>
        <label class="isian">Pair<select name="pair">${PAIR.map(p => `<option${p === pair ? ' selected' : ''}>${p}</option>`).join('')}</select></label></div>
      <label class="isian"><span></span><input name="kurs" inputmode="decimal" autocomplete="off"></label></section>
    <section class="kartu hasil" aria-live="polite"></section>
    <p>Belum termasuk komisi dan spread. Sebelum dipakai beneran, cocokin dulu sekali sama platform trading-nya, soalnya ukuran 1 lot bisa beda tiap prop firm.</p></div></form>`,
  // rincian satu akun, tiap aturannya dalam dolar dan persen
  lihatProp(k, id) {
    const p = k.data.prop_firm.find(y => y.id === id), r = rinciProp(p), {payout, usdPayout} = trading(catatanFirma(k.data.transaksi, p.nama));
    const aturan = (nama, n, dolarnya, dari) => `<dt>${nama}<small>${dari}</small></dt><dd>${n ? `${dolarnya ? usd(k, dolarnya) : ''} <span class="persen">${persen(n)}</span>` : '–'}</dd>`;
    return `${kepala(esc(p.nama), '', `<button class="pil-hijau" data-aksi="prop" data-id="${id}">Ubah</button>`)}<div class="badan"><div class="tumpuk"><div class="uang trading">${hias('trading')}<span class="uang-atas"><b>Saldo</b> <span>modal awal ${usd(k, r.modal)}</span></span> <span class="besar">${usd(k, p.saldo)}</span>${r.untung ? ` <span>Profit ${profit(k, r)}</span>` : ''}</div>${SAKU}</div>
      ${r.target ? `<section class="kartu target"><h2>Target profit</h2> <span class="persen">${persen(p.target)}</span> <span class="besar">${usd(k, r.target)}</span>${batang(r.maju)}
        <span>${r.untung ? `${r.untung > 0 ? 'Udah' : 'Lagi rugi'} ${usd(k, Math.abs(r.untung))}` : 'Belum ada profit'}</span> <span${r.kurang ? `>kurang ${usd(k, r.kurang)} lagi` : ' class="plus">tercapai'}</span></section>` : ''}
      <dl class="kartu rincian batas">${r.target ? '' : aturan('Target profit', null, null, 'isi lewat Ubah kalau ada')}${aturan('Risiko per trade', p.risiko, r.risiko, 'dari saldo sekarang')}${aturan('Max DD harian', p.dd_harian, r.dd_harian, 'dari modal awal')}${aturan('Max DD total', p.dd_total, r.dd_total, 'dari modal awal')}
        ${aturan('Konsistensi profit', p.konsistensi, r.konsistensi, `per hari, dari ${r.target ? 'target' : 'total untung'}`)}
        <dt>Total payout<small>dari catatan Payout</small></dt><dd>${payout ? rp(k, payout) + (usdPayout ? ` <span class="persen">${usd(k, usdPayout)}</span>` : '') : 'Belum ada'}</dd></dl></div>
      ${kaki(`<div class="dua"><button class="bahaya" data-aksi="hasil" data-id="${id}" data-arah="-1">Kena SL</button><button class="utama" data-aksi="hasil" data-id="${id}" data-arah="1">Kena TP</button></div>`)}`;
  },
  // hasil satu trade. arah 1 = untung, -1 = rugi. Jadinya berapa diisi segarkanHasil() di aplikasi.js
  hasil: (k, id, arah) => `<form data-form="hasil" data-id="${id}" data-arah="${arah}" novalidate>${kepala(`${esc(k.data.prop_firm.find(y => y.id === id).nama)} kena ${arah > 0 ? 'TP' : 'SL'}`)}<div class="badan"><section class="kartu isi-transaksi">
      <label class="isian">${arah > 0 ? 'Untung' : 'Rugi'} bersihnya ($)<input name="usd" inputmode="decimal" autocomplete="off" placeholder="50" data-fokus></label><dl class="rincian"></dl></section>
      <p>Isi yang udah dipotong komisi, sama kayak di platform trading-nya. Salah isi? Betulin saldonya lewat Ubah.</p></div>${kaki(`<button class="${arah > 0 ? 'utama' : 'bahaya'}">Simpan ${arah > 0 ? 'untung' : 'rugi'}</button>`)}</form>`,
  // tanpa id = nambah yang baru
  prop(k, id) {
    const ada = k.data.prop_firm.find(y => y.id === id), p = ada ? {...ada, modal: rinciProp(ada).modal} : {nama: '', risiko: 1};
    const isian = (judul, nama, contoh, lain = '') => `<label class="isian">${judul}<input name="${nama}" inputmode="decimal" autocomplete="off" placeholder="${contoh}" value="${p[nama] ? desimal(p[nama], 2) : ''}"${lain}></label>`;
    return `<form data-form="prop"${id ? ` data-id="${id}"` : ''} novalidate>${kepala(id ? `Ubah ${esc(p.nama)}` : 'Tambah prop firm')}<div class="badan"><section class="kartu isi-transaksi">
      <label class="isian">Nama prop firm<input name="nama" maxlength="30" autocomplete="off" value="${esc(p.nama)}"${id ? '' : ' data-fokus'}></label>
      <div class="dua">${isian('Modal awal ($)', 'modal', '50.000')}${isian('Saldo sekarang ($)', 'saldo', '50.000', id ? ' data-fokus' : '')}</div>
      <div class="dua">${isian('Target profit (%)', 'target', '8')}${isian('Risiko per trade (%)', 'risiko', '1')}</div>
      <div class="dua">${isian('Max DD harian (%)', 'dd_harian', '5')}${isian('Max DD total (%)', 'dd_total', '10')}</div>
      ${isian('Konsistensi profit (%)', 'konsistensi', '40')}</section>
      <p>Modal awal itu ukuran akun waktu dibeli. Saldo yang masih sama dan aturan yang gak ada dikosongin aja. Total payout kehitung sendiri dari catatan Payout yang nama prop firm-nya sama.</p></div>
      ${kaki(`<button class="utama">${id ? 'Simpan perubahan' : 'Tambah prop firm'}</button>${id ? `<button type="button" class="polos" data-aksi="hapusProp" data-id="${id}">Hapus prop firm</button>` : ''}`)}</form>`;
  },
  hapusProp: (k, id) => `${kepala(`Hapus ${esc(k.data.prop_firm.find(y => y.id === id).nama)}?`)}<div class="badan"><p>Akunnya hilang dari daftar dan dari kalkulator lot. Catatan deposit dan payout-nya tetap ada.</p></div>
    ${kaki(`<button class="bahaya" data-aksi="hapusPropYa" data-id="${id}">Hapus prop firm</button><button class="kedua" data-aksi="tutup">Batal</button>`)}`,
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
          <label class="isian">Prop firm (opsional)<input name="firma" maxlength="30" autocomplete="off" list="daftar-prop" value="${esc(x.firma)}"><datalist id="daftar-prop">${k.data.prop_firm.map(p => `<option value="${esc(p.nama)}">`).join('')}</datalist></label></div>
        <dl class="rincian"></dl></section>
      <fieldset class="kartu isi-transaksi" data-bagian="kategori" aria-label="Kategori"><div class="ubin-grid kategori" style="margin:0">${KATEGORI.map(n => `<label class="ubin">${seni(n.toLowerCase())}${n}<input type="radio" name="kategori" value="${n}"${n === x.kategori ? ' checked' : ''}></label>`).join('')}</div></fieldset>
      <div class="selip"><label>${ikon('pesan')}<input name="catatan" maxlength="60" autocomplete="off" placeholder="Buat apa? (opsional)" aria-label="Catatan" value="${esc(x.catatan)}"></label>
        <label>${ikon('kalender')}<input type="date" name="tgl" aria-label="Tanggal" max="${k.hariIni}" value="${x.tgl}"></label></div>
    </div>${kaki(`<button class="utama"></button>${lama ? `<button type="button" class="polos" data-aksi="tanyaHapus" data-id="${lama.id}">Hapus transaksi</button>` : ''}`)}</form>`;
  },
  // transaksi yang dompetnya udah dihapus
  lihat(k, id) {
    const x = k.data.transaksi.find(y => y.id === id);
    return `${kepala(namaTransaksi(x))}<div class="badan"><dl class="kartu rincian"><dt>Nominal</dt><dd>${rp(k, x.rp)}</dd><dt>Dompet</dt><dd>${tempat(k, x)}</dd><dt>Tanggal</dt><dd>${tgl(x.tgl)}</dd><dt>Dicatat</dt><dd>${esc(orang(k, x.oleh).nama)}</dd></dl>
      <p>Dompetnya udah dihapus, jadi transaksi ini cuma bisa dilihat.</p></div>`;
  },
  tanyaHapus(k, id) {
    const x = k.data.transaksi.find(y => y.id === id), nanti = k.data.transaksi.filter(y => y !== x);
    return `${kepala(`Hapus ${namaTransaksi(x)}?`)}<div class="badan"><p>Transaksi ${rp(k, x.rp)} tanggal ${tgl(x.tgl)} bakal hilang. ${[x.dari, x.ke].filter(Boolean).map(d => `Saldo ${esc(sebut(k, cari(k, d)))} jadi ${rp(k, saldo(nanti, d))}.`).join(' ')}</p></div>
      ${kaki(`<button class="bahaya" data-aksi="hapusYa" data-id="${id}">Hapus transaksi</button><button class="kedua" data-aksi="tutup">Batal</button>`)}`;
  },
  // buat browser yang gak nawarin sendiri: iPhone, atau tawarannya belum siap
  pasang: iPhone => `${kepala('Download aplikasi')}<div class="badan"><ol class="kartu langkah">${(iPhone ? [
    `Pencet ${ikon('bagikan')} <b>Bagikan</b>. Kalau gak kelihatan, pencet titik tiga di sebelah alamatnya dulu.`,
    'Geser ke bawah, pilih <b>Tambah ke Layar Utama</b> (Add to Home Screen).',
    'Pencet <b>Tambah</b>, buka DompetKita dari ikonnya, terus masuk sekali lagi.'] : [
    `Di Chrome, pencet titik tiga ${ikon('titik3')} di sebelah alamatnya.`,
    'Pilih <b>Instal dan buat pintasan</b> atau <b>Tambahkan ke layar utama</b>.',
    'Pencet <b>Instal</b>, terus buka DompetKita dari ikonnya.']).map(x => `<li>${x}</li>`).join('')}</ol>
    <p>Kalau ikonnya udah ada di layar utama, berarti udah kepasang.</p></div>`,
  tanyaKeluar: () => `${kepala('Keluar dari DompetKita?')}<div class="badan"><p>Catatannya tetap aman. Buat masuk lagi di HP ini perlu email dan password.</p></div>
    ${kaki('<button class="bahaya" data-aksi="keluar">Keluar</button><button class="kedua" data-aksi="tutup">Batal</button>')}`,
};
