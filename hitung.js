// Hitungan, tanggal, angka, cek isian, dan salinan data. Gak nyentuh layar, internet, atau simpanan HP.
//
// Data      = {saya, anggota: [{id, nama, warna: 'biru' | 'emas'}], dompet: [{id, pemilik, nama, dihapus}], transaksi: [Transaksi], prop_firm: [PropFirm]}
// Transaksi = {id, jenis, rp, dari, ke, kategori, tgl: 'YYYY-MM-DD', catatan, usd, firma, oleh, dibuat}
// PropFirm  = {id, nama, modal, saldo (dolar), risiko, dd_harian, dd_total, target, konsistensi (persen)}
// kosong    = null buat dari, ke, kategori, usd, dihapus, aturan prop firm yang gak ada, dan modal yang dicatat sebelum ada isiannya. '' buat catatan dan firma

export const KATEGORI = ['Makan', 'Belanja', 'Tagihan', 'Transport', 'Rumah', 'Kesehatan', 'Hiburan', 'Lainnya'];
export const NAMA_JENIS = {masuk: 'Pemasukan', keluar: 'Pengeluaran', pindah: 'Pindah', koreksi: 'Koreksi', deposit: 'Deposit', payout: 'Payout'};
// tiap bagian form dipakai jenis apa aja
export const BAGIAN = {dari: ['keluar', 'pindah', 'deposit'], ke: ['masuk', 'pindah', 'payout'], kategori: ['keluar'], trading: ['deposit', 'payout']};

const duaAngka = n => String(n).padStart(2, '0');
const jumlah = (transaksi, jenis, kolom = 'rp') => transaksi.reduce((s, x) => s + (x.jenis === jenis ? x[kolom] || 0 : 0), 0);

// ---------- tanggal ----------
export const hariIni = (jam = new Date()) => `${jam.getFullYear()}-${duaAngka(jam.getMonth() + 1)}-${duaAngka(jam.getDate())}`;
export function geserBulan(bulan, n) {
  const [tahun, bln] = bulan.split('-'), total = tahun * 12 + (bln - 1) + n;
  return `${Math.floor(total / 12)}-${duaAngka(total % 12 + 1)}`;
}

// ---------- dompet ----------
export const saldo = (transaksi, idDompet) => transaksi.reduce((s, x) => s + (x.ke === idDompet ? x.rp : 0) - (x.dari === idDompet ? x.rp : 0), 0);
export const dompetAktif = (data, idAnggota = '') => data.dompet.filter(d => !d.dihapus && (!idAnggota || d.pemilik === idAnggota));
export const saldoKartu = (data, idAnggota) => dompetAktif(data, idAnggota).reduce((s, d) => s + saldo(data.transaksi, d.id), 0);
export const namaKembar = (data, idAnggota, nama, kecuali = '') =>
  dompetAktif(data, idAnggota).some(d => d.id !== kecuali && d.nama.toLowerCase() === nama.toLowerCase());
export function dompetAwal(data, terakhir) {
  const aktif = dompetAktif(data);
  return (aktif.find(d => d.id === terakhir) || aktif.find(d => d.pemilik === data.saya) || aktif[0])?.id ?? null;
}

// ---------- transaksi ----------
const banding = (a, b) => a < b ? -1 : a > b ? 1 : 0;
export const urut = transaksi => [...transaksi].sort((a, b) => banding(b.tgl, a.tgl) || banding(b.dibuat, a.dibuat));

export function ringkasan(transaksi, bulan, idDompet = '') {
  const isi = urut(transaksi.filter(x => (x.dari || x.ke) && x.tgl.startsWith(bulan) && (!idDompet || x.dari === idDompet || x.ke === idDompet)));
  const keluar = jumlah(isi, 'keluar');
  const kategori = KATEGORI.map(nama => ({nama, rp: jumlah(isi.filter(x => x.kategori === nama), 'keluar')})).filter(k => k.rp)
    .map(k => ({...k, persen: k.rp / keluar * 100})).sort((a, b) => b.rp - a.rp);
  return {isi, masuk: jumlah(isi, 'masuk'), keluar, kategori};
}

export function trading(transaksi) {
  const isi = urut(transaksi.filter(x => BAGIAN.trading.includes(x.jenis))), deposit = jumlah(isi, 'deposit'), payout = jumlah(isi, 'payout');
  return {isi, deposit, payout, selisih: payout - deposit, usdDeposit: jumlah(isi, 'deposit', 'usd'), usdPayout: jumlah(isi, 'payout', 'usd')};
}

// ---------- angka ----------
export const angka = n => Math.abs(n).toLocaleString('id-ID');
export const rupiah = (n, plus = false) => (n < 0 ? '−' : plus && n > 0 ? '+' : '') + 'Rp' + angka(n);
export const dolar = n => '$' + n.toLocaleString('id-ID');

// Titik selalu dianggap pemisah ribuan, karena isiannya sendiri ditulis pakai titik. Kecuali angkanya jelas gaya Inggris:
// ada komanya (1,650,000.00), atau ada empat angka lebih yang nyambung di depannya (150000.00).
export const bacaRupiah = teks => +teks.replace(/\D+$/, '').replace(/,\d{1,2}$/, '').replace(/^(.*,.*|\D*\d{4,})\.\d{1,2}$/, '$1').replace(/\D/g, '').slice(0, 12);
export function bacaDolar(teks) {
  const [, utuh, sen = 0] = teks.replace(/[^\d.,]/g, '').match(/^(.*?)(?:[.,](\d{1,2}))?$/);
  return +`${utuh.replace(/\D/g, '').slice(0, 10) || 0}.${sen}`;
}

// Buat angka yang gak pernah sampai ribuan (persen, harga pair), jadi titik dan koma sama-sama desimal: 156.250 = 156,25
export const bacaDesimal = teks => +teks.replace(/[^\d.,]/g, '').replace(',', '.') || 0;

// ---------- kalkulator lot ----------
// 1 lot emas = 100 oz, 1 lot forex = 100.000 unit. 1 pip emas = 0,1, walaupun ada broker yang nyebut 0,01 itu 1 pip
// shortcut: pair kayak EURGBP belum ada, soalnya harganya dikali bukan dibagi. Tambahin kalau dipakai
export const PAIR = ['XAUUSD', 'EURUSD', 'GBPUSD', 'AUDUSD', 'NZDUSD', 'USDJPY', 'USDCAD', 'USDCHF', 'EURJPY', 'GBPJPY'];
export const ukuranPip = pair => pair === 'XAUUSD' ? .1 : pair.endsWith('JPY') ? .01 : .0001;
// ruginya keluar dalam mata uang di ujung nama pair-nya. Kalau bukan USD, butuh harga ini buat jadi dolar
export const pairKurs = pair => pair.endsWith('USD') ? '' : 'USD' + pair.slice(3);
const KURS = {USDJPY: [50, 500, '156,25'], USDCAD: [.5, 3, '1,37'], USDCHF: [.3, 3, '0,81']};  // batas wajar buat nangkep koma yang kelewat

// null kalau udah bisa dihitung
export function cekLot({pair, sl, kurs}) {
  if (!sl) return 'Isi stop loss-nya, lotnya langsung keluar.';
  const [min, maks, contoh] = KURS[pairKurs(pair)] ?? [];
  return kurs < min || kurs > maks ? `Isi harga ${pairKurs(pair)} sekarang, misalnya ${contoh}.` : null;
}
// perLot = rugi 1 lot kalau kena stop loss, dalam dolar. Lotnya dibuletin ke bawah, biar ruginya gak lewat batas
export function hitungLot({pair, akun, risiko, sl, kurs}) {
  const perLot = sl * ukuranPip(pair) * (pair === 'XAUUSD' ? 100 : 100000) / (pairKurs(pair) ? kurs : 1);
  const lot = Math.floor(akun * risiko / 100 / perLot * 100 + 1e-6) / 100;  // 1e-6: tanpa ini 0,29 bisa kebaca 0,28999
  return {lot, rugi: lot * perLot, perLot};
}

// ---------- prop firm ----------
export const PERSEN = ['risiko', 'dd_harian', 'dd_total', 'target', 'konsistensi'];
const samaNama = (a, b) => a.toLowerCase() === b.toLowerCase();
// deposit dan payout punya satu prop firm. Dicocokin lewat nama, soalnya cuma itu yang ditulis di catatannya
export const catatanFirma = (transaksi, nama) => transaksi.filter(x => samaNama(x.firma, nama));

// Aturan satu akun dalam dolar. Prop firm ngitung batas dan target dari modal awal, bukan dari saldo sekarang. Cuma risiko yang ikut saldo, sama kayak lotnya
const sen = n => Math.round(n * 100) / 100;
export function rinciProp(p) {
  const modal = p.modal ?? p.saldo, bagian = (n, dari) => n && dari ? sen(n * dari / 100) : null;
  const untung = sen(p.saldo - modal), target = bagian(p.target, modal);
  return {modal, untung, risiko: bagian(p.risiko, p.saldo), dd_harian: bagian(p.dd_harian, modal), dd_total: bagian(p.dd_total, modal), target,
    konsistensi: bagian(p.konsistensi, target),  // untung sehari paling besar waktu targetnya pas kena
    kurang: target && Math.max(0, sen(target - untung)), maju: target && Math.min(100, Math.max(0, untung / target * 100))};
}
// Hasil satu trade dalam dolar, minus kalau rugi. Modal yang belum diisi dikunci ke saldo sebelum tradenya, kalau gak profitnya jadi 0 terus
export const kenaHasil = (p, n) => ({...p, modal: p.modal ?? p.saldo, saldo: sen(p.saldo + n)});

// null kalau udah lengkap. isian = nama kolom yang perlu difokusin
export function cekProp(x, data) {
  const lama = data.prop_firm.find(p => p.id === x.id), dipakai = lama && !samaNama(lama.nama, x.nama) ? catatanFirma(data.transaksi, lama.nama).length : 0;
  if (!x.nama) return {teks: 'Isi nama prop firm-nya dulu.', isian: 'nama'};
  if (data.prop_firm.some(p => p !== lama && samaNama(p.nama, x.nama))) return {teks: `${x.nama} udah ada di daftar. Pakai nama lain.`, isian: 'nama'};
  if (dipakai) return {teks: `Nama ${lama.nama} dipakai di ${dipakai} catatan deposit dan payout. Ganti di catatannya dulu.`, isian: 'nama'};
  if (!x.modal) return {teks: 'Isi modal awal akunnya dulu.', isian: 'modal'};
  if (!x.saldo) return {teks: 'Isi saldo akunnya dulu.', isian: 'saldo'};
  if (!x.risiko) return {teks: 'Isi risiko per trade-nya dulu, misalnya 1.', isian: 'risiko'};
  const lewat = PERSEN.find(n => x[n] > 100);
  return lewat ? {teks: 'Persennya paling besar 100.', isian: lewat} : null;
}

// ---------- pesan ----------
// null kalau udah lengkap. isian = nama kolom yang perlu difokusin
export function cekIsian(x, hariIni) {
  const butuhDompet = ['masuk', 'keluar', 'pindah'].includes(x.jenis) ? ['dari', 'ke'].filter(n => BAGIAN[n].includes(x.jenis)) : [];
  if (!x.rp) return {teks: 'Isi nominalnya dulu.', isian: 'rp'};
  if (butuhDompet.some(n => !x[n])) return {teks: x.jenis === 'pindah' ? 'Butuh dua dompet buat pindah saldo.' : 'Pilih dompetnya dulu.'};
  if (x.jenis === 'keluar' && !x.kategori) return {teks: 'Pilih kategorinya dulu.', isian: 'kategori'};
  if (!x.tgl || x.tgl > hariIni) return {teks: 'Tanggalnya paling lambat hari ini.', isian: 'tgl'};
  return null;
}

export function artiGalat({status, kode, pesan}) {
  if (status === 0) return 'Gak nyambung ke server. Cek internetnya, terus coba lagi.';
  if (status === 540) return 'Database-nya lagi dijeda karena lama gak dipakai. Nyalain lagi lewat dashboard Supabase.';
  if (status === 429) return 'Kebanyakan nyoba. Tunggu sebentar, terus coba lagi.';
  if (status === 401) return 'Sesinya udah habis. Keluar lewat Profil, terus masuk lagi.';
  if (kode === 'invalid_credentials') return 'Email atau password salah.';
  if (kode === '23505') return 'Nama itu udah ada. Pakai nama lain.';
  if (/DOMPET_DIHAPUS/.test(pesan)) return 'Dompetnya udah dihapus dari HP lain.';
  if (/SALDO_BELUM_NOL/.test(pesan)) return 'Dompet itu masih ada saldonya, jadi belum bisa dihapus.';
  return `Gagal, kode ${kode || status}. Coba lagi sebentar lagi.`;
}

// ---------- salinan data ----------
export function csv(data) {
  const orang = id => data.anggota.find(a => a.id === id)?.nama ?? '';
  const dompet = id => { const d = data.dompet.find(y => y.id === id); return d ? `${d.nama} (${orang(d.pemilik)}${d.dihapus ? ', dihapus' : ''})` : ''; };
  const sel = v => {
    const teks = String(v ?? '').replace(/^[=+\-@]/, "'$&");  // tanpa ini Google Sheets nganggap catatannya rumus
    return /[",\r\n]/.test(teks) ? `"${teks.replaceAll('"', '""')}"` : teks;
  };
  const baris = urut(data.transaksi).map(x => [x.tgl, NAMA_JENIS[x.jenis], x.rp, dompet(x.dari), dompet(x.ke), x.kategori, x.catatan, x.usd, x.firma, orang(x.oleh), x.dibuat]);
  return '\uFEFF' + [['Tanggal', 'Jenis', 'Nominal', 'Dari dompet', 'Ke dompet', 'Kategori', 'Catatan', 'Dolar', 'Prop firm', 'Dicatat oleh', 'Dicatat pada'], ...baris]
    .map(b => b.map(sel).join(',')).join('\r\n');
}
