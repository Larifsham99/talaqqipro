import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Pemotong, kuatkan } from '../js/pemotong.js';
import { jadiMp3, tempohMp3 } from '../js/mp3.js';
import { tandaBeza, betulkan, letakKata, sepadan, saat, masa, tandaRagu, teksPoint } from '../js/teks.js';
import { tapisDhobit } from '../js/otak.js';
import { ILMU, tambahIlmu, buangIlmu, senaraiIlmu } from '../js/istilah.js';
import { LOGHAT, petunjukLoghat } from '../js/loghat.js';
import { bina, cariAyat, semakDalil } from '../js/quran.js';

const nada = (n, k = 0.3) => Float32Array.from({ length: n }, (_, i) => k * Math.sin(i / 5));

test('pemotong: potong pada senyap dan tiada sampel hilang', () => {
  const sr = 16000, p = new Pemotong(sr);
  const audio = new Float32Array(sr * 60 + 777);
  audio.set(nada(sr * 18)); audio.set(nada(sr * 41), sr * 19);
  const s = [];
  for (let i = 0; i < audio.length; i += 1000) s.push(...p.masuk(audio.slice(i, i + 1000)));
  s.push(p.tamat());
  assert.ok(s[0].tempoh > 18 && s[0].tempoh < 19, 'potongan pertama dalam jeda');
  assert.ok(s.every((x) => x.tempoh <= 25.1));
  assert.equal(s.reduce((a, x) => a + x.pcm.length, 0), audio.length);
  s.slice(1).forEach((x, i) => assert.ok(Math.abs(x.mula - s[i].mula - s[i].tempoh) < 1e-6));
});

test('mp3: tempoh hampir sama, suara jauh dikuatkan', () => {
  const b = jadiMp3(nada(16000 * 20), 16000);
  assert.ok(b[0] === 0xff);
  assert.ok(Math.abs(tempohMp3(b.length) - 20) < 0.3, String(tempohMp3(b.length)));
  assert.ok(Math.max(...kuatkan(nada(1000, 0.05))) > 12000);
});

test('ragu: dua pendengaran berbeza ditanda', () => {
  const draf = [{ teks: 'orang yang berhadis kecil tidak sah solat' }];
  const akhir = [{ teks: 'Orang yang berhadas kecil,', ragu: [] }, { teks: 'tidak sah solat.', ragu: [] }];
  assert.deepEqual(tandaBeza(draf, akhir)[0].ragu, [{ kata: 'berhadas', pilihan: ['berhadis'] }]);
  assert.deepEqual(tandaBeza(draf, akhir, [{ salah: 'berhadis', betul: 'berhadas' }])[0].ragu, []);
});

test('betulkan: perkataan penuh sahaja, teks asal disimpan', () => {
  const b = betulkan({ teks: 'hadis tentang had', ragu: [{ kata: 'had', pilihan: [] }] }, 'had', 'hadas');
  assert.equal(b.teks, 'hadis tentang hadas');
  assert.equal(b.asal, 'hadis tentang had');
  assert.equal(b.ragu.length, 0);
  assert.equal(letakKata('hadis', 'had'), -1);
});

test('ilmu campur: tambah dan buang tanpa mengusik istilah sendiri', () => {
  let t = tambahIlmu(tambahIlmu('istilah saya', 'Fiqh'), 'Faraid');
  assert.match(t, /akdariyyah/); assert.match(t, /tayammum/);
  t = buangIlmu(t, 'Fiqh', ['Faraid']);
  assert.match(t, /^istilah saya, /); assert.match(t, /akdariyyah/); assert.doesNotMatch(t, /tayammum/);
  assert.deepEqual(senaraiIlmu(Object.keys(ILMU).join(', ')), Object.keys(ILMU));
});

test('loghat: petunjuk ikut pilihan, kelas lama tanpa loghat selamat', () => {
  const p = petunjukLoghat('Kelantan; Utara (Kedah, Perlis, P. Pinang)');
  assert.match(p, /royak=beritahu/); assert.match(p, /habaq=beritahu/); assert.doesNotMatch(p, /kamek/);
  assert.match(petunjukLoghat(undefined), /tidak dinyatakan/);
  for (const l of Object.values(LOGHAT)) assert.ok(l.kata.split(', ').every((x) => !x || x.includes('=')));
});

const barisPalsu = (n) => Array.from({ length: n }, (_, i) => ({ t: i * 10, teks: `ayat ${i}`, ragu: [] }));

test('point: ikut turutan kelas, buang yang tiada sumber atau kosong', () => {
  const d = tapisDhobit({ point: [{ teks: 'kedua', baris: 2 }, { teks: 'reka', baris: 99 }, { teks: '  ', baris: 1 }, { teks: 'pertama', baris: 0 }] }, barisPalsu(3));
  assert.deepEqual(d.point.map((x) => [x.teks, x.t]), [['pertama', 0], ['kedua', 20]]);
  assert.deepEqual(tapisDhobit({}, barisPalsu(1)).point, []);
});

test('point: paling banyak 10, yang ditanda Penting tidak tercicir', () => {
  const d = tapisDhobit({ point: barisPalsu(14).map((b, i) => ({ teks: b.teks, baris: i })) }, barisPalsu(14), new Set([13]));
  assert.deepEqual(d.point.map((x) => x.baris), [0, 1, 2, 3, 4, 5, 6, 7, 8, 13]);
});

test('point: perkataan ragu kekal bertanda walaupun model membuang tandanya', () => {
  const b = [{ t: 0, teks: 'orang berhadas', ragu: [{ kata: 'berhadas', pilihan: [] }] }];
  assert.equal(tapisDhobit({ point: [{ teks: 'Tidak sah solat jika berhadas.', baris: 0 }] }, b).point[0].teks, 'Tidak sah solat jika berhadas(?).');
  assert.equal(tandaRagu('jika berhadas(?).', b[0].ragu), 'jika berhadas(?).');
});

test('teks point untuk dikongsi: bernombor, ringkas, ada pesanan', () => {
  assert.equal(teksPoint('Bab wuduk', 'Ustaz Ahmad', [{ teks: 'Satu.', t: 5 }, { teks: 'Dua.', t: 9 }]),
    'Bab wuduk\nUstaz Ahmad\n\nPoint penting\n1. Satu.\n2. Dua.\n\nDisusun AI daripada rakaman. Rujuk guru sebelum beramal atau menyebarkannya.');
});

test('masa dan carian', () => {
  assert.equal(saat('01:05'), 65); assert.equal(saat('1:01:05'), 3665); assert.equal(masa(3665), '1:01:05');
  assert.ok(sepadan('Rukun wuduk: نِيَّة', 'نية wuduk'));
  assert.ok(!sepadan('Rukun wuduk', 'tayammum'));
});

test('quran: padan ejaan biasa, separa ayat, dan tolak bukan ayat', () => {
  bina(JSON.parse(readFileSync(new URL('../vendor/quran.json', import.meta.url))));
  const r = (t) => cariAyat(t)?.rujukan;
  assert.match(r('يا أيها الذين آمنوا كتب عليكم الصيام كما كتب على الذين من قبلكم لعلكم تتقون'), / 2:183$/);
  assert.match(r('وأقيموا الصلاة وآتوا الزكاة واركعوا مع الراكعين'), / 2:43$/);
  assert.match(r('إذا قمتم إلى الصلاة فاغسلوا وجوهكم وأيديكم إلى المرافق'), / 5:6$/);
  assert.match(r('قل هو الله أحد الله الصمد لم يلد ولم يولد'), / 112:1-3$/);
  assert.equal(semakDalil('quran', 'إنما الأعمال بالنيات وإنما لكل امرئ ما نوى').status, 'semak');
  assert.equal(semakDalil('arab', 'فرائض الوضوء ستة النية عند غسل الوجه'), null);
  assert.equal(semakDalil('quran', 'مِن بَعْدِ').status, 'pendek');
  assert.equal(semakDalil('hadis', 'إنما الأعمال بالنيات').status, 'semak');
});

test('setiap ayat memadankan teksnya sendiri', () => {
  const d = JSON.parse(readFileSync(new URL('../vendor/quran.json', import.meta.url)));
  let salah = 0, n = 0;
  d.surah.forEach((s) => s.ayat.forEach((t, i) => { if (i % 25) return; const a = cariAyat(t); if (a) { n++; if (a.skor < 0.95) salah++; } }));
  assert.ok(n > 200); assert.equal(salah, 0);
});

test('service worker menyimpan semua fail app', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const d of ['js', 'fon', 'vendor']) for (const f of readdirSync(new URL('../' + d, import.meta.url)))
    if (!f.endsWith('.txt')) assert.ok(sw.includes(`${d}/${f}`), `${d}/${f}`);
});
