import { perkataan, selari, mirip, adaArab } from './teks.js';

let korpus;

// Rangka huruf: buang harakat dan alif, supaya ejaan Uthmani dan biasa bertemu.
export function rangka(w) {
  return w.replace(/\u0640/g, '')
    .replace(/وٰ/g, 'ا').replace(/ىٰ(?=[\u0621-\u064A])/g, 'ا')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[اٱأإآء]/g, '').replace(/[^\u0621-\u064A]/g, '');
}
const pecah = (s) => perkataan(s.replace(/\u0640/g, '').replace(/(^|\s)يَٰٓ?/g, '$1يا ')).map(rangka).filter(Boolean);

export function bina(data) {
  const kata = [], tempat = [], indeks = new Map();
  data.surah.forEach((s, si) => s.ayat.forEach((t, ai) => {
    for (const w of pecah(t)) {
      if (!indeks.has(w)) indeks.set(w, []);
      indeks.get(w).push(kata.length);
      kata.push(w); tempat.push([si, ai]);
    }
  }));
  korpus = { data, kata, tempat, indeks };
}

export async function sedia() {
  if (!korpus) bina(await (await fetch('vendor/quran.json')).json());
}

export function cariAyat(teks) {
  const q = pecah(teks.split(/\s+/).filter(adaArab).join(' '));
  if (q.length < 3) return null;
  const undi = new Map();
  q.forEach((w, i) => {
    const p = korpus.indeks.get(w);
    if (!p) return;
    for (const x of p) {
      const k = Math.floor((x - i) / 4);
      undi.set(k, (undi.get(k) || 0) + 1 / p.length);
      undi.set(k - 1, (undi.get(k - 1) || 0) + 1 / p.length);
    }
  });
  const calon = [...undi].sort((a, b) => b[1] - a[1]).slice(0, 25);
  const sama = (x, y) => x === y || (x.length > 3 && y.length > 3 && mirip(x, y) >= 0.75);
  let baik = null;
  const cuba = (dari) => {
    const p = selari(q, korpus.kata.slice(dari, dari + q.length + 12), sama);
    if (!p.length) return;
    const luas = Math.max(q.length, p.at(-1)[1] - p[0][1] + 1);
    const skor = p.length / luas;
    if (!baik || skor > baik.skor) baik = { skor, a: dari + p[0][1], z: dari + p.at(-1)[1] };
  };
  for (const [k] of calon) cuba(Math.max(0, k * 4 - 2));
  // Perkataan berulang di hujung ayat sebelumnya boleh menarik permulaan terlalu awal.
  if (baik && baik.skor < 1) for (let x = baik.a + 1, h = x + 8; x < h; x++) cuba(x);
  if (!baik) return null;
  const [s, dari] = korpus.tempat[baik.a];
  const [s2, z] = korpus.tempat[baik.z];
  const surah = korpus.data.surah[s];
  const hingga = s2 === s ? z : surah.ayat.length - 1;
  return {
    skor: baik.skor, panjang: q.length,
    rujukan: `${surah.nama} ${s + 1}:${dari + 1}${hingga > dari ? '-' + (hingga + 1) : ''}`,
    teks: surah.ayat.slice(dari, hingga + 1).join(' ۝ '),
  };
}

// Pulangkan status sahih/semak untuk satu petikan.
export function semakDalil(jenis, teks) {
  if (jenis === 'hadis') return { status: 'semak' };
  // Contoh satu dua perkataan (biasa dalam kelas tajwid) ada di banyak tempat; tak bermakna dipadan.
  if (jenis === 'quran' && pecah(teks.split(/\s+/).filter(adaArab).join(' ')).length < 3) return { status: 'pendek' };
  const a = adaArab(teks) ? cariAyat(teks) : null;
  if (a && (jenis === 'quran' ? a.skor >= 0.6 : a.skor >= 0.85 && a.panjang >= 4))
    return { status: 'padan', rujukan: a.rujukan, mushaf: a.teks };
  return jenis === 'quran' ? { status: 'semak' } : null;
}
