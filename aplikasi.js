// Keadaan aplikasi, sentuhan, dan urutan kerjanya
import * as db from './data.js';
import {BAGIAN, NAMA_JENIS, PERSEN, angka, bacaDesimal, bacaDolar, bacaRupiah, cekIsian, cekProp, csv, dompetAktif, geserBulan, hariIni, kenaHasil, namaKembar, pairKurs, saldo, ukuranPip} from './hitung.js';
import {GAMBAR} from './ikon.js';
import {barisDompet, bentuk, halaman, hasilLot, isiAwas, layarGagal, layarMasuk, layarMemuat, lebarAngka, lembar, menu, rincian, rincianHasil, sebut} from './tampilan.js';

const $ = sel => document.querySelector(sel);
const k = {layar: 'beranda', bulan: '', saring: '', tutupMata: localStorage.getItem('dompetkita-mata') === '1', terakhir: localStorage.getItem('dompetkita-terakhir'), get hariIni() { return hariIni(); }, get kepasang() { return matchMedia('(display-mode:standalone)').matches; }, data: null};
const dompet = id => k.data.dompet.find(d => d.id === id), transaksi = id => k.data.transaksi.find(x => x.id === id), prop = id => k.data.prop_firm.find(p => p.id === id);

// ---------- halaman ----------
// isinya cuma diganti kalau beda, biar geseran dan fokusnya gak ilang tiap data disegarin
const tulis = (el, html) => { if (el.isiTerakhir !== html) el.innerHTML = el.isiTerakhir = html; };
const angkaLama = {};
function gambar() {
  const geser = $('.saring')?.scrollLeft;
  tulis($('#isi'), halaman[k.layar](k));
  if (geser && $('.saring')) $('.saring').scrollLeft = geser;
  tulis($('#menu'), menu(k)); $('#menu').hidden = false; luarHalaman();
  // saldo yang berubah jalan dari angka lama ke angka baru
  document.querySelectorAll('[data-hitung]').forEach(el => {
    const kunci = el.dataset.hitung, ke = +el.dataset.nilai, dari = angkaLama[kunci] ?? ke, mulai = performance.now() + 160;
    angkaLama[kunci] = ke;
    if (dari === ke || k.tutupMata || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    requestAnimationFrame(function jalan(t) {
      const p = Math.min(1, Math.max(0, (t - mulai) / 600));
      el.innerHTML = bentuk(Math.round(dari + (ke - dari) * (1 - (1 - p) ** 3)), el.dataset);
      if (p < 1) requestAnimationFrame(jalan);
    });
  });
}
// halaman tanpa menu: memuat, masuk, gagal
function gambarSampul(html) { $('#menu').hidden = true; tulis($('#isi'), html); luarHalaman(); }
function luarHalaman() { $('meta[name=theme-color]').content = k.layar === 'beranda' ? '#0B5987' : '#EEEFF3'; jagaKembali(); }

// Tombol kembali HP: halaman selain Beranda nambah satu langkah riwayat, lembar yang kebuka nambah satu lagi. Nomor langkahnya
// disimpan di riwayatnya, jadi tetap cocok sesudah dimuat ulang. Yang ditutup lewat layar langkahnya dibuang pakai history.go().
let langkah = history.state ?? 0, dibuang = false;
const perlu = () => (k.layar !== 'beranda') + naik();
function jagaKembali() {
  if (dibuang) return;  // masih nunggu history.go(), nanti dicek lagi di popstate
  while (langkah < perlu()) history.pushState(++langkah, '');
  if (langkah > perlu()) { dibuang = true; history.go(perlu() - langkah); }
}
window.addEventListener('popstate', e => {
  langkah = e.state ?? 0;
  if (dibuang) dibuang = false;
  else if (langkah < perlu()) { if (naik()) tutupLembar(); else aksi.ke({layar: 'beranda'}); }
  jagaKembali();
});

let jamPesan;
function pesan(teks) {
  $('#pesan').textContent = teks; $('#pesan').classList.add('muncul');
  clearTimeout(jamPesan); jamPesan = setTimeout(() => $('#pesan').classList.remove('muncul'), Math.max(2600, teks.length * 55));  // yang panjang butuh waktu baca lebih
}

// ---------- lembar ----------
let kartu = null;       // popup kartu yang lagi kebuka: {pemilik, atur}
let basi = false;       // data di layar mungkin ketinggalan, disegarin lagi begitu ada kesempatan
let belumPasti = null;  // nomor catatan baru yang gagal disimpan, padahal bisa aja sebenarnya udah sampai ke server
const naik = () => $('#hp').classList.contains('naik');
const kebuka = el => el.isConnected && (naik() || !el.closest('#lembar'));

function bukaLembar(html) {
  kartu = null; $('#lembar').innerHTML = html;
  // nomor uniknya dibikin waktu form dibuka, jadi Simpan yang diulang nimpa catatan yang sama, bukan nambah
  const f = $('#lembar form');
  if (f && !f.dataset.id) Object.assign(f.dataset, {id: crypto.randomUUID(), baru: 1});
  naikinLembar(); cekUlang();
}
function naikinLembar() {
  const l = $('#lembar');
  l.inert = false; $('#isi').inert = $('#menu').inert = true; $('#hp').classList.add('naik');
  (l.querySelector('[data-fokus]') || l).focus({preventScroll: true}); jagaKembali();
}
function tutupLembar() {
  $('#hp').classList.remove('naik'); $('#lembar').inert = true; jagaKembali();
  // ditahan sebentar biar ketukan kedua di Simpan gak nyasar ke tombol Catat di bawahnya
  setTimeout(() => {
    if (naik()) return;
    $('#isi').inert = $('#menu').inert = false; $('#isi').focus({preventScroll: true});
  }, 300);
  cekUlang();
}
function cekUlang() { if (k.data && (basi || belumPasti)) ambilData().catch(() => {}); }  // belum nyambung juga: dicoba lagi nanti
// digeser di dalam kotaknya aja. scrollIntoView ikut ngegeser yang di luarnya, soalnya lembarnya masih jalan naik
function geserKe(el) {
  const kotak = el?.closest('.badan, #isi');
  if (!kotak) return;
  const a = kotak.getBoundingClientRect(), b = el.getBoundingClientRect();
  kotak.scrollTop += Math.min(0, b.top - a.top) || Math.max(0, b.bottom - a.bottom);
}
function bukaKartu(pemilik, atur = '') {
  const geser = naik() && kartu?.pemilik === pemilik ? $('#lembar .badan').scrollTop : 0;
  bukaLembar(lembar.kartu(k, pemilik, atur)); kartu = {pemilik, atur};
  $('#lembar .badan').scrollTop = geser; geserKe($('#lembar .atur'));
}

// ---------- data ----------
let diminta = 0, terpasang = 0;
async function ambilData() {
  const ini = ++diminta, tadi = belumPasti, data = await db.muat();
  if (!data.saya) throw Object.assign(new Error('Akun ini gak punya akses ke DompetKita.'), {status: 403});
  if (ini < terpasang) return;  // balasan yang telat gak boleh nimpa yang lebih baru
  const beda = JSON.stringify(data) !== JSON.stringify(k.data);
  terpasang = ini; k.data = data; basi = false; gambar();
  if (tadi && tadi === belumPasti) { belumPasti = null; if (transaksi(tadi)) pesan('Catatan yang tadi ternyata udah kesimpan.'); }
  if (beda && kartu && naik()) bukaKartu(kartu.pemilik, kartu.atur);  // form yang lagi diisi gak disentuh
}
// true kalau data barunya keambil. Kalau gagal, data lama tetap tampil. Kalau keburu keluar, diam aja
async function segarkanData(gagal) {
  try { await ambilData(); return true; } catch (e) { basi = true; if (k.data) pesan(gagal ?? (e.status === 0 ? 'Gak nyambung. Ini data terakhir.' : e.message)); return false; }
}
async function mulai() {
  gambarSampul(layarMemuat());
  try {
    if (await db.sudahMasuk()) await ambilData(); else gambarSampul(layarMasuk());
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
  if (teks) $('#pesan').classList.remove('muncul');  // tempatnya sama, jadi jangan numpuk
  if (isian) f.querySelector(`[name=${isian}]`)?.focus();
}
// tombol dan isiannya mati selama nunggu server, dan hidup lagi kalau gagal
async function tunggui(f, tulisan, kerja) {
  const tombol = f.querySelector('.utama, .bahaya'), asli = tombol.textContent, isian = f.querySelector('.badan') ?? {};
  awas(f, ''); isian.inert = tombol.disabled = true; tombol.textContent = tulisan;
  try { await kerja(); return true; } catch (e) {
    isian.inert = tombol.disabled = false; tombol.textContent = asli;
    if (!kebuka(f) && f.isConnected) naikinLembar();  // keburu ditutup waktu nunggu: dinaikin lagi, biar isiannya gak ilang
    if (kebuka(f)) awas(f, e.message); else pesan(`${f.rp?.value ? 'Rp' + f.rp.value : 'Yang tadi'} belum kesimpan. ${e.message}`);
    return false;
  }
}
// pemilik diisi = balik ke popup kartunya, kosong = lembarnya ditutup
async function simpan(f, kerja, teks, pemilik, tulisan = 'Menyimpan…') {
  const {id, baru} = f.dataset, tadi = belumPasti;
  const beres = await tunggui(f, tulisan, async () => {
    if (baru && tadi && tadi !== id) {  // yang tadi dipastiin dulu sebelum nambah yang baru, biar gak dobel
      await ambilData();
      if (transaksi(tadi)) throw new Error('Catatan yang tadi ternyata udah kesimpan. Kalau yang ini beda, simpan lagi.');
    }
    try { await kerja(); } catch (e) { basi = true; if (baru) belumPasti = id; throw e; }
  });
  if (!beres) return;
  if (belumPasti === id) belumPasti = null;
  if (!pemilik && kebuka(f)) tutupLembar();
  const segar = await segarkanData('Udah kesimpan, tapi data barunya belum keambil.');
  if (pemilik && kebuka(f)) bukaKartu(pemilik);
  if (segar) pesan(teks);
}

// kosong kalau namanya belum bisa dipakai, pesannya udah ditampilin
function bacaNama(f, pemilik) {
  const nama = f.nama.value.trim();
  if (!nama) return awas(f, 'Isi nama dompetnya dulu.', 'nama');
  if (namaKembar(k.data, pemilik, nama, f.dataset.id)) return awas(f, `${nama} udah ada di Dompet ${k.data.anggota.find(a => a.id === pemilik).nama}. Pakai nama lain.`, 'nama');
  return nama;
}

// ---------- form catat ----------
function bukaCatat(jenis, lama, awal) {
  bukaLembar(lembar.catat(k, jenis, lama, awal));
  const f = $('#lembar form'); f.lama = lama && {...lama}; segarkanForm(f);
}
function bacaForm(f) {
  const d = new FormData(f), jenis = d.get('jenis'), trading = BAGIAN.trading.includes(jenis);
  const ambil = nama => (jenis === 'koreksi' || BAGIAN[nama].includes(jenis)) && d.get(nama) || null;
  return {id: f.dataset.id, jenis, rp: bacaRupiah(d.get('rp')), dari: ambil('dari'), ke: ambil('ke'), kategori: BAGIAN.kategori.includes(jenis) ? d.get('kategori') : null,
    tgl: d.get('tgl'), catatan: d.get('catatan').trim(), usd: trading && bacaDolar(d.get('usd')) || null, firma: trading ? d.get('firma').trim() : ''};
}
// dipanggil waktu formnya dibuka dan tiap isinya berubah
function segarkanForm(f) {
  const jenis = new FormData(f).get('jenis');
  f.querySelectorAll('[data-bagian]').forEach(el => { el.hidden = !BAGIAN[el.dataset.bagian].includes(jenis); });
  // Pindah: dompet asal gak bisa jadi tujuan
  const dari = f.querySelector('[name=dari]:checked')?.value, ke = [...f.querySelectorAll('[name=ke][type=radio]')];
  ke.forEach(r => { r.disabled = jenis === 'pindah' && r.value === dari; });
  if (ke.some(r => r.checked && r.disabled)) { const lain = ke.find(r => !r.disabled); if (lain) lain.checked = true; }
  f.querySelectorAll('.sumber').forEach(s => {
    const r = s.querySelector(':checked'), d = r ? dompet(r.value) ?? null : undefined;
    s.querySelector('.terpilih').innerHTML = barisDompet(k, d);
    // dompet yang nyala ngikutin bank yang kepilih, dan daftarnya cuma berisi bank di dompet itu
    s.previousElementSibling.querySelectorAll('input').forEach(o => { o.checked = o.value === d?.pemilik; });
    s.querySelectorAll('.opsi input').forEach(i => { i.parentElement.hidden = i.value && dompet(i.value).pemilik !== d?.pemilik; });
  });
  const x = bacaForm(f), lama = transaksi(x.id), nanti = [...k.data.transaksi.filter(y => y !== lama), x];
  f.querySelector('.utama').textContent = !f.dataset.baru ? 'Simpan perubahan' : jenis === 'pindah' ? 'Pindahkan saldo' : `Simpan ${NAMA_JENIS[jenis].toLowerCase()}`;
  f.querySelector('.rincian').innerHTML = rincian(k, x, nanti);
  const minus = x.rp && [x.dari, x.ke, lama?.dari, lama?.ke].find(id => id && saldo(nanti, id) < 0);
  awas(f, minus ? `Saldo ${sebut(k, dompet(minus))} bakal minus. Tetap bisa disimpan.` : '');
}
// bank dan tunai yang bisa dipilih di dompet yang dipencet
const isiDompet = el => [...el.closest('fieldset').querySelectorAll('.opsi input')].filter(i => !i.disabled && dompet(i.value)?.pemilik === el.value);
function gantiDompet(el) {
  const [bank] = isiDompet(el), nama = el.parentElement.textContent;
  if (bank) bank.checked = true;
  segarkanForm(el.form);  // gak ada isinya: dompet yang nyala balik ke yang tadi
  if (!bank) awas(el.form, `Belum ada bank atau tunai yang bisa dipilih di ${nama}. Tambah dulu dari kartu di Beranda.`);
}
// Kursornya dibalikin ke sesudah angka yang sama, biar gak loncat ke ujung waktu ngedit di tengah
function rapikan(el) {
  let sisa = el.value.slice(0, el.selectionStart).replace(/\D/g, '').length, i = 0;
  el.value = /\d/.test(el.value) ? angka(bacaRupiah(el.value)) : '';
  el.parentElement.style.setProperty('--n', lebarAngka(el.value));
  while (sisa > 0 && i < el.value.length) if (el.value[i++] !== '.') sisa--;
  el.setSelectionRange(i, i);
}

// ---------- kalkulator lot ----------
// dipanggil waktu dibuka dan tiap isinya berubah. Gak ada yang dikirim ke server, pair yang terakhir dipakai cuma diingat di HP ini
function segarkanLot(f) {
  const pair = f.pair.value, kurs = pairKurs(pair), judulKurs = f.kurs.previousElementSibling, judul = `Harga ${kurs} sekarang`;
  f.sl.previousElementSibling.textContent = `Stop loss dalam pip (1\xa0pip\xa0=\xa0${String(ukuranPip(pair)).replace('.', ',')})`;  // \xa0: spasi yang gak boleh jadi ganti baris
  if (judulKurs.textContent !== judul) { judulKurs.textContent = judul; f.kurs.value = ''; }  // harga USDCAD jangan sampai kepakai buat USDCHF
  f.kurs.parentElement.hidden = !kurs;
  f.querySelector('.hasil').innerHTML = hasilLot(k, {pair, sl: bacaDolar(f.sl.value), kurs: bacaDesimal(f.kurs.value)});
  localStorage.setItem('dompetkita-lot', JSON.stringify({pair}));
}

// ---------- hasil trade ----------
// Selalu dihitung dari saldo waktu formnya dibuka (f.lama), jadi disimpan ulang sesudah sinyalnya putus pun gak kehitung dua kali
// shortcut: cuma saldonya yang keganti, riwayat tiap trade gak ada. Bikin tabel sendiri kalau butuh riwayat atau untung per hari
const jadiHasil = f => kenaHasil(f.lama, f.dataset.arah * bacaDolar(f.usd.value));
function segarkanHasil(f) {
  const p = jadiHasil(f);
  awas(f, ''); f.querySelector('.rincian').innerHTML = p.saldo === f.lama.saldo ? '' : rincianHasil(k, p);
}

const kirim = {
  masuk(f) {
    const email = f.email.value.trim(), password = f.password.value;
    if (!email || !password) return awas(f, 'Isi email dan password-nya dulu.', email ? 'password' : 'email');
    return tunggui(f, 'Sebentar…', async () => {
      await db.masuk(email, password);
      try { await ambilData(); } catch (e) { if (e.status === 403) await db.keluar(); throw e; }
    });
  },
  tambah(f) {
    const {id, pemilik} = f.dataset, nama = bacaNama(f, pemilik);
    if (nama) return simpan(f, () => db.tambahDompet({id, pemilik, nama, saldoAwal: bacaRupiah(f.rp.value), tgl: hariIni()}), `${nama} ditambahkan`, pemilik);
  },
  nama(f) {
    const {id, pemilik} = dompet(f.dataset.id), nama = bacaNama(f, pemilik);
    if (nama) return simpan(f, () => db.ubahNama(id, nama), 'Nama dompet disimpan', pemilik);
  },
  koreksi(f) {
    const {id, pemilik} = dompet(f.dataset.id), nilai = bacaRupiah(f.rp.value);
    if (!f.rp.value) return awas(f, 'Isi saldo yang sebenarnya dulu. Kalau kosong, tulis 0.', 'rp');
    if (nilai === saldo(k.data.transaksi, id)) return awas(f, 'Saldonya udah sama, gak ada yang perlu dikoreksi.', 'rp');
    return simpan(f, () => db.koreksiSaldo(id, nilai, hariIni()), 'Koreksi disimpan', pemilik);
  },
  catat(f) {
    const x = bacaForm(f), kurang = cekIsian(x, hariIni()), baru = !!f.dataset.baru;
    if (kurang) return awas(f, kurang.teks, kurang.isian);
    return simpan(f, async () => {
      await db.simpanTransaksi(x, f.lama);
      k.terakhir = x.dari || x.ke || k.terakhir; localStorage.setItem('dompetkita-terakhir', k.terakhir ?? '');
    }, !baru ? 'Perubahan disimpan' : x.jenis === 'pindah' ? 'Saldo dipindahkan' : `${NAMA_JENIS[x.jenis]} disimpan`);
  },
  prop(f) {
    const d = new FormData(f), modal = bacaDolar(d.get('modal')), x = {id: f.dataset.id, nama: d.get('nama').trim(), modal, saldo: d.get('saldo').trim() ? bacaDolar(d.get('saldo')) : modal};
    for (const n of PERSEN) x[n] = Math.round(bacaDesimal(d.get(n)) * 100) / 100 || null;  // database-nya cuma nyimpan dua angka di belakang koma
    const kurang = cekProp(x, k.data);
    if (kurang) return awas(f, kurang.teks, kurang.isian);
    return simpan(f, () => db.simpanProp(x), `${x.nama} ${f.dataset.baru ? 'ditambahkan' : 'disimpan'}`);
  },
  hasil(f) {
    const p = jadiHasil(f);
    if (p.saldo === f.lama.saldo) return awas(f, 'Isi dolarnya dulu.', 'usd');
    if (p.saldo <= 0) return awas(f, 'Rugi segitu ngabisin saldonya. Kalau akunnya udah mati, hapus dari daftar lewat Ubah.', 'usd');
    return simpan(f, () => db.simpanProp(p), `Saldo ${p.nama} udah diganti`);
  },
};

// Android dan laptop nawarin masang aplikasinya. Tawarannya ditahan sampai tombol Download aplikasi dipencet
let tawaran;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); tawaran = e; });

// lembarnya bisa udah lama kebuka, sementara prop firm-nya dihapus dari HP satunya
function masihAda(id) {
  if (prop(id)) return true;
  tutupLembar(); pesan('Prop firm-nya udah dihapus dari HP lain.');
}

const aksi = {
  // sambungannya dites dulu. Kalau langsung muat ulang waktu masih putus, yang muncul halaman galat browser
  async cobaLagi(_, tombol) {
    tombol.disabled = true;
    try { await fetch('.', {method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(8000)}); location.reload(); }
    catch { tombol.disabled = false; pesan('Masih gak nyambung'); }
  },
  ke({layar}) { Object.assign(k, {layar, bulan: hariIni().slice(0, 7), saring: ''}); gambar(); $('#isi').scrollTop = 0; },
  bulan({arah}) { k.bulan = geserBulan(k.bulan, +arah); gambar(); },
  saring({id}) { k.saring = id; gambar(); },
  mata() { k.tutupMata = !k.tutupMata; localStorage.setItem('dompetkita-mata', k.tutupMata ? '1' : ''); gambar(); },
  tutup: tutupLembar,

  catat({jenis, kategori}) { bukaCatat(jenis, null, {kategori}); },
  buka({id}) {
    const x = transaksi(id);
    if ([x.dari, x.ke].some(d => d && dompet(d).dihapus)) bukaLembar(lembar.lihat(k, id)); else bukaCatat(x.jenis, x);
  },
  tanyaHapus({id}) {
    if (transaksi(id)) return bukaLembar(lembar.tanyaHapus(k, id));
    tutupLembar(); pesan('Transaksinya udah dihapus dari HP lain.');
  },
  hapusYa({id}) { simpan($('#lembar .kaki'), () => db.hapusTransaksi(id), 'Transaksi dihapus', '', 'Menghapus…'); },
  pindahin({id}) { bukaCatat('pindah', null, {dari: id, ke: dompetAktif(k.data).find(d => d.id !== id).id, rp: saldo(k.data.transaksi, id)}); },

  kartu({pemilik}) { bukaKartu(pemilik); },
  atur({id}, tombol) { bukaKartu(dompet(id).pemilik, tombol.getAttribute('aria-expanded') === 'true' ? '' : id); },
  tambah({pemilik}) { bukaLembar(lembar.tambah(k, pemilik)); },
  nama({id}) { bukaLembar(lembar.nama(k, id)); },
  koreksi({id, nilai}) { bukaLembar(lembar.koreksi(k, id, nilai)); },
  hapusDompet({id}) { bukaLembar(lembar.hapusDompet(k, id)); },
  hapusDompetYa({id}) { const d = dompet(id); simpan($('#lembar .kaki'), () => db.hapusDompet(id), `${d.nama} dihapus`, d.pemilik, 'Menghapus…'); },

  lot() {
    bukaLembar(lembar.lot(k, JSON.parse(localStorage.getItem('dompetkita-lot') ?? '{}')));
    const f = $('#lembar form'); if (f) segarkanLot(f);
  },
  lihatProp({id}) { bukaLembar(lembar.lihatProp(k, id)); },
  prop({id}) { if (!id || masihAda(id)) bukaLembar(lembar.prop(k, id)); },
  hasil({id, arah}) { if (masihAda(id)) { bukaLembar(lembar.hasil(k, id, +arah)); $('#lembar form').lama = {...prop(id)}; } },
  hapusProp({id}) { if (masihAda(id)) bukaLembar(lembar.hapusProp(k, id)); },
  hapusPropYa({id}) { simpan($('#lembar .kaki'), () => db.hapusProp(id), 'Prop firm dihapus', '', 'Menghapus…'); },

  // tawarannya cuma sekali pakai. Kalau gak ada atau gagal muncul, ditunjukin caranya. 'standalone' cuma ada di iPhone dan iPad
  async pasang() {
    const t = tawaran; tawaran = null;
    try { if (t) return await t.prompt(); } catch { /* lanjut ke caranya */ }
    bukaLembar(lembar.pasang('standalone' in navigator));
  },
  async unduh() {
    const berkas = new File([csv(k.data)], `dompetkita-${hariIni()}.csv`, {type: 'text/csv'});
    // di HP lewat menu bagikan, soalnya unduhan biasa sering macet di aplikasi yang dipasang di iPhone
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({files: [berkas]})) {
      try { return await navigator.share({files: [berkas]}); } catch (e) { if (e.name === 'AbortError') return; }  // AbortError = dibatalin sendiri
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(berkas); a.download = berkas.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  },
  tanyaKeluar() { bukaLembar(lembar.tanyaKeluar()); },
  async keluar() {
    terpasang = ++diminta;  // balasan yang masih di jalan gak boleh ngegambar datanya lagi
    Object.assign(k, {data: null, layar: 'beranda'}); tutupLembar(); gambarSampul(layarMemuat());
    await db.keluar(); gambarSampul(layarMasuk());
  },
};

// ---------- sentuhan ----------
$('#hp').addEventListener('click', e => {
  // pakai jari: dompetnya dipencet, daftar banknya kebuka, terus nutup habis dipilih. Lewat keyboard (detail 0) gak diapa-apain
  if (e.detail && e.target.matches('.orang input')) e.target.closest('fieldset').querySelector('details').open = isiDompet(e.target).length > 1;
  if (e.detail && e.target.matches('.opsi input')) e.target.closest('details').open = false;
  const el = e.target.closest('[data-aksi]'); if (el) aksi[el.dataset.aksi]?.(el.dataset, el);
});
$('#hp').addEventListener('submit', e => { e.preventDefault(); kirim[e.target.dataset.form](e.target); });
$('#hp').addEventListener('input', e => {
  const el = e.target, f = el.form;
  if (el.matches('[data-uang]')) rapikan(el);
  if (el.matches('.orang input')) gantiDompet(el); else if (f?.dataset.form === 'catat') segarkanForm(f); else if (f?.dataset.form === 'lot') segarkanLot(f); else if (f?.dataset.form === 'hasil') segarkanHasil(f); else if (f) awas(f, '');
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && naik()) tutupLembar(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && k.data) segarkanData(); });
window.addEventListener('online', cekUlang);
// Tiap menit selama layarnya kelihatan. Gagal pun diam aja, soalnya semenit lagi dicoba lagi
// shortcut: tiap kali ngambil semua catatan, ambil yang berubah aja kalau jatah data Supabase-nya mulai mepet
function tiapMenit() {
  setTimeout(async () => {
    if (document.visibilityState === 'visible' && k.data) await ambilData().catch(() => { basi = true; });
    tiapMenit();
  }, 60000);
}
tiapMenit();

// ---------- tarik ke bawah buat refresh ----------
// Cuma dari posisi paling atas dan pakai satu jari. Gerakannya cuma dibaca, gak ditahan, jadi gulungan halamannya tetap kayak biasa
const SIAP = 60;  // sama dengan jari turun 120 px
let awalTarik = null, ditarik = 0;
const nyegarin = () => $('#tarik').classList.contains('jalan');
function tarik(n) { ditarik = n; $('#tarik').style.setProperty('--tarik', n); }
$('#isi').addEventListener('touchstart', e => {
  if (nyegarin()) return;
  tarik(0); awalTarik = k.data && e.touches.length === 1 && $('#isi').scrollTop <= 0 ? {x: e.touches[0].clientX, y: e.touches[0].clientY} : null;
}, {passive: true});
$('#isi').addEventListener('touchmove', e => {
  if (!awalTarik) return;
  const x = Math.abs(e.touches[0].clientX - awalTarik.x), y = e.touches[0].clientY - awalTarik.y;
  if (!ditarik && Math.max(x, Math.abs(y)) < 10) return;  // arahnya belum ketauan
  if (e.touches.length > 1 || $('#isi').scrollTop > 0 || (!ditarik && x > y)) { awalTarik = null; return tarik(0); }
  tarik(Math.min(90, Math.max(0, y / 2)));
}, {passive: true});
async function lepas(e) {
  if (!awalTarik) return;
  const jadi = e.type === 'touchend' && ditarik >= SIAP;
  awalTarik = null;
  if (jadi) {
    $('#tarik').classList.add('jalan'); tarik(SIAP);
    await Promise.all([segarkanData(), new Promise(r => setTimeout(r, 600))]);  // secepat apa pun sinyalnya, putarannya sempat kelihatan
    $('#tarik').classList.remove('jalan');
  }
  tarik(0);
}
$('#isi').addEventListener('touchend', lepas);
$('#isi').addEventListener('touchcancel', lepas);

// Tinggi aplikasinya ikut bagian layar yang kelihatan, jadi Simpan tetap di atas keyboard HP. Buat iPhone, yang gak kenal
// interactive-widget dan suka ngegeser halamannya sendiri waktu keyboard-nya kebuka.
const kaca = window.visualViewport;
function ukurLayar() {
  if (kaca.scale > 1.01) return;  // lagi dibesarin pakai dua jari
  $('#hp').style.setProperty('--tinggi', kaca.height + 'px'); $('#hp').style.translate = `0 ${kaca.offsetTop}px`;
}
kaca.addEventListener('scroll', ukurLayar);
kaca.addEventListener('resize', () => { ukurLayar(); geserKe(document.activeElement?.closest('label')); });

$('#gambar').innerHTML = GAMBAR;
mulai();
