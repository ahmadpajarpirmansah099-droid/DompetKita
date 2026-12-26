// Satu-satunya yang ngomong ke Supabase. Semuanya ngelempar Error yang .message-nya siap ditampilin. .status 0 artinya gak nyambung.
import {artiGalat} from './hitung.js';
import {ALAMAT, KUNCI} from './pengaturan.js';

const SESI = 'dompetkita-auth-token', BATAS_PERMINTAAN = 15000, BATAS_SESI = 8000;  // milidetik
// shortcut: 15 detik itu termasuk waktu ngunduhnya, naikin buat muat() kalau datanya udah ribuan catatan
const nanti = (ms, isi) => new Promise(r => setTimeout(r, ms, isi));

async function ambil(alamat, opsi) {
  const kirim = () => fetch(alamat, {...opsi, signal: AbortSignal.timeout(BATAS_PERMINTAAN)});
  // permintaan pertama sesudah HP-nya bangun atau pindah jaringan suka langsung putus. Baca data aman diulang, nyimpan gak
  const jawaban = await kirim().catch(e => { if (e.name !== 'TypeError' || !alamat.endsWith('/rpc/muat')) throw e; return nanti(1500).then(kirim); });
  // 540 = database dijeda. Dianggap gak nyambung, soalnya galat lain bikin pustakanya ngehapus sesi dan orangnya harus masuk ulang
  if (jawaban.status === 540) throw new TypeError('DIJEDA');
  return jawaban;
}
const sb = window.supabase.createClient(ALAMAT, KUNCI, {auth: {storageKey: SESI, detectSessionInUrl: false}, global: {fetch: ambil}});

function salah({code: kode, message: pesan = ''}, status = 0) {
  if (pesan.includes('DIJEDA')) status = 540;
  return Object.assign(new Error(artiGalat({status, kode, pesan})), {status});
}

async function sesi() {
  sb.auth.lastRefreshFailure = null;  // tanpa ini, sekali gagal nyegarin sesi pustakanya nolak nyoba lagi selama semenit walaupun sinyalnya udah balik
  const {data, error} = await Promise.race([sb.auth.getSession(), nanti(BATAS_SESI, {error: {}})]);
  if (error && !(error.status >= 400 && error.status < 500)) throw salah(error, error.status);  // 4xx = sesinya memang udah gak berlaku
  return data?.session;
}

// Sesinya dicek dulu. Kalau gak, waktu nyegarinnya gagal pustakanya diam-diam ngirim permintaan tanpa login, dan pesannya nyasar jadi "sesi habis"
async function minta(permintaan) {
  if (!await sesi()) throw salah({}, 401);
  const {data, error, status} = await permintaan();
  if (error) throw salah(error, status);
  return data;
}

// ---------- akun ----------
export const sudahMasuk = async () => !!await sesi();
let sisaKeluar;  // keluar yang belum beres. Ditunggu sebelum masuk lagi, soalnya ujungnya ngehapus sesi yang ada, termasuk yang baru
export async function masuk(email, password) {
  await sisaKeluar;
  const {error} = await sb.auth.signInWithPassword({email, password});
  if (error) throw salah(error, error.status);
}
export async function keluar() {
  // local: HP lain tetap masuk. Dibatesin waktu, karena tanpa internet pustakanya bisa nyoba ulang dulu sampai setengah menit
  sisaKeluar = sb.auth.signOut({scope: 'local'}).catch(() => {});
  await Promise.race([sisaKeluar, nanti(BATAS_SESI)]);
  localStorage.removeItem(SESI);
}

// ---------- data ----------
export const muat = () => minta(() => sb.rpc('muat'));

// lama = isinya waktu formnya dibuka, kosong buat catatan baru
export async function simpanTransaksi(x, lama) {
  if (!lama) return minta(() => sb.from('transaksi').upsert(x, {onConflict: 'id'}));  // kiriman ulang nimpa, bukan nambah
  // cuma yang diubah yang dikirim, biar perubahan dari HP lain gak ketimpa balik
  const beda = Object.fromEntries(Object.entries(x).filter(([kolom, nilai]) => nilai !== lama[kolom]));
  if (!Object.keys(beda).length) return;
  for (const kolom in beda) delete lama[kolom];  // kalau balasannya putus terus disimpan ulang, kolom ini tetap ikut walaupun dibalikin ke semula
  const kena = await minta(() => sb.from('transaksi').update(beda).eq('id', x.id).select('id'));
  if (!kena.length) throw new Error('Transaksinya udah dihapus dari HP lain.');
}
export const hapusTransaksi = id => minta(() => sb.from('transaksi').delete().eq('id', id));

export const tambahDompet = ({id, pemilik, nama, saldoAwal, tgl}) =>
  minta(() => sb.rpc('tambah_dompet', {id_dompet: id, id_pemilik: pemilik, nama_dompet: nama, saldo_awal: saldoAwal, tanggal: tgl}));
export const koreksiSaldo = (id, saldoBaru, tgl) => minta(() => sb.rpc('koreksi_saldo', {id_dompet: id, saldo_baru: saldoBaru, tanggal: tgl}));
export async function ubahNama(id, nama) {
  const kena = await minta(() => sb.from('dompet').update({nama}).eq('id', id).is('dihapus', null).select('id'));
  if (!kena.length) throw salah({message: 'DOMPET_DIHAPUS'}, 400);
}
export const hapusDompet = id => minta(() => sb.from('dompet').update({dihapus: new Date().toISOString()}).eq('id', id).is('dihapus', null));

// shortcut: semua kolom ditimpa. Kalau dua HP sering ngubah akun yang sama barengan, kirim yang berubah aja kayak simpanTransaksi()
export const simpanProp = x => minta(() => sb.from('prop_firm').upsert(x, {onConflict: 'id'}));
export const hapusProp = id => minta(() => sb.from('prop_firm').delete().eq('id', id));
