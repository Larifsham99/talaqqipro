const HARAKAT = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]/g;
const ARAB = /[\u0621-\u064A\u0671-\u06D3]/;

export const adaArab = (s) => ARAB.test(s);

export function normal(s) {
  return s.toLowerCase().replace(/\u0640/g, '').replace(HARAKAT, '')
    .replace(/[ٱأإآ]/g, 'ا').replace(/[ىی]/g, 'ي').replace(/ک/g, 'ك')
    .replace(/[^\p{L}\p{N}]+/gu, '');
}

export const perkataan = (s) => s.split(/\s+/).filter((w) => normal(w));

export function jarak(a, b) {
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
    p = c;
  }
  return p[b.length];
}
export const mirip = (a, b) => 1 - jarak(a, b) / Math.max(a.length, b.length, 1);

// Pasangan indeks perkataan yang sama (LCS).
export function selari(a, b, sama = (x, y) => x === y) {
  const n = a.length, m = b.length, L = m + 1;
  const d = new Uint16Array((n + 1) * L);
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      d[i * L + j] = sama(a[i], b[j]) ? d[(i + 1) * L + j + 1] + 1 : Math.max(d[(i + 1) * L + j], d[i * L + j + 1]);
  const out = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (sama(a[i], b[j])) { out.push([i, j]); i++; j++; }
    else if (d[(i + 1) * L + j] >= d[i * L + j + 1]) i++;
    else j++;
  }
  return out;
}

const bersih = (w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}\p{M}]+$/gu, '');

// Dua kali dengar, dua jawapan berbeza, bunyi dekat => ragu.
export function tandaBeza(draf, akhir, ingatan = []) {
  const tahu = new Set(ingatan.map((i) => normal(i.salah) + '>' + normal(i.betul)));
  const A = perkataan(draf.map((b) => b.teks).join(' '));
  const B = [];
  akhir.forEach((b, i) => perkataan(b.teks).forEach((w) => B.push({ w, i })));
  const a = A.map(normal), b = B.map((x) => normal(x.w));
  const padan = [...selari(a, b), [a.length, b.length]];
  const out = akhir.map((x) => ({ ...x, ragu: [...(x.ragu || [])] }));
  let pi = -1, pj = -1;
  for (const [i, j] of padan) {
    const da = i - pi - 1, db = j - pj - 1;
    if (da === db && da > 0 && da <= 3) {
      for (let k = 1; k <= da; k++) {
        const x = a[pi + k], y = b[pj + k];
        if (Math.min(x.length, y.length) < 3 || adaArab(x) !== adaArab(y)) continue;
        if (mirip(x, y) < 0.5 || tahu.has(x + '>' + y)) continue;
        const { w, i: baris } = B[pj + k];
        const kata = bersih(w), lain = bersih(A[pi + k]);
        const ada = out[baris].ragu.find((r) => normal(r.kata) === y);
        if (!ada) out[baris].ragu.push({ kata, pilihan: [lain] });
        else if (!ada.pilihan.some((p) => normal(p) === x)) ada.pilihan.push(lain);
      }
    }
    pi = i; pj = j;
  }
  return out;
}

const token = (s) => (s.match(/\[tidak jelas\]|\S+/g) || []).filter((w) => normal(w));
const kulit = (w) => (w === '[tidak jelas]' ? w : bersih(w));

// Dua kali baca tulisan bercetak. Lebih ketat daripada tandaBeza: perkataan pendek
// ("لا" lawan "لم"), yang tercicir dan yang terlebih pun ditanda. Harakat diabaikan.
export function bandingCetak(lain, utama) {
  const A = token(lain.map((b) => b.teks).join(' '));
  const kata = utama.map((b) => token(b.teks));
  const B = kata.flatMap((k, i) => k.map((w, j) => ({ w, i, j })));
  const out = utama.map((x) => ({ ...x, ragu: [...(x.ragu || [])] }));
  const tanda = ({ i, j }, ganti) => {
    const teks = out[i].teks, w = kulit(kata[i][j]);
    let kiri = '', dari = j;
    const unik = (k) => { const p = letakKata(teks, k); return p >= 0 && letakKata(teks, k, p + 1) < 0; };
    let k = w;
    while (!unik(k) && dari > 0) { dari--; kiri = kata[i].slice(dari, j).join(' ').replace(/^[^\p{L}\p{N}[]+/u, '') + ' '; k = kiri + w; }
    // Kejadian pertama tiada jiran kiri yang membezakannya; letakKata memang memilih yang pertama.
    if (letakKata(teks, k) < 0) return;
    const pilihan = ganti ? [kiri + ganti] : [];
    const ada = out[i].ragu.find((r) => r.kata === k);
    if (ada) ada.pilihan = [...new Set([...ada.pilihan, ...pilihan])]; else out[i].ragu.push({ kata: k, pilihan });
  };
  let pi = -1, pj = -1;
  for (const [i, j] of [...selari(A.map(normal), B.map((x) => normal(x.w))), [A.length, B.length]]) {
    const a = A.slice(pi + 1, i).map(kulit), b = B.slice(pj + 1, j);
    if (b.length) b.forEach((x, k) => tanda(x, a.length === b.length ? a[k] : a.length && b.length === 1 && a.length <= 6 ? a.join(' ') : ''));
    else if (a.length && B.length) {
      const dekat = a.length <= 6;
      if (pj >= 0) tanda(B[pj], dekat && [kulit(B[pj].w), ...a].join(' '));
      else tanda(B[0], dekat && [...a, kulit(B[0].w)].join(' '));
    }
    pi = i; pj = j;
  }
  B.forEach((x) => { if (x.w === '[tidak jelas]') tanda(x, ''); });
  return out;
}

// Cari kata sebagai perkataan penuh, bukan serpihan ("had" dalam "hadis").
export function letakKata(teks, kata, dari = 0) {
  if (!kata) return -1;
  for (let i = teks.indexOf(kata, dari); i >= 0; i = teks.indexOf(kata, i + 1)) {
    const kiri = teks[i - 1] || ' ', kanan = teks[i + kata.length] || ' ';
    if (!/[\p{L}\p{N}\p{M}]/u.test(kiri) && !/[\p{L}\p{N}\p{M}]/u.test(kanan)) return i;
  }
  return -1;
}

export function betulkan(baris, kata, betul) {
  const i = letakKata(baris.teks, kata);
  const b = { ...baris, ragu: baris.ragu.filter((r) => r.kata !== kata) };
  if (i >= 0 && kata !== betul) {
    b.asal = baris.asal ?? baris.teks;
    b.teks = baris.teks.slice(0, i) + betul + baris.teks.slice(i + kata.length);
  }
  return b;
}

// Seperti betulkan, tetapi tanda lain yang bertindih dengan perkataan itu turut dikemas, bukan hilang.
export function betulkanCetak(baris, kata, betul) {
  const b = betulkan(baris, kata, betul);
  const tukar = (s) => { const i = letakKata(s, kata); return i < 0 ? s : s.slice(0, i) + betul + s.slice(i + kata.length); };
  b.ragu = b.ragu.map((r) => (letakKata(b.teks, r.kata) >= 0 ? r : { kata: tukar(r.kata), pilihan: r.pilihan.map(tukar) }))
    .filter((r) => letakKata(b.teks, r.kata) >= 0);
  return b;
}

export function saat(s) {
  if (typeof s === 'number') return s;
  const p = String(s ?? '').split(':').map(Number);
  return p.length && p.every(Number.isFinite) ? p.reduce((a, b) => a * 60 + b, 0) : 0;
}
export function masa(t) {
  t = Math.max(0, Math.floor(t));
  const j = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = String(t % 60).padStart(2, '0');
  return j ? `${j}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

// Carian: semua perkataan mesti ada; abai harakat dan huruf besar.
export function sepadan(teks, soalan) {
  const t = teks.split(/\s+/).map(normal).join(' ');
  const q = soalan.split(/\s+/).map(normal).filter(Boolean);
  return q.length > 0 && q.every((w) => t.includes(w));
}

// Letak (?) selepas setiap perkataan ragu yang belum bertanda.
export const tandaRagu = (teks, ragu) => (ragu || []).reduce((t, r) => {
  const i = letakKata(t, r.kata), j = i + (r.kata?.length || 0);
  return i < 0 || t.startsWith('(?)', j) ? t : t.slice(0, j) + '(?)' + t.slice(j);
}, teks);

export const PESANAN = 'Disusun AI daripada rakaman. Rujuk guru sebelum beramal atau menyebarkannya.';
export const teksPoint = (tajuk, butir, point) =>
  [tajuk, butir, '', 'Point penting', ...point.map((x, i) => `${i + 1}. ${x.teks}`), '', PESANAN].join('\n');
