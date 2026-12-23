// Keadaan aplikasi, sentuhan, dan urutan kerjanya
import * as db from './data.js';
import {hariIni} from './hitung.js';
import {GAMBAR} from './ikon.js';
import {halaman, isiAwas, layarGagal, layarMasuk, layarMemuat, menu} from './tampilan.js';

const $ = sel => document.querySelector(sel);
const k = {layar: 'beranda', bulan: '', saring: '', tutupMata: false, terakhir: '', hariIni: '', data: null};

function gambar() {
  k.hariIni = hariIni();
  $('#isi').innerHTML = halaman[k.layar](k);
  $('#menu').innerHTML = menu(k); $('#menu').hidden = false;
}
// halaman tanpa menu: memuat, masuk, gagal
function gambarSampul(html) { $('#menu').hidden = true; $('#isi').innerHTML = html; }

let jamPesan;
function pesan(teks) {
  $('#pesan').textContent = teks; $('#pesan').classList.add('muncul');
  clearTimeout(jamPesan); jamPesan = setTimeout(() => $('#pesan').classList.remove('muncul'), 2600);
}

// ---------- buka aplikasi ----------
async function bukaData() {
  const data = await db.muat();
  if (!data.saya) throw Object.assign(new Error('Akun ini gak punya akses ke DompetKita.'), {status: 403});
  k.data = data; gambar();
}
async function mulai() {
  gambarSampul(layarMemuat());
  try {
    if (await db.sudahMasuk()) await bukaData(); else gambarSampul(layarMasuk());
  } catch (e) {
    if (e.status === 401 || e.status === 403) {
      await db.keluar();
      return gambarSampul(layarMasuk(e.status === 401 ? 'Sesinya udah habis. Masuk lagi.' : e.message));
    }
    gambarSampul(layarGagal(e.message + (e.status === 0 ? ' Kalau internetnya jalan, mungkin database-nya lagi dijeda. Nyalain lewat dashboard Supabase.' : '')));
  }
}

// ---------- form ----------
function awas(f, teks, isian) {
  const p = f.querySelector('.awas');
  p.hidden = !teks; p.innerHTML = isiAwas(teks);
  if (isian) f.querySelector(`[name=${isian}]`)?.focus();
}
// tombolnya mati selama nunggu server, dan hidup lagi kalau gagal
async function tunggui(f, tulisan, kerja) {
  const tombol = f.querySelector('.utama, .bahaya'), asli = tombol.textContent;
  awas(f, ''); tombol.disabled = true; tombol.textContent = tulisan;
  try { await kerja(); return true; } catch (e) {
    tombol.disabled = false; tombol.textContent = asli; awas(f, e.message); return false;
  }
}

const kirim = {
  masuk(f) {
    const email = f.email.value.trim(), password = f.password.value;
    if (!email || !password) return awas(f, 'Isi email dan password-nya dulu.', email ? 'password' : 'email');
    return tunggui(f, 'Sebentar…', async () => {
      await db.masuk(email, password);
      try { await bukaData(); } catch (e) { if (e.status === 403) await db.keluar(); throw e; }
    });
  },
};

const aksi = {
  // sambungannya dites dulu. Kalau langsung muat ulang waktu masih putus, yang muncul halaman galat browser
  async cobaLagi(_, tombol) {
    tombol.disabled = true;
    try { await fetch('.', {method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(8000)}); location.reload(); }
    catch { tombol.disabled = false; pesan('Masih gak nyambung'); }
  },
};

// ---------- sentuhan ----------
$('#hp').addEventListener('click', e => { const el = e.target.closest('[data-aksi]'); if (el) aksi[el.dataset.aksi]?.(el.dataset, el); });
$('#hp').addEventListener('submit', e => { e.preventDefault(); kirim[e.target.dataset.form](e.target); });

$('#gambar').innerHTML = GAMBAR;
mulai();
