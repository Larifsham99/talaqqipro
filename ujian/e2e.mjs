// Aliran penuh dalam Chromium. Gemini dipalsukan; mic ialah bunyi ujian Chromium.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const akar = new URL('..', import.meta.url).pathname, gambar = process.env.GAMBAR;
const JENIS = { js: 'text/javascript', css: 'text/css', html: 'text/html', json: 'application/json', svg: 'image/svg+xml', webmanifest: 'application/manifest+json' };
const srv = createServer((q, r) => {
  const f = akar + (q.url.split('?')[0].slice(1) || 'index.html');
  if (!existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': JENIS[f.split('.').pop()] || 'application/octet-stream' }); r.end(readFileSync(f));
}).listen(0);
const url = `http://localhost:${srv.address().port}/`;
const br = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, permissions: ['microphone', 'clipboard-read', 'clipboard-write'] });
const p = await ctx.newPage();
const ralat = []; p.on('pageerror', (e) => ralat.push(e.message)); p.on('console', (m) => m.type() === 'error' && ralat.push(m.text()));
const panggilan = []; let gagalKuat = false, putus = false;
await ctx.route('https://generativelanguage.googleapis.com/**', async (r) => {
  const u = r.request().url();
  if (putus) return r.abort();
  if (!r.request().postData()) return r.fulfill({ json: { models: ['gemini-9.0-flash', 'gemini-9.0-flash-lite', 'gemini-8.0-flash', 'gemini-9.0-pro'].map((n) => ({ name: 'models/' + n, supportedGenerationMethods: ['generateContent'] })) } });
  const b = JSON.parse(r.request().postData()), teks = b.contents[0].parts.at(-1).text, lite = u.includes('lite');
  panggilan.push({ u, b });
  if (gagalKuat && u.includes('9.0-flash:')) return r.fulfill({ status: 429, json: { error: { message: 'quota', details: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] } } });
  let d;
  if (teks.startsWith('Ilmu:')) d = { tajuk: 'Wuduk', ringkasan: 'Kelas ini membincangkan wuduk dan orang yang berhadas.', point: [{ teks: 'Orang yang berhadas kecil tidak sah solat.', baris: 0 }, { teks: 'point reka', baris: 99 }], isi: [{ teks: 'Orang yang berhadas kecil tidak sah solat.', baris: 0 }, { teks: 'reka', baris: 99 }], istilah: [{ istilah: 'Hadas', makna: 'keadaan yang menghalang sah solat', baris: 0 }], dalil: [{ jenis: 'quran', teks: 'إذا قمتم إلى الصلاة فاغسلوا وجوهكم وأيديكم إلى المرافق', maksud: '', baris: 1 }, { jenis: 'hadis', teks: 'هذا نص لم يذكر أبدا', maksud: '', baris: 1 }], soal_jawab: [], amalan: [] };
  else d = { baris: [
    { mula: '00:01', teks: lite ? 'Orang yang berhadis kecil tidak sah solat.' : 'Orang yang berhadas kecil tidak sah solat.', jenis: 'biasa', ragu: [] },
    { mula: '00:08', teks: 'إذا قمتم إلى الصلاة فاغسلوا وجوهكم وأيديكم إلى المرافق', jenis: 'quran', ragu: [] }] };
  return r.fulfill({ json: { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(d) }] } }] } });
});
const ambil = async (n) => { if (gambar) await p.screenshot({ path: `${gambar}/${n}.png` }); };
const klik = (n) => p.getByRole('button', { name: n, exact: true }).click();
try {
  await p.goto(url + '#/tetapan');
  await p.getByLabel('Kunci', { exact: true }).fill('kunci-palsu'); await klik('Simpan dan uji');
  await p.getByText('Enjin live: gemini-9.0-flash-lite').waitFor();
  await p.goto(url + '#/baru');
  await p.getByLabel('Kitab').fill("Matla' al-Badrain"); await p.getByLabel('Bab').fill('Bab wuduk'); await p.getByLabel('Guru').fill('Ustaz Ahmad');
  for (const i of ['Fiqh', 'Faraid']) await p.getByRole('checkbox', { name: i, exact: true }).check(); assert.match(await p.locator('#istilah').inputValue(), /akdariyyah/);
  await p.getByRole('checkbox', { name: 'Kelantan', exact: true }).check();
  await ambil('baru'); await klik('Mula rakam');
  await p.getByText('berhadis').waitFor({ timeout: 45000 });
  await klik('Penting!');
  putus = true; await p.getByText('Rakaman tetap berjalan').waitFor({ timeout: 45000 }); putus = false;
  await ambil('rakam');
  await klik('Tamat'); await klik('Tamatkan kelas');
  await p.getByText('Ringkasan').waitFor({ timeout: 20000 });
  await ambil('dhobit');
  assert.equal(await p.getByText('reka', { exact: true }).count(), 0, 'baris rekaan dibuang');
  assert.equal(await p.getByText('هذا نص').count(), 0, 'dalil rekaan dibuang');
  await p.getByText("Al-Ma'idah 5:6").waitFor();
  assert.equal(await p.locator('.point li').count(), 1); assert.equal(await p.getByText('point reka').count(), 0, 'point rekaan dibuang');
  await klik('Salin'); await p.getByText('Point disalin').waitFor();
  const salinan = await p.evaluate(() => navigator.clipboard.readText());
  assert.match(salinan, /Bab wuduk[^]*1\. Orang yang berhadas\(\?\) kecil[^]*Rujuk guru/); assert.doesNotMatch(salinan, /Transkrip/);
  await p.evaluate(() => { navigator.share = async (d) => { window.dikongsi = d; }; }); await klik('Kongsi point');
  assert.equal(await p.evaluate(() => window.dikongsi.text), salinan);
  const kuat = panggilan.find((x) => x.u.includes('9.0-flash:'));
  assert.ok(kuat.b.contents[0].parts[0].inlineData.data.length > 50000); assert.ok(kuat.b.systemInstruction.parts[0].text.includes('Ilmu: Ceramah umum, Fiqh, Faraid')); assert.ok(kuat.b.systemInstruction.parts[0].text.includes('Bab wuduk'));
  await p.getByRole('tab', { name: 'Transkrip' }).click(); await ambil('transkrip');
  await p.getByRole('button', { name: 'berhadas' }).click(); await ambil('ragu');
  await p.waitForFunction(() => document.querySelector('dialog').open);
  await p.locator('.pilih button').nth(1).click();
  await p.getByText('App akan ingat').waitFor(); await p.getByText('berhadis kecil').waitFor();
  await p.goto(url + '#/'); await p.getByRole('searchbox').fill('الصلاة وجوهكم'); await p.locator('.petikan').first().waitFor(); await ambil('carian');
  await p.locator('.petikan').first().click(); await p.locator('.sorot').waitFor();
  // Kelas lama, sebelum ada point
  await p.evaluate(async () => { const db = await import('/js/db.js'); const [k] = await db.semua('kelas'); delete k.dhobit.point; await db.simpan('kelas', k); location.hash = '#/kelas/' + k.id; });
  await p.getByText('Kelas ini disusun sebelum').waitFor(); assert.equal(await p.getByRole('button', { name: 'Kongsi point' }).count(), 0);
  await klik('Susun semula dhobit'); await p.locator('.point li').waitFor();
  // Import audio, dengan had harian model kuat sudah habis
  gagalKuat = true;
  const n = 16000 * 40, w = Buffer.alloc(44 + n * 2);
  w.write('RIFF'); w.writeUInt32LE(36 + n * 2, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22); w.writeUInt32LE(16000, 24); w.writeUInt32LE(32000, 28); w.writeUInt16LE(2, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) w.writeInt16LE(Math.sin(i / 6) * 9000, 44 + i * 2);
  const fail = tmpdir() + '/talaqqi-ujian.wav'; writeFileSync(fail, w);
  await p.goto(url + '#/baru'); for (const x of panggilan) if (!x.b.contents[0].parts.at(-1).text.startsWith('Ilmu:')) assert.ok(x.b.systemInstruction.parts[0].text.includes('Loghat Kelantan'));
  assert.ok(await p.getByRole('checkbox', { name: 'Kelantan', exact: true }).isChecked()); assert.ok(await p.getByRole('checkbox', { name: 'Faraid', exact: true }).isChecked()); await p.locator('#fail').setInputFiles(fail);
  await p.getByText('Ringkasan').waitFor({ timeout: 30000 });
  assert.ok(panggilan.at(-1).u.includes('8.0-flash'), 'turun ke model lain');
  // Luar talian
  await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(500);
  await ctx.setOffline(true); srv.closeAllConnections(); srv.close();
  await p.goto(url + '#/'); await p.reload(); await p.getByText('Pengajian kamu').waitFor(); await ambil('utama');
  const benar = ralat.filter((x) => !/Failed to load resource/.test(x));
  assert.deepEqual(benar, []);
  console.log('E2E lulus. Panggilan:', panggilan.length);
} catch (e) { await ambil('gagal'); console.error(ralat); throw e; } finally { await br.close(); srv.close(); }
