import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Pemotong, kuatkan } from '../js/pemotong.js';
import { jadiMp3, tempohMp3 } from '../js/mp3.js';
import { tandaBeza, betulkan, letakKata, sepadan, saat, masa, tandaRagu, teksPoint, bandingCetak, betulkanCetak } from '../js/teks.js';
import { tapisDhobit, arahanTranskrip } from '../js/otak.js';
import { nilaiGambar } from '../js/gambar.js';
import { kemasMuka, gabungBacaan, petikan } from '../js/kitab.js';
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

const cetak = (teks) => [{ teks, ragu: [] }];

test('cetak: perkataan pendek yang mengubah hukum pun ditanda', () => {
  const [b] = bandingCetak(cetak('ولم يصح الوضوء'), cetak('ولا يصح الوضوء'));
  assert.deepEqual(b.ragu, [{ kata: 'ولا', pilihan: ['ولم'] }]);
  assert.deepEqual(bandingCetak(cetak('نِيَّة wuduk'), cetak('نية wuduk'))[0].ragu, []);
});

test('cetak: perkataan tercicir atau terlebih ditanda', () => {
  assert.deepEqual(bandingCetak(cetak('هذا لا يصح منه'), cetak('هذا يصح منه'))[0].ragu, [{ kata: 'هذا', pilihan: ['هذا لا'] }]);
  assert.deepEqual(bandingCetak(cetak('هذا يصح منه'), cetak('هذا لا يصح منه'))[0].ragu, [{ kata: 'لا', pilihan: [] }]);
  assert.deepEqual(bandingCetak(cetak('لا يصح منه'), cetak('يصح منه'))[0].ragu, [{ kata: 'يصح', pilihan: ['لا يصح'] }]);
});

test('cetak: kata berulang diberi jiran supaya tanda jatuh di tempat betul', () => {
  const [b] = bandingCetak(cetak('لا يجب ولم يصح لم يجز'), cetak('لا يجب ولم يصح لا يجز'));
  assert.deepEqual(b.ragu, [{ kata: 'يصح لا', pilihan: ['يصح لم'] }]);
  assert.equal(betulkan(b, 'يصح لا', 'يصح لم').teks, 'لا يجب ولم يصح لم يجز');
});

test('cetak: [tidak jelas] sentiasa boleh ditekan dan dibetulkan', () => {
  const [b] = bandingCetak(cetak('غسل الوجه'), cetak('غسل [tidak jelas]'));
  assert.equal(b.ragu[0].kata, '[tidak jelas]'); assert.deepEqual(b.ragu[0].pilihan, ['الوجه']);
  assert.equal(betulkan(b, '[tidak jelas]', 'الوجه').teks, 'غسل الوجه');
  const d = bandingCetak(cetak('a [tidak jelas] b [tidak jelas]'), cetak('a [tidak jelas] b [tidak jelas]'))[0];
  assert.equal(d.ragu.length, 2);
});

test('cetak: membetulkan satu perkataan tidak menghilangkan tanda di sebelahnya', () => {
  const b = { teks: 'هذا يصح لا', ragu: [{ kata: 'يصح', pilihan: ['يصلح'] }, { kata: 'يصح لا', pilihan: ['يصح لم'] }] };
  assert.deepEqual(betulkanCetak(b, 'يصح', 'يصلح').ragu, [{ kata: 'يصلح لا', pilihan: ['يصلح لم'] }]);
});

test('carian: huruf Jawi dan Arab dari papan kekunci berlainan', () => {
  assert.ok(sepadan('کتاب یڠ', 'كتاب')); assert.ok(sepadan('كتاب', 'کتاب'));
});

test('muka: jawapan model dikemas, hamisy dibanding berasingan', () => {
  const m = kemasMuka({ baris: [{ teks: ' satu\n dua ', jenis: 'isi', kotak: [10, 0, 50, 1000], ragu: [{ kata: 'dua', pilihan: ['duo', 'dua'] }, { kata: 'tiada', pilihan: [] }] }, { teks: ' ', jenis: 'isi' }, { teks: 'x', jenis: 'pelik', kotak: [9, 9, 3, 3] }] });
  assert.deepEqual(m, [{ teks: 'satu dua', jenis: 'isi', atas: 0.03, ragu: [{ kata: 'dua', pilihan: ['duo'] }] }, { teks: 'x', jenis: 'isi', atas: null, ragu: [] }]);
  const isi = { teks: 'satu dua tiga', jenis: 'isi', ragu: [] }, h = { teks: 'empat lima', jenis: 'hamisy', ragu: [] };
  assert.ok(gabungBacaan([h, isi], [isi, h]).every((b) => !b.ragu.length));
  // Satu bacaan tercicir seluruh hamisy: ditanda, bukan diam.
  assert.ok(gabungBacaan([isi], [isi, h])[1].ragu.length > 0);
  assert.ok(gabungBacaan([isi, h], [isi]).kurang);
});

test('kitab sebagai rujukan ejaan: had panjang dan amaran jangan menyalin', () => {
  const muka = [{ no: 1, baris: [{ teks: 'abc xyz', ragu: [{ kata: 'xyz', pilihan: [] }] }] }, { no: 2, baris: [{ teks: 'd'.repeat(50), ragu: [] }] }];
  assert.deepEqual(petikan(muka, 20), { teks: 'abc xyz(?)', guna: 1, jumlah: 2 });
  const k = { ilmu: 'Fiqh', istilah: '' };
  assert.match(arahanTranskrip(k, [], 'abc xyz(?)'), /abc xyz\(\?\)[^]*guru tidak sebut/);
  assert.doesNotMatch(arahanTranskrip(k, []), /Teks kitab/);
});

test('gambar: gelap dan kabur dikesan, muka jelas diterima', () => {
  const n = 320, buat = (f) => Uint8Array.from({ length: n * n }, (_, i) => f(i % n, Math.floor(i / n)));
  const petak = (x, y) => ((x >> 3) + (y >> 3)) % 2;
  assert.deepEqual(nilaiGambar(buat((x, y) => (petak(x, y) ? 220 : 40)), n, n).masalah, []);
  assert.deepEqual(nilaiGambar(buat((x, y) => (petak(x, y) ? 70 : 10)), n, n).masalah, ['gelap']);
  assert.deepEqual(nilaiGambar(buat((x, y) => 130 + 80 * Math.sin(x / 9) * Math.sin(y / 9)), n, n).masalah, ['kabur']);
  assert.deepEqual(nilaiGambar(buat(() => 200), n, n).masalah, ['kabur']);
});

test('service worker menyimpan semua fail app', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const d of ['js', 'fon', 'vendor']) for (const f of readdirSync(new URL('../' + d, import.meta.url)))
    if (!f.endsWith('.txt')) assert.ok(sw.includes(`${d}/${f}`), `${d}/${f}`);
});
