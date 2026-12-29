// Data contoh, angkanya sama dengan contoh hitungan di PRD. Namanya sengaja bukan nama asli.
const DOMPET = [['bca', 'a1', 'BCA'], ['tunai', 'a1', 'Tunai'], ['ocbc', 'a2', 'OCBC']];
const TRANSAKSI = [
  // tgl, jenis, rp, dari, ke, oleh, lainnya
  ['2026-11-30', 'koreksi', 5000000, null, 'bca', 'a1', {catatan: 'Saldo awal'}],
  ['2026-11-30', 'koreksi', 500000, null, 'tunai', 'a1', {catatan: 'Saldo awal'}],
  ['2026-11-30', 'koreksi', 3000000, null, 'ocbc', 'a2', {catatan: 'Saldo awal'}],
  ['2026-12-01', 'keluar', 150000, 'bca', null, 'a1', {kategori: 'Makan'}],
  ['2026-12-01', 'keluar', 50000, 'tunai', null, 'a2', {kategori: 'Transport'}],
  ['2026-12-02', 'masuk', 1000000, null, 'ocbc', 'a2'],
  ['2026-12-02', 'pindah', 500000, 'bca', 'ocbc', 'a1'],
  ['2026-12-02', 'deposit', 1700000, 'bca', null, 'a1', {usd: 100, firma: 'Prop A'}],
  ['2026-12-20', 'payout', 5070000, null, 'ocbc', 'a1', {usd: 300, firma: 'Prop A'}],
];
const PROP = [
  {id: 'p1', nama: 'Prop A', saldo: 50000, modal: 50000, risiko: 1, dd_harian: 5, dd_total: 10, target: 8, konsistensi: 40},
  {id: 'p2', nama: 'Prop B', saldo: 5000, modal: null, risiko: 1, dd_harian: null, dd_total: 8, target: null, konsistensi: 20},  // dicatat sebelum ada isian modal
];

const sampai = jumlah => ({
  saya: 'a1',
  anggota: [{id: 'a1', nama: 'Satu', warna: 'biru'}, {id: 'a2', nama: 'Dua', warna: 'emas'}],
  dompet: DOMPET.map(([id, pemilik, nama]) => ({id, pemilik, nama, dihapus: null})),
  transaksi: TRANSAKSI.slice(0, jumlah).map(([tgl, jenis, rp, dari, ke, oleh, lainnya], i) =>
    ({id: 't' + i, tgl, jenis, rp, dari, ke, oleh, kategori: null, catatan: '', usd: null, firma: '', dibuat: `${tgl}T03:0${i}:00Z`, ...lainnya})),
  prop_firm: PROP.map(p => ({...p})),
});

export const contoh = () => sampai(9);
export const awal = () => sampai(3);            // baru tiga saldo awal
export const sebelumTrading = () => sampai(7);  // tanpa deposit dan payout

// Akun server contoh: satu@contoh.test, dua@contoh.test, dan asing@contoh.test yang bukan anggota
export const PASSWORD = 'contoh-aja';

// Khusus browser: sesi masuknya langsung ditaruh di simpanan HP, biar gak usah ngetik
export async function masukSebagai(akun, jam = Date.now()) {
  const sesi = await (await fetch('/auth/v1/token?grant_type=password', {method: 'POST', body: JSON.stringify({email: akun + '@contoh.test', password: PASSWORD})})).json();
  localStorage.setItem('dompetkita-auth-token', JSON.stringify({...sesi, expires_at: Math.floor(jam / 1000) + sesi.expires_in}));
}
