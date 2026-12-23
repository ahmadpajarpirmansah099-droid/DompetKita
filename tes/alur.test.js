// Ngejalanin tes/alur.js di satu Edge tanpa jendela. Tiap bagian dapat jendela dan server sendiri dan jalannya bareng, biar cepat tapi hemat memori.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
// BAGIAN=dompet,catat npm test cuma ngejalanin bagian itu
const BAGIAN = process.env.BAGIAN?.split(',') ?? [...readFileSync(join(import.meta.dirname, 'alur.js'), 'utf8').matchAll(/^  async (\w+)\(\) \{/gm)].map(m => m[1]);

test('alur di layar 360 x 640', async t => {
  // alamat impornya beda-beda, jadi tiap bagian dapat modul baru dan datanya gak kecampur
  const server = await Promise.all(BAGIAN.map(async nama => (await import('./server.js?' + nama)).jalankan(0)));
  const pembuka = `<script>for (const a of ${JSON.stringify(server.map((s, i) => `${s.alamat}/tes/alur.html?${BAGIAN[i]}`))}) open(a, '_blank', 'popup,width=400,height=700')</script>`;
  const profil = mkdtempSync(join(tmpdir(), 'dompetkita-'));
  const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--disable-gpu', '--force-prefers-reduced-motion', '--disable-popup-blocking',
    '--user-data-dir=' + profil, 'data:text/html,' + encodeURIComponent(pembuka)], {stdio: 'ignore'});
  const mati = new Promise(r => edge.once('exit', r));
  const habis = new Promise(r => setTimeout(r, 60000, [{nama: 'selesai dalam semenit', lolos: false, info: ''}]).unref());
  const hasil = await Promise.all(server.map(s => Promise.race([s.hasil, habis])));
  spawnSync('taskkill', ['/pid', String(edge.pid), '/t', '/f']);
  await mati;
  server.forEach(s => s.tutup());
  rmSync(profil, {recursive: true, force: true, maxRetries: 10, retryDelay: 200});

  for (const [i, bagian] of BAGIAN.entries()) await t.test(bagian, async t => {
    assert.ok(hasil[i].length);
    for (const {nama, lolos, info} of hasil[i]) await t.test(nama, () => assert.ok(lolos, info));
  });
});
