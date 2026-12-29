process.env.TZ = 'Asia/Jakarta';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as h from '../hitung.js';
import {contoh} from './contoh.js';
const sama = assert.deepEqual;

test('angka PRD bagian 5', () => {
  const d = contoh(), t = d.transaksi, r = h.ringkasan(t, '2026-12'), {isi, ...total} = h.trading(t);
  sama(['bca', 'tunai', 'ocbc'].map(i => h.saldo(t, i)), [2650000, 450000, 9570000]);
  sama(['a1', 'a2'].map(i => h.saldoKartu(d, i)), [3100000, 9570000]);
  sama([r.masuk, r.keluar], [1000000, 200000]);
  sama(r.kategori, [{nama: 'Makan', rp: 150000, persen: 75}, {nama: 'Transport', rp: 50000, persen: 25}]);
  sama(total, {deposit: 1700000, payout: 5070000, selisih: 3370000, usdDeposit: 100, usdPayout: 300});
});
test('kategori terbesar di atas', () => {
  const t = [...contoh().transaksi, {...contoh().transaksi[4], id: 'x', kategori: 'Hiburan', rp: 900000}];
  sama(h.ringkasan(t, '2026-12').kategori.map(k => k.nama), ['Hiburan', 'Makan', 'Transport']);
});
test('saringan dompet', () => {
  const r = h.ringkasan(contoh().transaksi, '2026-12', 'tunai');
  sama([r.isi.length, r.masuk, r.keluar, r.kategori.map(k => k.nama)], [1, 0, 50000, ['Transport']]);
});
test('"Jangan ubah saldo" cuma masuk total trading', () => {
  const t = [...contoh().transaksi, {...contoh().transaksi[8], id: 'x', ke: null, rp: 500000}];
  sama([h.trading(t).payout, h.saldo(t, 'ocbc'), h.ringkasan(t, '2026-12').isi.length], [5570000, 9570000, 6]);
});
test('terbaru di atas', () => {
  sama(h.urut(contoh().transaksi).slice(0, 3).map(x => x.jenis), ['payout', 'deposit', 'pindah']);
  // Postgres ngebuang nol di belakang detik, jadi panjang jamnya beda-beda
  const jam = ['00+00:00', '00.5+00:00', '00.51+00:00'].map(d => ({tgl: '2026-12-23', dibuat: '2026-12-23T03:00:' + d}));
  sama(h.urut(jam), jam.toReversed());
});
test('tanggal', () => {
  sama(h.hariIni(new Date(2026, 11, 23, 0, 30)), '2026-12-23');
  sama([h.geserBulan('2026-12', 1), h.geserBulan('2027-01', -1)], ['2027-01', '2026-12']);
});
test('nominal ketikan dan tempelan', () => {
  for (const [teks, n] of [['25000', 25000], ['1.65', 165], ['1.650.000,00', 1650000], ['Rp 1,650,000.00', 1650000], ['IDR 150000.00', 150000],
    ['1,650,000', 1650000], ['1.650.000,00 ', 1650000], ['Rp1.650.000,-', 1650000], ['', 0], ['1234567890123', 123456789012]]) sama(h.bacaRupiah(teks), n, teks);
  for (const [teks, n] of [['100', 100], ['100,5', 100.5], ['1.250,75', 1250.75], ['1,250.75', 1250.75], ['1,099', 1099], ['54.9', 54.9], ['', 0], ['abc', 0]])
    sama(h.bacaDolar(teks), n, teks);
});
test('kalkulator lot', () => {
  const lot = (pair, akun, risiko, sl, kurs) => { const {lot, rugi} = h.hitungLot({pair, akun, risiko, sl, kurs}); return [lot, +rugi.toFixed(2)]; };
  sama(lot('XAUUSD', 50000, 1, 50), [1, 500]);              // 50 pip = $5 x 100 oz
  sama(lot('EURUSD', 10000, .5, 20), [.25, 50]);            // $10 per pip per lot
  sama(lot('USDJPY', 100000, 1, 25, 156.25), [6.25, 1000]); // 1.000 yen per pip per lot, dibagi harga USDJPY
  sama(lot('GBPJPY', 100000, 1, 25, 156.25), [6.25, 1000]);
  sama(lot('USDCAD', 10000, 1, 40, 1.25), [.31, 99.2]);
  sama(lot('EURUSD', 10000, 1, 30), [.33, 99]);             // dibuletin ke bawah, biar ruginya gak pernah lewat batas
  sama(lot('EURUSD', 2900, 1, 10), [.29, 29]);              // 0,29 gak boleh jadi 0,28 gara-gara hitungan desimal
  sama(lot('EURUSD', 100, 1, 50), [0, 0]);
});
test('isian kalkulator lot', () => {
  const x = {pair: 'GBPJPY', sl: 50, kurs: 156.25}, harga = 'Isi harga USDJPY sekarang, misalnya 156,25.';
  sama([{}, {sl: 0}, {kurs: 0}, {kurs: 1.56}, {kurs: 156250}, {pair: 'XAUUSD', kurs: 0}].map(ubah => h.cekLot({...x, ...ubah})), [null, 'Isi stop loss-nya, lotnya langsung keluar.', harga, harga, harga, null]);
  for (const [teks, n] of [['156.250', 156.25], ['156,25', 156.25], ['0.5', .5], ['1,37250', 1.3725], ['', 0], ['1,2,3', 0]]) sama(h.bacaDesimal(teks), n, teks);
});
test('prop firm', () => {
  const d = contoh(), teks = ubah => h.cekProp({...d.prop_firm[0], ...ubah}, d)?.teks ?? null;
  sama([{}, {dd_harian: null, dd_total: null, target: null, konsistensi: null}, {nama: ''}, {nama: 'prop b'}, {modal: 0}, {saldo: 0}, {risiko: null}, {risiko: 101}, {target: 101}].map(teks),
    [null, null, 'Isi nama prop firm-nya dulu.', 'prop b udah ada di daftar. Pakai nama lain.', 'Isi modal awal akunnya dulu.', 'Isi saldo akunnya dulu.', 'Isi risiko per trade-nya dulu, misalnya 1.', 'Persennya paling besar 100.', 'Persennya paling besar 100.']);
  // payout-nya dicocokin lewat nama, jadi nama yang udah kepakai gak boleh lepas dari catatannya
  sama([{nama: 'PROP A'}, {nama: 'Prop Z'}, {id: 'baru', nama: 'Prop Z'}, {...d.prop_firm[1], modal: 5000, nama: 'Prop Z'}].map(teks), [null, 'Nama Prop A dipakai di 2 catatan deposit dan payout. Ganti di catatannya dulu.', null, null]);
  const {deposit, payout, usdPayout} = h.trading(h.catatanFirma(d.transaksi, 'prop a'));
  sama([deposit, payout, usdPayout, h.catatanFirma(d.transaksi, 'Prop B').length], [1700000, 5070000, 300, 0]);
});
test('aturan prop firm dalam dolar', () => {
  const rinci = ubah => h.rinciProp({...contoh().prop_firm[0], ...ubah});
  // batas dan target dari modal awal, jadi angkanya diam walaupun saldonya udah naik. Cuma risiko yang ikut saldo, sama kayak lotnya
  sama(rinci({saldo: 51250}), {modal: 50000, untung: 1250, risiko: 512.5, dd_harian: 2500, dd_total: 5000, target: 4000, konsistensi: 1600, kurang: 2750, maju: 31.25});
  const {untung, risiko, dd_total, kurang, maju} = rinci({saldo: 49000}); sama([untung, risiko, dd_total, kurang, maju], [-1000, 490, 5000, 5000, 0]);
  sama(['kurang', 'maju'].map(n => rinci({saldo: 54000.5})[n]), [0, 100]);
  sama(['untung', 'dd_total'].map(n => rinci({modal: 10000, saldo: 10250.3, dd_total: 6.5})[n]), [250.3, 650]);  // sennya gak boleh jadi 250,29999
  // dicatat sebelum ada isian modal: dianggap belum naik atau turun. Aturan yang gak ada tetap kosong
  sama(h.rinciProp(contoh().prop_firm[1]), {modal: 5000, untung: 0, risiko: 50, dd_harian: null, dd_total: 400, target: null, konsistensi: null, kurang: null, maju: null});
});
test('hasil trade', () => {
  const [a, b] = contoh().prop_firm, kena = (p, n) => { const {saldo, modal} = h.kenaHasil(p, n); return [saldo, modal]; };
  // modal yang belum diisi dikunci ke saldo sebelum tradenya. Kalau gak, saldo barunya kebaca sebagai modal dan profitnya jadi 0 terus
  sama([kena(a, 75.1), kena({...a, saldo: 50075.1}, -50.2), kena(b, -100)], [[50075.1, 50000], [50024.9, 50000], [4900, 5000]]);
});
test('tulisan uang', () => sama([h.rupiah(25000), h.rupiah(-50000), h.rupiah(5070000, true), h.rupiah(0, true), h.dolar(100.5)],
  ['Rp25.000', '−Rp50.000', '+Rp5.070.000', 'Rp0', '$100,5']));
test('dompet', () => {
  const d = contoh();
  sama([h.namaKembar(d, 'a2', 'ocbc'), h.namaKembar(d, 'a2', 'OCBC'), h.namaKembar(d, 'a1', 'ocbc'), h.namaKembar(d, 'a2', 'OCBC', 'ocbc')], [true, true, false, false]);
  sama([h.dompetAwal(d, 'ocbc'), h.dompetAwal(d, 'udah-hilang'), h.dompetAwal({...d, saya: 'a2'}, ''), h.dompetAwal({...d, dompet: []}, 'bca')], ['ocbc', 'bca', 'ocbc', null]);
});
test('cek isian', () => {
  const x = {jenis: 'keluar', rp: 25000, dari: 'bca', ke: null, kategori: 'Makan', tgl: '2026-12-23'};
  const teks = ubah => h.cekIsian({...x, ...ubah}, '2026-12-23')?.teks ?? null;
  sama([{}, {rp: 0}, {dari: null}, {kategori: null}, {tgl: '2026-12-24'}, {tgl: ''}, {jenis: 'pindah', kategori: null}, {jenis: 'deposit', dari: null, kategori: null}, {jenis: 'masuk', dari: null, kategori: null}].map(teks),
    [null, 'Isi nominalnya dulu.', 'Pilih dompetnya dulu.', 'Pilih kategorinya dulu.', 'Tanggalnya paling lambat hari ini.', 'Tanggalnya paling lambat hari ini.',
      'Butuh dua dompet buat pindah saldo.', null, 'Pilih dompetnya dulu.']);
});
test('arti galat', () => {
  for (const [status, kode, pesan, teks] of [
    [0, '', 'TypeError: Failed to fetch', 'Gak nyambung ke server. Cek internetnya, terus coba lagi.'],
    [540, '', '', 'Database-nya lagi dijeda karena lama gak dipakai. Nyalain lagi lewat dashboard Supabase.'],
    [400, 'invalid_credentials', '', 'Email atau password salah.'],
    [429, '', '', 'Kebanyakan nyoba. Tunggu sebentar, terus coba lagi.'],
    [401, 'PGRST303', '', 'Sesinya udah habis. Keluar lewat Profil, terus masuk lagi.'],
    [409, '23505', '"dompet_nama_aktif"', 'Nama itu udah ada. Pakai nama lain.'],
    [400, 'P0001', 'DOMPET_DIHAPUS', 'Dompetnya udah dihapus dari HP lain.'],
    [400, 'P0001', 'SALDO_BELUM_NOL', 'Dompet itu masih ada saldonya, jadi belum bisa dihapus.'],
    [500, 'XX000', '', 'Gagal, kode XX000. Coba lagi sebentar lagi.'],
  ]) sama(h.artiGalat({status, kode, pesan}), teks);
});
test('salinan data', () => {
  const d = contoh(); d.transaksi[3].catatan = '=1+1, "promo"'; d.dompet[1].dihapus = '2026-12-23T03:00:00Z';
  const baris = h.csv(d).split('\r\n');
  sama(baris.length, 10);
  sama(baris[0], '\uFEFFTanggal,Jenis,Nominal,Dari dompet,Ke dompet,Kategori,Catatan,Dolar,Prop firm,Dicatat oleh,Dicatat pada');
  assert.ok(baris.includes(`2026-12-01,Pengeluaran,150000,BCA (Satu),,Makan,"'=1+1, ""promo""",,,Satu,2026-12-01T03:03:00Z`));
  assert.ok(baris.includes('2026-12-01,Pengeluaran,50000,"Tunai (Satu, dihapus)",,Transport,,,,Dua,2026-12-01T03:04:00Z'));
});
