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
const panggilan = []; let habisSemua = false, gagalKuat = false, putus = false;
await ctx.route('https://generativelanguage.googleapis.com/**', async (r) => {
  const u = r.request().url();
  if (putus) return r.abort();
  if (!r.request().postData()) return r.fulfill({ json: { models: ['gemini-9.0-flash', 'gemini-9.0-flash-lite', 'gemini-8.0-flash', 'gemini-9.0-pro'].map((n) => ({ name: 'models/' + n, supportedGenerationMethods: ['generateContent'] })) } });
  const b = JSON.parse(r.request().postData()), teks = b.contents[0].parts.at(-1).text, lite = u.includes('lite');
  panggilan.push({ u, b });
  if (gagalKuat && u.includes('9.0-flash:')) return r.fulfill({ status: 429, json: { error: { message: 'quota', details: [{ quotaId: 'GenerateRequestsPerDayPerProjectPerModel-FreeTier' }] } } });
  let d;
  if (teks.startsWith('Salin muka')) {
    if (habisSemua) return r.fulfill({ status: 429, json: { error: { message: 'quota', details: [{ quotaId: 'PerDay' }] } } });
    d = { baris: [{ teks: 'فصل دان شرط وضوء', jenis: 'tajuk', kotak: [50, 0, 100, 1000], ragu: [] }, { teks: lite ? 'ولم يصح الوضوء بغير نية' : 'ولا يصح الوضوء بغير نية', jenis: 'isi', kotak: [400, 0, 500, 1000], ragu: [] }] };
  } else if (teks.startsWith('Ilmu:')) d = { tajuk: 'Wuduk', ringkasan: 'Kelas ini membincangkan wuduk dan orang yang berhadas.', point: [{ teks: 'Orang yang berhadas kecil tidak sah solat.', baris: 0 }, { teks: 'point reka', baris: 99 }], isi: [{ teks: 'Orang yang berhadas kecil tidak sah solat.', baris: 0 }, { teks: 'reka', baris: 99 }], istilah: [{ istilah: 'Hadas', makna: 'keadaan yang menghalang sah solat', baris: 0 }], dalil: [{ jenis: 'quran', teks: 'إذا قمتم إلى الصلاة فاغسلوا وجوهكم وأيديكم إلى المرافق', maksud: '', baris: 1 }, { jenis: 'hadis', teks: 'هذا نص لم يذكر أبدا', maksud: '', baris: 1 }], soal_jawab: [], amalan: [] };
  else d = { baris: [
    { mula: '00:01', teks: lite ? 'Orang yang berhadis kecil tidak sah solat.' : 'Orang yang berhadas kecil tidak sah solat.', jenis: 'biasa', ragu: [] },
    { mula: '00:08', teks: 'إذا قمتم إلى الصلاة فاغسلوا وجوهكم وأيديكم إلى المرافق', jenis: 'quran', ragu: [] }] };
  return r.fulfill({ json: { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(d) }] } }] } });
});
const ambil = async (n) => { if (gambar) await p.screenshot({ path: `${gambar}/${n}.png` }); };
const klik = (n) => p.getByRole('button', { name: n, exact: true }).click();
// Muka kitab tiruan: jelas dan kabur.
const lukis = await ctx.newPage(), muka = {};
for (const [n, tapis] of [['jelas', 'none'], ['kabur', 'blur(7px)']]) {
  await lukis.setContent(`<body style="margin:0;background:#e9dcb8"><div style="filter:${tapis};font:22px/1.8 serif;direction:rtl;padding:20px;height:804px;overflow:hidden">${'فرائض الوضوء ستة النية عند غسل الوجه ومسح بعض الرأس '.repeat(30)}</div>`);
  muka[n] = { name: n + '.jpg', mimeType: 'image/jpeg', buffer: await lukis.screenshot({ type: 'jpeg' }) };
}
await lukis.close();
try {
  // Pengguna lama, dan app perpustakaan yang berkongsi data: kelas kekal, versi pangkalan data tidak berubah.
  await p.goto(url + 'manifest.webmanifest');
  await p.evaluate(() => new Promise((ok, gagal) => {
    const r = indexedDB.open('talaqqipro', 1);
    r.onupgradeneeded = () => { for (const [n, keyPath] of Object.entries({ kelas: 'id', segmen: ['kelasId', 'no'], audio: ['kelasId', 'no'], akhir: ['kelasId', 'blok'], ingatan: 'id' })) r.result.createObjectStore(n, { keyPath }); };
    r.onsuccess = () => { const t = r.result.transaction('kelas', 'readwrite'); t.objectStore('kelas').put({ id: 'lama', kitab: 'Kelas versi lama', bab: '', guru: '', ilmu: 'Fiqh', istilah: '', tarikh: 1, tempoh: 0, status: 'siap' }); t.oncomplete = () => { r.result.close(); ok(); }; };
    r.onerror = gagal;
  }));
  await p.goto(url); await p.getByText('Kelas versi lama').waitFor();
  await p.evaluate(async () => (await import('/js/db.js')).buangKelas('lama'));
  await p.goto(url + '#/tetapan');
  await p.getByLabel('Kunci', { exact: true }).fill('kunci-palsu'); await klik('Simpan dan uji');
  await p.getByText('Enjin live: gemini-9.0-flash-lite').waitFor();
  // Kitab Saya
  await p.getByRole('link', { name: 'Kitab Saya' }).click();
  await p.getByLabel('Nama kitab').fill("Matla' al-Badrain"); await p.getByLabel('Bab atau fasal').fill('Bab wuduk'); await klik('Teruskan');
  await p.locator('input[type=file][multiple]').setInputFiles([muka.jelas, muka.kabur]);
  await p.getByText('Gambar ini nampak kabur').waitFor(); await p.getByText('1 perkataan ragu bertanda').waitFor();
  const imbas = () => panggilan.filter((x) => x.b.contents[0].parts.at(-1).text.startsWith('Salin muka'));
  assert.equal(imbas().length, 2, 'muka jelas dibaca dua kali, muka kabur tidak dihantar');
  assert.equal(imbas()[0].b.contents[0].parts[0].inlineData.mimeType, 'image/jpeg');
  await ambil('kitab'); await p.getByRole('button', { name: 'ولا', exact: true }).click();
  await p.waitForFunction(() => { const i = document.querySelector('.gambar img'); return i?.naturalWidth > 0 && i.parentElement.scrollTop > 0; }); await ambil('kitab-ragu');
  await p.locator('.pilih button').nth(1).click(); await p.getByText('ولم يصح').waitFor(); await p.getByText('Tiada perkataan ragu').waitFor();
  habisSemua = true; await klik('Baca juga'); await p.getByText('Muka yang siap tidak diulang').waitFor(); habisSemua = false;
  // Buka semula app: muka yang menunggu boleh disambung.
  await p.reload(); await klik('Sambung baca'); await p.getByText('1 perkataan ragu bertanda').waitFor();
  assert.equal(await p.getByText('ولم يصح').count(), 1, 'pembetulan muka pertama kekal');
  await p.locator('.muka').nth(1).getByRole('button', { name: 'Naikkan' }).click();
  await p.locator('.muka').first().getByRole('button', { name: 'ولا' }).waitFor();
  await p.goto(url + '#/kitab'); await p.getByRole('searchbox').fill('وضوء شرط'); await p.locator('.petikan').first().waitFor(); await ambil('kitab-carian');
  await p.locator('.petikan').nth(1).click(); await p.locator('.sorot').waitFor();
  const sandar = await p.evaluate(async () => { const db = await import('/js/db.js'); const s = JSON.parse(JSON.stringify(await db.sandaran())); await db.pulih({ app: 'talaqqipro', kelas: [] }); await db.pulih(s); return s; });
  assert.deepEqual(await p.evaluate(async () => (await indexedDB.databases()).map((d) => d.name + d.version).sort()), ['talaqqipro-kitab1', 'talaqqipro1']);
  assert.equal(sandar.muka.length, 2); assert.equal(sandar.gambar, undefined);
  await p.goto(url + '#/baru');
  await p.getByLabel('Rujuk teks daripada Kitab Saya').selectOption({ label: "Matla' al-Badrain, Bab wuduk" }); await p.getByText('perkataan masih ragu').waitFor();
  assert.equal(await p.locator('#bab').inputValue(), 'Bab wuduk'); assert.equal(await p.locator('#isi').getByText('false').count(), 0); await p.getByLabel('Guru', { exact: true }).fill('Ustaz Ahmad');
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
  const kuat = panggilan.find((x) => x.u.includes('9.0-flash:') && x.b.contents[0].parts[0].inlineData?.mimeType === 'audio/mp3');
  assert.ok(kuat.b.contents[0].parts[0].inlineData.data.length > 50000); assert.ok(kuat.b.systemInstruction.parts[0].text.includes('Ilmu: Ceramah umum, Fiqh, Faraid')); assert.ok(kuat.b.systemInstruction.parts[0].text.includes('Bab wuduk'));
  assert.match(kuat.b.systemInstruction.parts[0].text, /ولم يصح الوضوء[^]*guru tidak sebut/);
  assert.ok(!panggilan.find((x) => x.b.contents[0].parts.at(-1).text.startsWith('Ilmu:')).b.contents[0].parts[0].text.includes('ولم يصح'), 'dhobit tidak menerima teks kitab');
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
  await p.goto(url + '#/baru'); for (const x of panggilan) if (!/^(Ilmu:|Salin muka)/.test(x.b.contents[0].parts.at(-1).text)) assert.ok(x.b.systemInstruction.parts[0].text.includes('Loghat Kelantan'));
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
