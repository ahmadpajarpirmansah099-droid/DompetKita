// Tes alur, jalan di dalam browser (tes/alur.html) lewat server contoh. Dijalanin otomatis sama tes/alur.test.js.
import {saldo} from '../hitung.js';
import {PASSWORD, awal, contoh, masukSebagai, sebelumTrading} from './contoh.js';

// ---------- alat ----------
const F = document.querySelector('iframe'), hasil = [];
let w, geser = 0;
window.jamTes = () => Date.now() + geser;
window.cepat = false;  // true = semua jam tunggu di aplikasinya 20 kali lebih cepat, buat yang aslinya nunggu 8 detik lebih
window.lapor = teks => hasil.push({nama: 'gak ada galat', lolos: false, info: teks});

const tidur = ms => new Promise(r => setTimeout(r, ms));
const q = sel => w.document.querySelector(sel), qa = sel => [...w.document.querySelectorAll(sel)];
const elemen = x => typeof x === 'string' ? q(x) : x;
const teks = x => (elemen(x)?.textContent ?? '').replace(/\s+/g, ' ').trim();
const atas = sel => q(sel).getBoundingClientRect().top, bawah = sel => q(sel).getBoundingClientRect().bottom;
const klik = x => { const el = elemen(x); if (!el) throw Error('gak ketemu: ' + x); el.click(); };
const isi = (nama, nilai) => { const e = q(`#lembar [name=${nama}]`); e.value = nilai; e.dispatchEvent(new w.Event('input', {bubbles: true})); };
const pilih = (nama, nilai) => klik(`#lembar [name=${nama}][value="${nilai}"]`);
const isiMasuk = (email, sandi) => { q('#masuk [name=email]').value = email; q('#masuk [name=password]').value = sandi; klik('#masuk .utama'); };
const simpan = () => klik('#lembar .utama');
const tutup = () => !q('#hp').classList.contains('naik');
const baris = isinya => qa('#isi .baris').find(x => teks(x).includes(isinya));
const sama = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const cek = (nama, lolos) => hasil.push({nama, lolos: !!lolos, info: lolos ? '' : `lembar: ${teks('#lembar').slice(0, 300)}\nisi: ${teks('#isi').slice(0, 400)}`});
async function tunggu(syarat, batas = 8000) {  // laptop yang lagi sibuk pernah butuh lebih dari 3 detik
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
async function buka({akun = null, data = contoh(), lekas = false}) {
  await kunjungi('about:blank');
  localStorage.clear(); F.style.height = '640px'; cepat = lekas;
  geser = new Date(2026, 11, 23, 10) - Date.now();
  await server({mode: 'normal', data});
  if (akun) await masukSebagai(akun, jamTes());
  await muatUlang();
  if (!await tunggu(() => q('#masuk') || !q('#menu').hidden)) throw Error('aplikasinya gak kebuka');
}

// saldo BCA, Tunai, dan OCBC di server
const S = async () => { const {data} = await server({}); return ['bca', 'tunai', 'ocbc'].map(id => saldo(data.transaksi, id)); };
// nyatet dari awal sampai lembarnya nutup dan halamannya bisa dipencet lagi
async function catat(jenis, {rp, usd, firma, tgl, ...pilihan}) {
  if (['deposit', 'payout'].includes(jenis)) klik(`#isi [data-jenis=${jenis}]`); else { klik('#menu .catat'); pilih('jenis', jenis); }
  for (const [nama, nilai] of Object.entries({rp, usd, firma, tgl})) if (nilai !== undefined) isi(nama, nilai);
  for (const [nama, nilai] of Object.entries(pilihan)) pilih(nama, nilai);
  simpan(); if (!await tunggu(() => tutup() && !q('#isi').inert)) throw Error(jenis + ' gak kesimpan');
}
const adaSesi = () => Object.keys(w.localStorage).some(n => n.includes('auth-token'));
const gagalTapiUtuh = () => /Gak nyambung/.test(teks('#lembar .awas')) && !q('#lembar .utama').disabled;

// ---------- tes ----------
const tes = {
  async masuk() {
    await buka({akun: null}); isiMasuk('satu@contoh.test', 'salah');
    cek('password salah', await tunggu(() => teks('#masuk .awas') === 'Email atau password salah.') && q('#masuk [name=email]').value === 'satu@contoh.test');
    isiMasuk('asing@contoh.test', PASSWORD);
    cek('akun lain ditolak', await tunggu(() => teks('#masuk .awas') === 'Akun ini gak punya akses ke DompetKita.') && q('#menu').hidden && !adaSesi());
    q('#masuk [name=password]').focus(); F.style.height = '300px'; cek('keyboard kebuka di halaman masuk, isian password kelihatan', await tunggu(() => bawah('#masuk [name=password]') <= 300 && atas('#masuk [name=password]') >= 0)); F.style.height = '640px';
    isiMasuk('satu@contoh.test', PASSWORD); cek('berhasil masuk', await tunggu(() => !q('#menu').hidden && !q('#masuk')));
    await muatUlang(); cek('cukup sekali per HP', await tunggu(() => !q('#menu').hidden));
    cepat = true; await muatUlang(); await tunggu(() => !q('#menu').hidden); klik('#menu .catat'); isi('rp', '25000'); pilih('kategori', 'Makan'); majuJam(2); await server({mode: 'putus'}); simpan(); await tidur(200); majuJam(1 / 60);
    cek('sesi habis dan sinyal putus lama, isian tetap', await tunggu(gagalTapiUtuh, 12000) && q('#lembar [name=rp]').value === '25.000');
    await server({mode: 'normal'}); simpan(); cek('sinyalnya balik, langsung kesimpan', await tunggu(tutup));
  },

  async sinyal() {
    await buka({akun: 'satu', lekas: true}); await server({mode: 'putus'}); majuJam(2); await muatUlang();
    cek('sinyal jelek, sesi lama habis', await tunggu(() => /Gak nyambung/.test(teks('#gagal')), 10000) && !q('#masuk'));
    await server({mode: 'normal'}); klik('[data-aksi=cobaLagi]'); cek('coba lagi', await tunggu(() => !q('#menu').hidden));
  },

  async jeda() {
    await buka({akun: 'satu', lekas: true}); await server({mode: 'jeda'}); await muatUlang(); cek('database dijeda', await tunggu(() => /dijeda/.test(teks('#gagal'))));
    majuJam(2); await muatUlang(); await tunggu(() => q('#gagal'), 10000); await server({mode: 'normal'}); await muatUlang();
    cek('habis dijeda gak usah masuk ulang', await tunggu(() => !q('#menu').hidden));
  },

  async macet() {
    await buka({akun: 'satu'}); const asli = window.lapor; window.lapor = () => {};  // galatnya memang disengaja
    await server({mode: 'tanpa-pustaka'}); await muatUlang(); await tidur(100); w.document.getAnimations().forEach(a => a.finish());
    cek('satu berkas gak kemuat: ada tombol muat ulang, bukan layar kosong', teks('#isi a') === 'Muat ulang' && w.getComputedStyle(q('.macet')).opacity === '1');
    await server({mode: 'normal'}); window.lapor = asli; klik('#isi a'); cek('dimuat ulang, kebuka', await tunggu(() => !q('#menu').hidden));
  },

  async beranda() {
    await buka({akun: 'satu'});
    cek('angka PRD', teks('.saldo-angka .besar') === 'Rp12.670.000' && teks('.uang.biru .besar') === 'Rp3.100.000' && teks('.uang.emas .besar') === 'Rp9.570.000' && teks('.bulan-ini') === 'Rp200.000 terpakai di Desember');
    cek('nama dari database', teks('.uang.biru b') === 'Dompet Satu' && teks('.uang.emas b') === 'Dompet Dua');
    cek('dua kartu kelihatan tanpa digeser', bawah('.uang.emas .besar') < atas('#menu'));
    cek('5 transaksi terakhir', qa('#isi .baris').length === 5 && /Payout trading/.test(teks('#isi .baris')));
    klik('[data-aksi=mata]'); await muatUlang(); await tunggu(() => q('.saldo-angka'));
    cek('saldo tetap ketutup sesudah dibuka lagi', !/(Rp|\$)\d/.test(teks('#isi'))); klik('[data-aksi=mata]');
    majuJam(14); balik(); klik('#menu .catat'); cek('dibuka lagi besoknya terus langsung nyatet, tanggalnya hari ini', q('#lembar [name=tgl]').value === '2026-12-24' && q('#lembar [name=tgl]').max === '2026-12-24'); klik('#lembar [data-aksi=tutup]');
    cek('lewat tengah malam', await tunggu(() => teks('.redup') === 'Kamis, 24 Des'));

    const tambahan = contoh(); tambahan.transaksi.push({...tambahan.transaksi[5], id: 'baru', rp: 100000});
    await server({mode: 'putus-sekali', data: tambahan}); balik(); cek('sekali putus waktu baru balik, diulang sendiri', await tunggu(() => teks('.uang.emas .besar') === 'Rp9.670.000') && !teks('#pesan'));
    await server({data: contoh()}); balik(); await tunggu(() => teks('.uang.emas .besar') === 'Rp9.570.000'); klik('.uang.emas'); await server({data: tambahan}); balik();
    cek('dicatat di HP lain, popup kartu ikut berubah', await tunggu(() => teks('#lembar .uang .besar') === 'Rp9.670.000' && teks('.saldo-angka .besar') === 'Rp12.770.000'));
    await server({mode: 'putus'}); balik();
    cek('gagal nyegarin, data lama tetap tampil', await tunggu(() => teks('#pesan') === 'Gak nyambung. Ini data terakhir.') && teks('.saldo-angka .besar') === 'Rp12.770.000');
  },

  // semenit jadi 3 detik di sini, dan balik() sengaja gak dipanggil
  async menit() {
    await buka({akun: 'satu', lekas: true}); const tambahan = contoh(); tambahan.transaksi.push({...tambahan.transaksi[5], id: 'baru', rp: 100000});
    klik('.uang.emas'); const badan = q('#lembar .badan'); await tidur(4000); cek('datanya sama, popup kartu gak digambar ulang', badan.isConnected);
    await server({data: tambahan}); cek('dicatat di HP lain, muncul sendiri tanpa disentuh', await tunggu(() => teks('#lembar .uang .besar') === 'Rp9.670.000' && teks('.saldo-angka .besar') === 'Rp12.770.000'));
    klik('#lembar [data-aksi=tutup]'); await server({mode: 'putus'}); await tidur(4000); cek('sinyal putus, diam aja dan data lama tetap tampil', !teks('#pesan') && teks('.saldo-angka .besar') === 'Rp12.770.000');
    await server({mode: 'normal', data: contoh()}); cek('sinyalnya balik, nyegarin lagi', await tunggu(() => teks('.saldo-angka .besar') === 'Rp12.670.000'));
    Object.defineProperty(w.document, 'visibilityState', {value: 'hidden'}); await server({data: tambahan}); await tidur(4000); cek('layarnya gak kelihatan, gak nyegarin', teks('.saldo-angka .besar') === 'Rp12.670.000');
  },

  async dompet() {
    await buka({akun: 'satu'}); klik('.uang.emas'); klik('[data-aksi=tambah]'); isi('nama', 'ocbc'); simpan();
    cek('nama kembar ditolak', teks('#lembar .awas') === 'ocbc udah ada di Dompet Dua. Pakai nama lain.');
    isi('nama', 'Mandiri'); isi('rp', '2000000'); simpan();
    cek('dompet baru langsung muncul', await tunggu(() => /Mandiri ?Rp2\.000\.000/.test(teks('.susun'))) && teks('#isi .uang.emas .besar') === 'Rp11.570.000');
    klik('[data-aksi=tambah]'); isi('nama', '"><img src=x>'); simpan();
    cek('nama aneh tampil apa adanya', await tunggu(() => teks('.susun').includes('"><img src=x>')) && !q('.susun img'));

    await buka({akun: 'satu'}); klik('.uang.biru'); klik('[data-aksi=atur][data-id=tunai]'); klik('[data-aksi=hapusDompet]');
    cek('hapus yang bersaldo ditolak', teks('#judul') === 'Tunai masih ada saldonya' && !q('[data-aksi=hapusDompetYa]'));
    klik('[data-aksi=koreksi]'); isi('rp', ''); simpan(); cek('koreksi kosong ditolak, gak dianggap 0', /^Isi saldo yang sebenarnya dulu/.test(teks('#lembar .awas')));
    isi('rp', '450000'); simpan(); cek('koreksi ke angka yang sama ditolak', /^Saldonya udah sama/.test(teks('#lembar .awas')));
    isi('rp', '0'); simpan(); cek('koreksi jadi 0', await tunggu(() => /Tunai ?Rp0/.test(teks('.susun'))));
    klik('[data-aksi=atur][data-id=tunai]'); klik('[data-aksi=hapusDompet]'); klik('[data-aksi=hapusDompetYa]');
    cek('dompet 0 hilang, riwayatnya tetap', await tunggu(() => !/Tunai/.test(teks('.susun'))) && (await server({})).data.transaksi.length === 10);

    await buka({akun: 'satu'}); klik('.uang.biru'); klik('[data-aksi=atur][data-id=tunai]'); klik('[data-aksi=nama]'); isi('nama', 'Uang saku'); simpan();
    cek('ubah nama', await tunggu(() => /Uang saku ?Rp450\.000/.test(teks('.susun')) && !/Tunai/.test(teks('.susun'))));

    const lain = contoh(); lain.dompet[1].dihapus = '2026-12-23T03:00:00Z';
    await buka({akun: 'satu'}); klik('.uang.biru'); klik('[data-aksi=atur][data-id=tunai]'); klik('[data-aksi=koreksi]'); isi('rp', '1000'); await server({data: lain}); simpan();
    cek('dompet dihapus dari HP lain', await tunggu(() => teks('#lembar .awas') === 'Dompetnya udah dihapus dari HP lain.'));
    klik('#lembar [aria-label=Kembali]'); cek('balik ke popup sesudah gagal, datanya disegarin', await tunggu(() => q('.susun') && !/Tunai/.test(teks('.susun'))));
    await buka({akun: 'satu'}); klik('.uang.biru'); klik('[data-aksi=atur][data-id=tunai]'); klik('[data-aksi=nama]'); isi('nama', 'Uang saku'); await server({data: lain}); simpan();
    cek('ubah nama, ternyata udah dihapus dari HP lain', await tunggu(() => teks('#lembar .awas') === 'Dompetnya udah dihapus dari HP lain.'));
    const banyak = contoh(); for (let i = 0; i < 9; i++) banyak.dompet.push({id: 'd' + i, pemilik: 'a1', nama: 'Zona ' + i, dihapus: null});
    await buka({akun: 'satu', data: banyak}); klik('.uang.biru'); klik('[data-aksi=atur][data-id=d8]');
    cek('titik tiga dompet paling bawah, pilihannya kelihatan', bawah('#lembar .atur') <= bawah('#lembar .badan') + 1);
    await buka({akun: 'satu', data: {...contoh(), dompet: [], transaksi: []}}); klik('.uang.biru');
    cek('kartu kosong', teks('#lembar .uang .besar') === 'Rp0' && /Tambah yang pertama/.test(teks('.susun')));
  },

  async catat() {
    await buka({akun: 'satu', data: awal()});  // PRD bagian 5
    await catat('keluar', {rp: '150000', dari: 'bca', kategori: 'Makan'}); cek('langkah 1', sama(await S(), [4850000, 500000, 3000000]));
    await catat('keluar', {rp: '50000', dari: 'tunai', kategori: 'Transport'}); cek('langkah 2', sama(await S(), [4850000, 450000, 3000000]));
    await catat('masuk', {rp: '1000000', ke: 'ocbc'}); cek('langkah 3', sama(await S(), [4850000, 450000, 4000000]));
    await catat('pindah', {rp: '500000', dari: 'bca', ke: 'ocbc'});
    cek('langkah 4', sama(await S(), [4350000, 450000, 4500000]) && teks('.uang.biru .besar') === 'Rp4.800.000' && teks('.uang.emas .besar') === 'Rp4.500.000');

    await buka({akun: 'satu'}); klik('.cepat [data-jenis=masuk]'); cek('jalan pintas Pemasukan', q('#lembar [name=jenis]:checked').value === 'masuk' && q('[data-bagian=kategori]').hidden);
    klik('.ubin[data-kategori=Hiburan]'); cek('jalan pintas kategori', q('#lembar [name=kategori]:checked').value === 'Hiburan');
    klik('.pil-baris [data-jenis=pindah]'); cek('dompet asal gak bisa jadi tujuan', qa('#lembar [name=ke]').find(x => x.value === 'bca').disabled && q('#lembar [name=ke]:checked').value !== 'bca');
  },

  // dompet siapa dulu, baru bank atau tunai di dalamnya. Nama banknya sengaja ada yang sama di dua dompet
  async sumber() {
    const jari = sel => q(sel).dispatchEvent(new w.MouseEvent('click', {bubbles: true, cancelable: true, detail: 1}));  // klik() kebacanya kayak lewat keyboard
    // [dompet yang nyala, bank yang kepilih, isi daftarnya, daftarnya kebuka]
    const lihat = bagian => {
      const f = q(`#lembar [data-bagian=${bagian}]`), daftar = [...f.querySelectorAll('.opsi label')].filter(x => !x.hidden);
      return [teks(f.querySelector('.orang label:has(:checked)')), teks(f.querySelector('.terpilih b')), daftar.map(x => teks(x.querySelector('b'))).join(), f.querySelector('details').open];
    };
    const kembar = contoh(); kembar.dompet.push({id: 'bca2', pemilik: 'a2', nama: 'BCA', dihapus: null}, {id: 'tunai2', pemilik: 'a2', nama: 'Tunai', dihapus: null});
    await buka({akun: 'satu', data: kembar}); klik('#menu .catat');
    cek('daftarnya cuma berisi bank di dompet yang dipilih', sama(lihat('dari'), ['Dompet Satu', 'BCA', 'BCA,Tunai', false]));
    jari('#lembar [name=kartu-dari][value=a2]'); cek('dompetnya diganti, daftar banknya langsung kebuka', sama(lihat('dari'), ['Dompet Dua', 'BCA', 'BCA,OCBC,Tunai', true]));
    const pojok = sel => { const r = q(sel).parentElement.getBoundingClientRect(); return w.document.elementFromPoint(r.left + r.width * .08, r.top + r.height * .15) === q(sel); };
    cek('dipencet di pojok kotaknya tetap kena langsung', pojok('#lembar [name=kartu-dari][value=a1]') && pojok('#lembar [name=dari][value=tunai2]'));
    jari('#lembar [name=dari][value=tunai2]'); cek('banknya dipilih, daftarnya nutup', sama(lihat('dari'), ['Dompet Dua', 'Tunai', 'BCA,OCBC,Tunai', false]));
    klik('#lembar [name=kartu-dari][value=a1]'); klik('#lembar [name=kartu-dari][value=a2]'); cek('lewat keyboard, daftarnya gak kebuka sendiri', !lihat('dari')[3]); pilih('dari', 'tunai2');
    isi('rp', '25000'); pilih('kategori', 'Makan'); cek('saldo siapa yang berubah ada namanya', /Saldo Tunai Dua jadi ?−Rp25\.000/.test(teks('.rincian')) && /^Saldo Tunai Dua bakal minus/.test(teks('#lembar .awas')));
    simpan(); cek('nama bank sama, yang berubah cuma dompet yang dipilih', await tunggu(() => teks('.uang.emas .besar') === 'Rp9.545.000') && teks('.uang.biru .besar') === 'Rp3.100.000');
    klik('#menu [data-layar=riwayat]'); klik('.saring [data-id=bca2]'); cek('nama bank yang kembar ditulis sama nama orangnya, yang gak kembar tetap pendek', sama(qa('.saring button').map(teks), ['Semua', 'BCA Satu', 'Tunai Satu', 'BCA Dua', 'OCBC', 'Tunai Dua']) && /Belum ada transaksi BCA Dua di /.test(teks('#isi'))); klik('#menu [data-layar=beranda]');
    klik('#menu .catat'); cek('dibuka lagi, yang terakhir dipakai kepilih duluan', sama(lihat('dari').slice(0, 2), ['Dompet Dua', 'Tunai']));
    pilih('jenis', 'pindah'); klik('#lembar [name=kartu-dari][value=a1]'); klik('#lembar [name=kartu-ke][value=a2]'); isi('rp', '100000');
    cek('pindah antar dompet dengan nama bank yang sama', /Saldo BCA Satu jadi ?Rp2\.550\.000 ?Saldo BCA Dua jadi ?Rp100\.000/.test(teks('.rincian')));
    simpan(); await tunggu(() => tutup() && /Rp100\.000/.test(teks(baris('Pindah saldo')))); klik('#menu [data-layar=riwayat]');
    const tempatnya = baris('Pindah saldo').querySelector('.sub'); cek('pindahnya kebaca jelas di Riwayat, gak kepotong', /^BCA Satu ke BCA Dua, /.test(teks(tempatnya)) && tempatnya.scrollWidth <= tempatnya.clientWidth);
    klik(baris('Pindah saldo')); cek('transaksi lama dibuka, dompetnya sesuai', sama([lihat('dari'), lihat('ke')].map(x => x.slice(0, 2)), [['Dompet Satu', 'BCA'], ['Dompet Dua', 'BCA']]));
    klik('[data-aksi=tanyaHapus]'); cek('hapus, saldo siapa yang balik ada namanya', /Saldo BCA Satu jadi Rp2\.650\.000\. Saldo BCA Dua jadi Rp0\./.test(teks('#lembar')));

    await buka({akun: 'satu'}); klik('#menu .catat'); jari('#lembar [name=kartu-dari][value=a2]'); cek('isi dompetnya cuma satu, langsung kepilih', sama(lihat('dari'), ['Dompet Dua', 'OCBC', 'OCBC', false]));
    pilih('jenis', 'pindah'); jari('#lembar [name=kartu-ke][value=a2]'); cek('gak ada bank lain buat tujuannya: dikasih tau, pilihannya tetap', /^Belum ada bank atau tunai yang bisa dipilih di Dompet Dua\./.test(teks('#lembar .awas')) && sama(lihat('ke').slice(0, 2), ['Dompet Satu', 'BCA']));
    klik('#lembar [data-aksi=tutup]'); await tunggu(() => !q('#isi').inert); klik(baris('Transport')); pilih('jenis', 'masuk'); const belum = lihat('ke'); simpan();
    cek('belum ada yang kepilih', sama(belum, ['', 'Pilih dompet', '', false]) && teks('#lembar .awas') === 'Pilih dompetnya dulu.');
    klik('#lembar [data-aksi=tutup]'); await tunggu(() => !q('#isi').inert); klik('#menu [data-layar=trading]'); klik('#isi [data-jenis=payout]'); pilih('ke', ''); const tanpa = lihat('ke'); klik('#lembar [name=kartu-ke][value=a2]');
    cek('"Jangan ubah saldo" gak nyalain dompet mana pun, dan bisa balik', sama([tanpa, lihat('ke')], [['', 'Jangan ubah saldo', 'Jangan ubah saldo', false], ['Dompet Dua', 'OCBC', 'OCBC,Jangan ubah saldo', false]]));
  },

  async isian() {
    await buka({akun: 'satu'}); klik('#menu .catat'); simpan(); cek('nominal kosong', teks('#lembar .awas') === 'Isi nominalnya dulu.');
    isi('rp', '1.650.000,00'); cek('tempelan dari m-banking', q('#lembar [name=rp]').value === '1.650.000');
    const e = q('#lembar [name=rp]'); e.value = '1.50.000'; e.setSelectionRange(2, 2); e.dispatchEvent(new w.Event('input', {bubbles: true}));
    cek('ngedit di tengah angka, kursor gak loncat', e.value === '150.000' && e.selectionStart === 1);
    isi('rp', '600000'); pilih('dari', 'tunai'); cek('saldo sesudahnya dan peringatan minus', /Saldo Tunai jadi ?−Rp150\.000/.test(teks('.rincian')) && /minus/.test(teks('#lembar .awas')));
    isi('rp', '25000'); simpan(); cek('tanpa kategori', teks('#lembar .awas') === 'Pilih kategorinya dulu.');
    pilih('kategori', 'Makan'); isi('tgl', '2026-12-24'); simpan(); cek('tanggal besok, dan belum ada yang kekirim', teks('#lembar .awas') === 'Tanggalnya paling lambat hari ini.' && (await server({})).kirim === 0);

    isi('tgl', '2026-12-23'); await server({mode: 'putus'}); simpan();
    cek('gagal nyimpan, isian tetap', await tunggu(gagalTapiUtuh) && q('#lembar [name=rp]').value === '25.000');
    await server({mode: 'catat-lalu-putus'}); simpan(); await tunggu(gagalTapiUtuh); isi('rp', '30000'); await server({mode: 'normal'}); simpan(); await tunggu(tutup);
    cek('kesimpan tapi balasannya putus: satu catatan, isi terakhir', sama((await server({})).data.transaksi.slice(9).map(x => x.rp), [30000]));
    await server({mode: 'lambat'}); klik('#menu .catat'); cek('dompet terakhir dipakai kepilih duluan', q('#lembar [name=dari]:checked').value === 'tunai');
    isi('rp', '1000'); pilih('kategori', 'Makan'); simpan(); cek('isiannya mati selama nyimpan', q('#lembar .badan').inert); simpan(); await tunggu(tutup); cek('Simpan dua kali cepat', (await server({})).kirim === 1);
  },

  async ditutup() {
    await buka({akun: 'satu'}); await server({mode: 'catat-lalu-putus'}); klik('#menu .catat'); isi('rp', '100000'); pilih('kategori', 'Makan'); simpan(); await tunggu(gagalTapiUtuh); await server({mode: 'normal'}); klik('#lembar [data-aksi=tutup]');
    cek('gagal nyimpan terus ditutup, ternyata udah kesimpan', await tunggu(() => teks('.uang.biru .besar') === 'Rp3.000.000'));
    await server({mode: 'lambat'}); klik('#menu .catat'); isi('rp', '7000'); pilih('kategori', 'Makan'); simpan(); klik('#lembar [data-aksi=tutup]'); klik('.ubin[data-kategori=Hiburan]'); isi('rp', '1234');
    cek('ditutup waktu masih nyimpan: tetap kesimpan, form berikutnya gak keganggu', await tunggu(() => teks('.uang.biru .besar') === 'Rp2.993.000') && !tutup() && q('#lembar [name=rp]').value === '1.234');
    await buka({akun: 'satu'}); await server({mode: 'lambat-putus'}); klik('#menu .catat'); isi('rp', '25000'); pilih('kategori', 'Makan'); simpan(); klik('#lembar [data-aksi=tutup]'); const nutup = tutup();
    cek('ditutup waktu masih nyimpan terus gagal: formnya nongol lagi, isian tetap', nutup && await tunggu(() => !tutup() && gagalTapiUtuh()) && q('#lembar [name=rp]').value === '25.000' && !q('#lembar').inert && q('#isi').inert);
    simpan(); klik('#lembar [data-aksi=tutup]'); klik('.ubin[data-kategori=Hiburan]'); const belum = () => /^Rp25\.000 belum kesimpan\. Gak nyambung/.test(teks('#pesan'));
    cek('udah keganti form lain: dikasih tau mana yang belum kesimpan', await tunggu(belum) && !tutup() && q('#lembar [name=kategori]:checked').value === 'Hiburan'); await tidur(300); cek('pesannya gak langsung ketimpa', belum());

    // balasannya putus, dan sinyalnya masih mati waktu formnya ditutup
    const tanpaBalasan = async () => {
      await buka({akun: 'satu'}); await server({mode: 'catat-lalu-putus'}); klik('#menu .catat'); isi('rp', '25000'); pilih('kategori', 'Makan'); simpan(); await tunggu(gagalTapiUtuh);
      await server({mode: 'putus'}); klik('#lembar [data-aksi=tutup]');
    };
    await tanpaBalasan(); await tidur(200); await server({mode: 'normal'}); w.dispatchEvent(new w.Event('online'));
    cek('sinyalnya balik, dikasih tau yang tadi ternyata udah kesimpan', await tunggu(() => teks('#pesan') === 'Catatan yang tadi ternyata udah kesimpan.') && teks('.uang.biru .besar') === 'Rp3.075.000');
    await tanpaBalasan(); klik('#menu .catat'); isi('rp', '25000'); pilih('kategori', 'Makan'); simpan(); await tunggu(gagalTapiUtuh); await server({mode: 'normal'}); simpan();
    cek('dicatat ulang padahal yang tadi udah kesimpan, dikasih tau dulu', await tunggu(() => /udah kesimpan/.test(teks('#lembar .awas'))) && (await server({})).data.transaksi.length === 10);
    cek('pesan melayang gak nutupin peringatan di form', !q('#pesan').classList.contains('muncul'));
    simpan(); cek('memang beda, tetap bisa disimpan', await tunggu(tutup) && (await server({})).data.transaksi.length === 11);

    const tambahan = contoh(); tambahan.transaksi.push({...tambahan.transaksi[5], id: 'baru', rp: 100000});
    await buka({akun: 'satu'}); klik('#menu .catat'); isi('rp', '25000'); pilih('kategori', 'Makan'); await server({data: tambahan}); balik();
    cek('balik dari aplikasi lain, isian tetap', await tunggu(() => teks('#isi .uang.emas .besar') === 'Rp9.670.000') && q('#lembar [name=rp]').value === '25.000' && q('#lembar [name=kategori]:checked').value === 'Makan');
    q('#lembar [name=rp]').focus(); F.style.height = '340px';
    cek('keyboard kebuka, nominal dan Simpan kelihatan', await tunggu(() => bawah('#lembar .utama') <= 340 && atas('#lembar .nominal') >= atas('#lembar .badan') - 1 && bawah('#lembar .nominal') <= atas('#lembar .kaki') + 1)); F.style.height = '640px';
  },

  async ubah() {
    await buka({akun: 'satu'}); klik(baris('Transport')); isi('rp', '75000'); simpan(); cek('ubah, saldo ikut', await tunggu(() => teks('.uang.biru .besar') === 'Rp3.075.000'));
    klik(baris('Transport')); klik('[data-aksi=tanyaHapus]'); cek('hapus ditanya dulu', teks('#judul') === 'Hapus Transport?'); klik('#lembar .bahaya'); cek('hapus, saldo ikut', await tunggu(() => teks('.uang.biru .besar') === 'Rp3.150.000'));
    const dibenerin = contoh(); dibenerin.transaksi.find(x => x.kategori === 'Transport').rp = 85000;
    await buka({akun: 'satu'}); klik(baris('Transport')); await server({data: dibenerin}); isi('catatan', 'Ojek'); simpan();
    cek('nominalnya baru dibenerin HP lain, nambah catatan gak ngebalikin', await tunggu(() => /Ojek ?−Rp85\.000/.test(teks('#isi'))));
    klik(baris('Ojek')); simpan(); cek('disimpan tanpa ada yang diubah', await tunggu(() => tutup() && teks('#pesan') === 'Perubahan disimpan'));
    await buka({akun: 'satu'}); klik(baris('Transport')); isi('rp', '75000'); await server({mode: 'catat-lalu-putus'}); simpan(); await tunggu(gagalTapiUtuh); await server({mode: 'normal'}); isi('rp', '50000'); simpan();
    cek('balasannya putus terus dibalikin ke semula, tetap kekirim', await tunggu(tutup) && (await server({})).data.transaksi.find(x => x.kategori === 'Transport').rp === 50000);
    const tanpa = contoh(); tanpa.transaksi = tanpa.transaksi.filter(x => x.jenis !== 'pindah');
    await buka({akun: 'satu'}); klik(baris('Pindah saldo')); isi('rp', '1000'); await server({data: tanpa}); simpan();
    cek('udah dihapus dari HP lain', await tunggu(() => teks('#lembar .awas') === 'Transaksinya udah dihapus dari HP lain.'));
    await buka({akun: 'satu'}); klik(baris('Pindah saldo')); await server({data: tanpa}); balik(); await tunggu(() => !baris('Pindah saldo')); klik('[data-aksi=tanyaHapus]');
    cek('mau dihapus, ternyata udah dihapus duluan', tutup() && teks('#pesan') === 'Transaksinya udah dihapus dari HP lain.');
    await buka({akun: 'satu'}); klik('.uang.biru'); klik('[data-aksi=atur][data-id=tunai]'); klik('[data-aksi=hapusDompet]'); klik('[data-aksi=pindahin]');
    cek('pindahin sisa saldo', q('#lembar [name=dari]:checked').value === 'tunai' && q('#lembar [name=rp]').value === '450.000');
    await buka({akun: 'satu', data: awal()}); klik(baris('Saldo awal')); isi('rp', '6000000'); simpan(); cek('ubah saldo awal', await tunggu(() => teks('.uang.emas .besar') === 'Rp6.000.000'));
  },

  async trading() {
    await buka({akun: 'satu', data: sebelumTrading()}); klik('#menu [data-layar=trading]');  // lanjutan PRD bagian 5
    cek('masih kosong', teks('.uang.trading .besar') === 'Rp0' && /Belum ada deposit atau payout/.test(teks('#isi')));
    klik('#isi [data-jenis=deposit]'); isi('rp', '1650000'); isi('usd', '100'); cek('kurs', teks('[data-kurs]') === 'Rp16.500');
    const mulai = performance.now(); klik('#lembar [data-aksi=tutup]'); await tunggu(() => !q('#isi').inert); cek('ketukan kedua gak nyasar ke tombol di bawahnya', performance.now() - mulai > 250);
    await catat('deposit', {rp: '1700000', usd: '100', dari: 'bca'}); cek('langkah 5', sama(await S(), [2650000, 450000, 4500000]) && teks('.uang.trading .besar') === '−Rp1.700.000');
    await catat('payout', {rp: '5070000', usd: '300', ke: 'ocbc'});
    cek('langkah 6', sama(await S(), [2650000, 450000, 9570000]) && teks('.uang.trading .besar') === '+Rp3.370.000' && teks('.adu') === 'Total deposit $100 Rp1.700.000 Total payout $300 Rp5.070.000');
    await catat('payout', {rp: '500000', ke: '', firma: 'Prop A'}); const catatan = qa('#isi [data-aksi=buka]').map(teks);
    cek('"Jangan ubah saldo" dan nama prop firm', sama(await S(), [2650000, 450000, 9570000]) && teks('.uang.trading .besar') === '+Rp3.870.000' && catatan[0] === 'Prop A+Rp500.000 Saldo gak diubah, 23 Des payout');
    cek('tanpa nama prop firm, judulnya jenisnya', catatan[1] === 'Payout+Rp5.070.000 OCBC, 23 Des payout $300' && catatan[2] === 'Deposit−Rp1.700.000 BCA, 23 Des deposit $100');
  },

  async prop() {
    const ke = async data => { await buka({akun: 'satu', data}); klik('#menu [data-layar=trading]'); };
    const daftar = () => qa('#isi [data-aksi=lihatProp]').map(x => teks(x).replace(/ /g, '')), nilai = nama => q(`#lembar [name=${nama}]`).value, galat = () => teks('#lembar .awas');
    const selesai = () => tunggu(() => tutup() && !q('#isi').inert), rinci = () => qa('#lembar dd').map(teks), ubah = id => { klik(`#isi [data-id=${id}]`); klik('#lembar [data-aksi=prop]'); };
    await ke(); cek('daftarnya ringkas: saldo, payout dari catatan, dan target yang kurang', sama(daftar(), ['50KPropA$50.000PayoutRp5.070.000Target$4.000(8%)kurang$4.000', '5KPropB$5.000Belumadapayout']));
    klik('#isi [data-id=p1]'); cek('dipencet, tiap aturannya ada dolar dan persennya', teks('#judul') === 'Prop A' && teks('#lembar .target') === 'Target profit 8% $4.000 Belum ada profit kurang $4.000 lagi' && sama(rinci(), ['$500 1%', '$2.500 5%', '$5.000 10%', '$1.600 40%', 'Rp5.070.000 $300']));
    klik('#lembar [data-aksi=tutup]'); await selesai(); klik('#isi [data-id=p2]'); cek('aturan yang gak ada ditulis strip', !q('#lembar .target') && sama(rinci(), ['–', '$50 1%', '–', '$400 8%', '20%', 'Belum ada']));
    klik('#lembar [data-aksi=prop]'); cek('dicatat sebelum ada isian modal, modalnya keisi dari saldonya', teks('#judul') === 'Ubah Prop B' && nilai('modal') === '5.000' && w.document.activeElement.name === 'saldo'); klik('#lembar [data-aksi=tutup]'); await selesai();
    klik('[data-aksi=mata]'); klik('#isi [data-id=p1]'); cek('saldonya lagi disembunyiin, di rinciannya juga', !/(Rp|\$)\d/.test(teks('#lembar')) && !/50K|\$\d/.test(teks('#isi'))); klik('#lembar [data-aksi=tutup]'); await selesai(); klik('[data-aksi=mata]');

    klik('#isi [data-aksi=prop]'); cek('tambah, risikonya udah keisi 1%', teks('#judul') === 'Tambah prop firm' && nilai('risiko') === '1' && w.document.activeElement.name === 'nama');
    simpan(); const kosong = galat(); isi('nama', 'prop a'); simpan(); const kembar = galat(); isi('nama', '"><img src=x>'); simpan(); const modalnya = galat(); isi('modal', '25,000.50'); isi('saldo', '0'); simpan(); const nol = galat(); isi('saldo', ''); isi('dd_total', '200'); simpan();
    cek('isian yang kurang atau salah dikasih tau, belum ada yang kekirim', sama([kosong, kembar, modalnya, nol, galat()], ['Isi nama prop firm-nya dulu.', 'prop a udah ada di daftar. Pakai nama lain.', 'Isi modal awal akunnya dulu.', 'Isi saldo akunnya dulu.', 'Persennya paling besar 100.']) && (await server({})).kirim === 0);
    isi('dd_total', '5,5'); await server({mode: 'catat-lalu-putus'}); simpan(); await tunggu(gagalTapiUtuh); await server({mode: 'normal'}); simpan();
    cek('balasannya putus terus diulang, tetap satu. Nama aneh tampil apa adanya', await selesai() && await tunggu(() => daftar().length === 3) && daftar()[0] === '25K"><imgsrc=x>$25.000,5Belumadapayout' && !q('#isi .baris img'));
    klik('#isi [data-aksi=lihatProp]'); cek('saldo dikosongin = masih sama kayak modalnya, namanya aman juga di rinciannya', teks('#judul') === '"><img src=x>' && teks('#lembar .uang') === 'Saldo modal awal $25.000,5 $25.000,5' && !q('#lembar img'));

    await ke(); ubah('p1'); cek('dibuka lagi, isinya sama', sama(['nama', 'modal', 'saldo', 'risiko', 'dd_harian', 'dd_total', 'target', 'konsistensi'].map(nilai), ['Prop A', '50.000', '50.000', '1', '5', '10', '8', '40']));
    isi('saldo', '51250'); simpan(); await selesai(); await tunggu(() => /51\.250/.test(daftar()[0])); cek('saldonya naik, targetnya maju', daftar()[0] === '50KPropA$51.250PayoutRp5.070.000+$1.250Target$4.000(8%)kurang$2.750' && q('#isi .batang i').style.width === '31.25%');
    klik('#isi [data-id=p1]'); cek('batasnya tetap dari modal awal, risikonya ikut saldo', /^Target profit 8% \$4\.000 Udah \$1\.250 kurang \$2\.750 lagi$/.test(teks('#lembar .target')) && sama(rinci().slice(0, 3), ['$512,5 1%', '$2.500 5%', '$5.000 10%']));
    klik('#lembar [data-aksi=prop]'); isi('saldo', '54000'); simpan(); await selesai(); cek('targetnya tercapai', await tunggu(() => /Target\$4\.000\(8%\)tercapai$/.test(daftar()[0])) && q('#isi .batang i').className === 'penuh');
    ubah('p1'); isi('saldo', '20000'); isi('risiko', '0.5'); isi('target', ''); simpan(); await selesai(); await tunggu(() => /\$20\.000/.test(daftar()[0])); const target = daftar()[0];
    klik('[data-aksi=lot]'); isi('sl', '25'); cek('saldo dan risikonya diganti, lotnya ikut', target === '50KPropA$20.000PayoutRp5.070.000−$30.000' && teks('#lembar .hasil .uangnya') === '0,40 lot'); klik('#lembar [data-aksi=tutup]'); await selesai();
    klik('#isi [data-jenis=payout]'); cek('nama prop firm-nya tinggal dipilih', sama([...q('#lembar [name=firma]').list.options].map(x => x.value), ['Prop A', 'Prop B'])); klik('#lembar [data-aksi=tutup]'); await selesai();
    await catat('payout', {rp: '1650000', usd: '100', ke: 'bca', firma: 'prop b'}); await catat('payout', {rp: '350000', ke: 'bca', firma: 'Prop B'}); cek('payout baru nambah total payout prop firm-nya', await tunggu(() => /PayoutRp2\.000\.000$/.test(daftar()[1])));
    ubah('p1'); isi('nama', 'Prop Z'); simpan(); const terpakai = galat(); isi('nama', 'PROP A'); simpan(); await selesai();
    cek('nama yang udah kepakai gak bisa lepas dari catatannya', /^Nama Prop A dipakai di 2 catatan/.test(terpakai) && await tunggu(() => /^50KPROPA.*PayoutRp5\.070\.000/.test(daftar()[0])));
    ubah('p1'); klik('[data-aksi=hapusProp]'); cek('hapus ditanya dulu', teks('#judul') === 'Hapus PROP A?' && daftar().length === 2); klik('#lembar .bahaya');
    cek('hilang dari daftar, catatannya tetap ada', await tunggu(() => daftar().length === 1) && qa('#isi [data-aksi=buka]').some(x => /^Prop A.*payout/.test(teks(x))) && (await server({})).data.transaksi.length === 11);

    const tanpa = {...contoh(), prop_firm: []}, hilang = () => tutup() && teks('#pesan') === 'Prop firm-nya udah dihapus dari HP lain.';
    await ke(); klik('#isi [data-id=p1]'); await server({data: tanpa}); balik(); await tunggu(() => !daftar().length); klik('#lembar [data-aksi=prop]'); cek('mau diubah, ternyata udah dihapus dari HP lain', hilang());
    await ke(); ubah('p1'); await server({data: tanpa}); balik(); await tunggu(() => !daftar().length); klik('[data-aksi=hapusProp]'); cek('mau dihapus, ternyata udah dihapus dari HP lain', hilang());
    await selesai(); const ajakan = /Belum ada prop firm/.test(teks('#isi')); klik('[data-aksi=lot]'); const isinya = teks('#lembar'); klik('#lembar .utama'); cek('daftarnya kosong, kalkulatornya ngajak nambah dulu', ajakan && /Tambah/.test(isinya) && teks('#judul') === 'Tambah prop firm');
  },

  async hasil() {
    const selesai = () => tunggu(() => tutup() && !q('#isi').inert), simpanHasil = () => klik('#lembar .kaki button'), galat = () => teks('#lembar .awas');
    const kena = (id, arah) => { klik(`#isi [data-id=${id}]`); klik(`#lembar [data-arah="${arah}"]`); }, akun = async id => { const p = (await server({})).data.prop_firm.find(x => x.id === id); return [p.saldo, p.modal]; };
    await buka({akun: 'satu'}); klik('#menu [data-layar=trading]'); kena('p1', 1); cek('kena TP, tinggal isi dolarnya', teks('#judul') === 'Prop A kena TP' && w.document.activeElement.name === 'usd');
    simpanHasil(); cek('kosong, dikasih tau', galat() === 'Isi dolarnya dulu.' && (await server({})).kirim === 0);
    isi('usd', '1.250,50'); cek('kelihatan dulu bakal jadi berapa', !galat() && teks('#lembar .rincian') === 'Saldo jadi $51.250,5 Profit jadi +$1.250,5 (2,5%) Target profit kurang $2.749,5');
    F.style.height = '300px'; cek('keyboard kebuka, isian dan tombol simpannya tetap kelihatan', await tunggu(() => atas('#lembar [name=usd]') >= 0 && bawah('#lembar [name=usd]') <= atas('#lembar .kaki') && bawah('#lembar .kaki button') <= 300)); F.style.height = '640px';
    await server({mode: 'catat-lalu-putus'}); simpanHasil(); await tunggu(gagalTapiUtuh); await server({mode: 'normal'}); balik(); await tunggu(() => /51\.250,5/.test(teks('#isi .baris'))); simpanHasil();
    cek('balasannya putus terus disimpan lagi, gak kehitung dua kali', await selesai() && sama(await akun('p1'), [51250.5, 50000]) && teks('#pesan') === 'Saldo Prop A udah diganti');
    klik('#isi [data-id=p1]'); cek('profitnya kelihatan di rinciannya, dolar dan persen', teks('#lembar .uang') === 'Saldo modal awal $50.000 $51.250,5 Profit +$1.250,5 (2,5%)' && /^Target profit 8% \$4\.000 Udah \$1\.250,5 kurang/.test(teks('#lembar .target'))); klik('#lembar [data-aksi=tutup]'); await selesai();

    kena('p2', -1); isi('usd', '100'); const jadi = teks('#lembar .rincian'); simpanHasil(); await selesai();
    cek('kena SL di akun yang modalnya belum diisi, modalnya ikut kesimpan', jadi === 'Saldo jadi $4.900 Profit jadi −$100 (2%)' && sama(await akun('p2'), [4900, 5000]) && await tunggu(() => /−\$100/.test(teks('#isi [data-id=p2]'))));
    kena('p2', -1); isi('usd', '4900'); simpanHasil(); cek('rugi yang ngabisin saldo ditolak', galat() === 'Rugi segitu ngabisin saldonya. Kalau akunnya udah mati, hapus dari daftar lewat Ubah.' && sama(await akun('p2'), [4900, 5000])); klik('#lembar [data-aksi=tutup]'); await selesai();
    klik('[data-aksi=mata]'); kena('p1', 1); isi('usd', '10'); cek('saldonya lagi disembunyiin, di isian hasilnya juga', !/\$\d/.test(teks('#lembar .rincian'))); klik('#lembar [data-aksi=tutup]'); await selesai();
    klik('#isi [data-id=p1]'); await server({data: {...contoh(), prop_firm: []}}); balik(); await tunggu(() => !q('#isi [data-id=p1]')); klik('#lembar [data-arah="1"]'); cek('mau diisi, ternyata akunnya udah dihapus dari HP lain', tutup() && teks('#pesan') === 'Prop firm-nya udah dihapus dari HP lain.');
  },

  async lot() {
    await buka({akun: 'satu'}); klik('#menu [data-layar=trading]'); klik('[data-aksi=lot]');
    // [keterangan, lot tiap prop firm, rugi tiap prop firm]
    const hasil = () => [teks('#lembar .hasil p'), ...['.uangnya', '.kanan'].map(sel => qa('#lembar .hasil ' + sel).map(teks).join())], butuhKurs = () => !q('#lembar [name=kurs]').closest('label').hidden, nilai = nama => q(`#lembar [name=${nama}]`).value;
    const tadi = atas('#lembar [name=sl]'); cek('tinggal isi stop loss', sama(hasil(), ['Isi stop loss-nya, lotnya langsung keluar.', '–,–', ',']) && nilai('pair') === 'XAUUSD' && !butuhKurs() && /1 pip = 0,1\)/.test(teks('#lembar')) && w.document.activeElement.name === 'sl');
    isi('sl', '50'); cek('lot emas tiap prop firm', sama(hasil(), ['Stop loss 50 pip, harga gerak 5.', '1,00 lot,0,10 lot', 'rugi $500,rugi $50']) && !q('#lembar .hasil .awas'));
    cek('isiannya gak loncat waktu lotnya keluar', atas('#lembar [name=sl]') === tadi);
    isi('sl', '600'); cek('akunnya kekecilan buat stop loss segitu', sama(hasil().slice(1), ['0,08 lot,–', 'rugi $480,']) && sama(qa('#lembar .hasil .awas').map(teks), ['Lot paling kecil (0,01) aja udah rugi $60, lewat dari risiko 1%.'])); isi('sl', '50');
    isi('pair', 'GBPJPY'); cek('pair yang ujungnya bukan USD minta harga dolarnya', sama(hasil().slice(0, 2), ['Isi harga USDJPY sekarang, misalnya 156,25.', '–,–']) && butuhKurs() && /1 pip = 0,01\)/.test(teks('#lembar')));
    isi('kurs', '156.250'); cek('lot GBPJPY', sama(hasil(), ['Stop loss 50 pip, harga gerak 0,5.', '1,56 lot,0,15 lot', 'rugi $499,2,rugi $48']));
    isi('pair', 'USDCAD'); isi('kurs', '1,25'); const cad = hasil()[1]; isi('pair', 'USDCHF'); cek('ganti pair, harga pair yang tadi gak kepakai', cad === '1,25 lot,0,12 lot' && !nilai('kurs') && hasil()[0] === 'Isi harga USDCHF sekarang, misalnya 0,81.');
    isi('pair', 'EURUSD'); klik('#lembar [data-aksi=tutup]'); await tunggu(() => !q('#isi').inert); klik('[data-aksi=lot]'); cek('pair-nya diingat, stop loss sama harganya gak', nilai('pair') === 'EURUSD' && !nilai('sl') && !nilai('kurs'));
    F.style.height = '300px'; isi('sl', '20'); cek('keyboard kebuka, isian sama lot pertama tetap kelihatan', await tunggu(() => atas('#lembar [name=sl]') >= 0 && bawah('#lembar .hasil .uangnya') <= 300)); F.style.height = '640px';
    cek('gak ada yang kekirim ke database', (await server({})).kirim === 0);

    const mepet = contoh(); Object.assign(mepet.prop_firm[0], {dd_harian: 1}); await buka({akun: 'satu', data: mepet}); klik('#menu [data-layar=trading]'); klik('[data-aksi=mata]'); klik('[data-aksi=lot]'); isi('sl', '50');
    cek('risikonya udah nyampe batas DD, dikasih tau', sama(qa('#lembar .hasil .awas').map(teks), ['Sekali kena stop loss udah nyampe batas DD akun ini.']) && hasil()[1] === '1,00 lot,0,10 lot');
    cek('saldonya lagi disembunyiin, di kalkulator juga', !/\$\d/.test(teks('#lembar')));
    isi('sl', '600'); cek('lotnya dibuletin ke bawah sampai ruginya di bawah batas DD, gak dibilang nyampe', hasil()[1] === '0,08 lot,–' && !/batas DD/.test(teks('#lembar')));
    const naik = contoh(); Object.assign(naik.prop_firm[0], {saldo: 60000, dd_harian: 1.1}); await buka({akun: 'satu', data: naik}); klik('#menu [data-layar=trading]'); klik('[data-aksi=lot]'); isi('sl', '50');
    cek('batas DD-nya dari modal awal, bukan dari saldo yang udah naik', hasil()[2] === 'rugi $600,rugi $50' && qa('#lembar .hasil .awas').length === 1);
  },

  async tarik() {
    await buka({akun: 'satu'}); const tambahan = contoh(); tambahan.transaksi.push({...tambahan.transaksi[5], id: 'baru', rp: 100000}); await server({data: tambahan});
    const jari = (jenis, ...titik) => q('#isi').firstElementChild.dispatchEvent(new w.TouchEvent(jenis, {bubbles: true, touches: titik.map(([x, y], i) => new w.Touch({identifier: i, target: q('#isi'), clientX: x, clientY: y}))}));
    // geser satu jari sejauh x ke samping dan y ke bawah, terus dilepas. Hasilnya: lagi nyegarin atau gak
    const geser = (x, y, akhir = 'touchend') => { jari('touchstart', [180, 200]); for (const n of [.25, .5, .75, 1]) jari('touchmove', [180 + x * n, 200 + y * n]); jari(akhir); return q('#tarik').classList.contains('jalan'); };
    const diam = () => q('#tarik').style.getPropertyValue('--tarik') === '0';
    cek('ditarik sedikit, gak jadi', !geser(0, 60) && diam());
    cek('digeser ke samping atau ke atas, gak kehitung', !geser(200, 150) && !geser(0, -200) && diam());
    cek('dibatalin HP-nya, gak jadi', !geser(0, 200, 'touchcancel') && diam());
    jari('touchstart', [100, 200]); jari('touchmove', [100, 380]); jari('touchstart', [100, 380], [200, 380]); jari('touchmove', [100, 400], [200, 400]); jari('touchend'); cek('dua jari, gak kehitung', !q('#tarik').classList.contains('jalan') && diam());
    q('#isi').scrollTop = 80; cek('lagi digeser di tengah halaman, gak kehitung', !geser(0, 200) && teks('.saldo-angka .besar') === 'Rp12.670.000'); q('#isi').scrollTop = 0;
    cek('ditarik dari paling atas, nyegarin', geser(0, 200) && await tunggu(() => teks('.saldo-angka .besar') === 'Rp12.770.000') && await tunggu(() => !q('#tarik').classList.contains('jalan') && diam()));
    klik('#menu [data-layar=riwayat]'); await server({mode: 'putus'}); cek('sinyal putus, dikasih tau', geser(0, 200) && await tunggu(() => teks('#pesan') === 'Gak nyambung. Ini data terakhir.') && await tunggu(diam));
    await server({mode: 'normal'}); cek('bisa ditarik lagi', geser(0, 200));
  },

  async riwayat() {
    await buka({akun: 'satu'}); klik('.bulan-ini');
    cek('Desember', teks('.bulan .besar') === 'Rp200.000' && /Masuk Rp1\.000\.000/.test(teks('.bulan')) && sama(qa('.kat li small').map(teks), ['Rp150.000', 'Rp50.000']) && sama(qa('.persen').map(teks), ['75%', '25%']));
    cek('saringan dikelompokin per orang', sama(qa('.saring button').map(teks), ['Semua', 'BCA', 'Tunai', 'OCBC']));
    cek('dicatat siapa', /Tunai, 1 Des ?dicatat Dua/.test(teks(baris('Transport'))));
    klik('[data-arah="-1"]'); cek('November cuma saldo awal', qa('#isi .baris').length === 3 && teks('.bulan .besar') === 'Rp0' && q('[data-arah="-1"]').disabled); klik('[data-arah="1"]'); cek('bulan depan mati', q('[data-arah="1"]').disabled);
    klik('.saring [data-id=tunai]'); cek('saring per dompet', qa('#isi .baris').length === 1 && teks('.bulan .besar') === 'Rp50.000');
    klik('.saring [data-id=ocbc]'); cek('pindah saldo keitung masuk di dompet tujuannya', /\+Rp500\.000/.test(teks(baris('Pindah saldo')))); klik('.saring [data-id=tunai]');
    const hilang = contoh(); hilang.dompet[1].dihapus = '2026-12-23T03:00:00Z'; hilang.transaksi.push({...hilang.transaksi[4], id: 'nol', jenis: 'koreksi', kategori: null, rp: 450000});
    await server({data: hilang}); balik(); cek('dompet yang disaring dihapus, balik ke Semua', await tunggu(() => q('.saring [data-id=""]').getAttribute('aria-pressed') === 'true'));
    klik(baris('Transport')); cek('dompet terhapus cuma bisa dilihat', !q('#lembar form') && /cuma bisa dilihat/.test(teks('#lembar'))); klik('#lembar [data-aksi=tutup]'); await tunggu(() => !q('#isi').inert);
    klik('#menu [data-layar=trading]'); klik('[data-aksi=mata]'); const bocor = () => /(Rp|\$)\d/.test(teks('#isi')), a = bocor(); klik('#menu [data-layar=riwayat]'); cek('mata nyembunyiin semua angka', !a && !bocor());

    const banyak = contoh(); for (let i = 0; i < 9; i++) banyak.dompet.push({id: 'd' + i, pemilik: 'a1', nama: 'Zona ' + i, dihapus: null});
    await buka({akun: 'satu', data: banyak}); klik('#menu [data-layar=riwayat]'); q('.saring').scrollLeft = 300; klik('.saring [data-id=d4]');
    cek('geseran saringan gak balik ke awal', q('.saring').scrollLeft === 300 && /Belum ada transaksi Zona 4 di Des 2026/.test(teks('#isi')));
    klik('#menu [data-layar=beranda]'); klik('#menu [data-layar=riwayat]'); cek('dibuka lagi, saringannya balik ke Semua', q('.saring [data-id=""]').getAttribute('aria-pressed') === 'true');
  },

  async kembali() {
    // langkah yang dibuang aplikasinya baru beres waktu popstate, jadi ditungguin dulu sebelum mencet kembali
    const sampaiBeres = async kerja => { const beres = new Promise(r => w.addEventListener('popstate', r, {once: true})); kerja(); await beres; };
    const keluarAplikasi = async () => { await tunggu(() => !w.history.state); w.history.back(); return tunggu(() => !q('#isi')); };
    await buka({akun: 'satu'}); klik('#menu [data-layar=trading]'); klik('#isi [data-jenis=deposit]');
    w.history.back(); cek('tombol kembali nutup form dulu', await tunggu(tutup) && teks('.atas h1') === 'Dompet Trading');
    w.history.back(); cek('terus balik ke Beranda', await tunggu(() => q('.saldo-angka')));
    await sampaiBeres(() => { klik('#menu .catat'); klik('#lembar [data-aksi=tutup]'); klik('#menu [data-layar=riwayat]'); });
    await sampaiBeres(() => { klik('#menu .catat'); klik('#lembar [data-aksi=tutup]'); klik('#menu .catat'); });
    w.history.back(); cek('buka tutup cepat, tombol kembali tetap nutup form', await tunggu(tutup) && teks('.atas h1') === 'Riwayat');
    klik('#menu [data-layar=beranda]'); cek('di Beranda sekali kembali langsung keluar aplikasi', await keluarAplikasi());

    await buka({akun: 'satu'}); klik('#menu [data-layar=trading]'); klik('#isi [data-jenis=deposit]'); await tidur(100);
    await new Promise(selesai => { F.onload = selesai; w.location.reload(); }); await tunggu(() => q('.saldo-angka'));
    cek('dimuat ulang waktu form kebuka, sekali kembali tetap keluar aplikasi', await keluarAplikasi());
  },

  async profil() {
    await buka({akun: 'satu'}); const warna = () => q('meta[name=theme-color]').content, a = warna();
    klik('#menu [data-layar=profil]'); cek('nama akun', /^S ?Satu/.test(teks('.akun'))); cek('warna status bar ikut halaman', a === '#0B5987' && warna() === '#EEEFF3');

    // tawaran pasang dari browsernya ditiru, soalnya di dalam iframe gak pernah muncul
    let nawarin = 0; const pasang = () => klik('[data-aksi=pasang]'), tutupLagi = () => klik('#lembar [data-aksi=tutup]');
    const tawar = prompt => { const e = Object.assign(new w.Event('beforeinstallprompt', {cancelable: true}), {prompt}); w.dispatchEvent(e); return e.defaultPrevented; };
    const ditahan = tawar(async () => { nawarin++; }); pasang(); cek('Download aplikasi munculin tawaran pasang dari HP-nya', ditahan && nawarin === 1 && tutup());
    pasang(); cek('tawarannya cuma sekali pakai, sesudah itu ditunjukin caranya di Chrome', nawarin === 1 && teks('#judul') === 'Download aplikasi' && /titik tiga.*Instal/.test(teks('#lembar'))); tutupLagi();
    tawar(async () => { throw Error('gagal'); }); pasang(); cek('tawarannya gagal muncul, caranya tetap ditunjukin', await tunggu(() => !tutup())); tutupLagi();
    w.navigator.standalone = false; pasang(); cek('di iPhone lewat Bagikan, terus masuk sekali lagi', /Bagikan.*Tambah ke Layar Utama.*masuk sekali lagi/.test(teks('#lembar'))); tutupLagi();

    let berkas, nama, dibagi; w.URL.createObjectURL = b => (berkas = b, '#'); w.HTMLAnchorElement.prototype.click = function () { nama = this.download; };  // biar gak beneran ngunduh
    klik('[data-aksi=unduh]'); cek('salinan data', nama === 'dompetkita-2026-12-23.csv' && (await berkas.text()).split('\r\n').length === 10);
    w.matchMedia = () => ({matches: true}); w.navigator.canShare = () => true; w.navigator.share = async x => { dibagi = x.files[0].name; };
    klik('[data-aksi=unduh]'); cek('di HP salinannya lewat menu bagikan', dibagi === 'dompetkita-2026-12-23.csv');
    klik('#menu [data-layar=profil]'); cek('di aplikasi yang udah kepasang, tombol download-nya gak ada', q('[data-aksi=unduh]') && !q('[data-aksi=pasang]'));

    klik('[data-aksi=tanyaKeluar]'); cek('keluar ditanya dulu', teks('#judul') === 'Keluar dari DompetKita?');
    await server({mode: 'lambat'}); let nongol = false; new w.MutationObserver(() => { nongol ||= !q('#menu').hidden; }).observe(q('#menu'), {attributes: true});
    balik(); klik('#lembar .bahaya'); balik();  // disegarin dulu, jadi pas keluar masih ada data di jalan
    cek('keluar', await tunggu(() => q('#masuk')) && !nongol && tutup() && q('#menu').hidden && !adaSesi() && warna() === '#0B5987' && !teks('#pesan'));
    cek('HP lain tetap masuk', (await server({})).keluarDari === 'local');

    await buka({akun: 'satu', lekas: true}); klik('#menu [data-layar=profil]'); klik('[data-aksi=tanyaKeluar]'); majuJam(2); await server({mode: 'putus'}); klik('#lembar .bahaya');
    cek('keluar tanpa internet, sesinya tetap kehapus', await tunggu(() => q('#masuk')) && !adaSesi());
    await server({mode: 'normal'}); isiMasuk('dua@contoh.test', PASSWORD); await tunggu(() => !q('#menu').hidden); await tidur(1000);
    cek('langsung masuk lagi, sesi barunya gak ikut kehapus', adaSesi());

    const m = await (await fetch('/manifest.webmanifest')).json(), ukuran = await Promise.all([...m.icons.map(i => i.src), 'ikon/180.png'].map(async s => { const g = new Image(); g.src = '/' + s; await g.decode(); return g.naturalWidth; }));
    cek('ikon dan manifest', m.start_url === './' && m.display === 'standalone' && sama(ukuran, [192, 512, 180]) && sama(['manifest', 'icon', 'apple-touch-icon'].map(r => q(`link[rel=${r}]`)?.getAttribute('href')), ['manifest.webmanifest', 'ikon/192.png', 'ikon/180.png']));
  },
};

// alur.html?masuk cuma ngejalanin bagian itu, tanpa apa-apa semuanya
for (const bagian of location.search ? [location.search.slice(1)] : Object.keys(tes)) {
  try { await tes[bagian](); } catch (e) { hasil.push({nama: `${bagian} selesai sampai akhir`, lolos: false, info: `${e.stack}\nlembar: ${teks('#lembar').slice(0, 300)}\nisi: ${teks('#isi').slice(0, 400)}`}); }
}
await fetch('/tes/hasil', {method: 'POST', body: JSON.stringify(hasil)});
