// Alat paparan yang dikongsi oleh semua halaman.
import { adaArab, letakKata } from './teks.js';

export const isi = document.getElementById('isi');
export const kotak = document.getElementById('kotak');

export function el(tag, sifat, ...anak) {
  const [n, ...kelas] = tag.split('.');
  const e = document.createElement(n || 'div');
  if (kelas.length) e.className = kelas.join(' ');
  for (const [k, v] of Object.entries(sifat || {})) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && k !== 'list' && k !== 'form') e[k] = v;
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...anak.flat().filter((x) => x != null && x !== false));
  return e;
}
let masaRoti;
export function roti(t) {
  const r = document.getElementById('roti');
  r.textContent = t; clearTimeout(masaRoti);
  masaRoti = setTimeout(() => { r.textContent = ''; }, 5000);
}
const arab = (s) => { const w = s.split(/\s+/); return w.filter(adaArab).length > w.length / 2; };
export const teksEl = (s, tag = 'p') => el(tag + (arab(s) ? '.arab' : ''), { dir: 'auto', lang: arab(s) ? 'ar' : null }, s);

export function tanyaPengguna(soalan, ya, tidak = 'Batal', bahaya = false) {
  return new Promise((ok) => {
    const tutup = (v) => { ok(v); kotak.close(); };
    kotak.replaceChildren(el('p', null, soalan), el('div.deret', null,
      el(bahaya ? 'button.bahaya' : 'button.utama', { onclick: () => tutup(true) }, ya),
      el('button', { onclick: () => tutup(false) }, tidak)));
    kotak.onclose = () => ok(false);
    kotak.showModal();
  });
}

export function teksRagu(b, tekan) {
  const p = teksEl(b.teks); p.replaceChildren();
  const letak = (b.ragu || []).map((r) => ({ r, i: letakKata(b.teks, r.kata) })).filter((x) => x.i >= 0).sort((x, y) => x.i - y.i);
  let j = 0;
  for (const { r, i } of letak) {
    if (i < j) continue;
    p.append(b.teks.slice(j, i), tekan ? el('button.ragu', { onclick: () => tekan(r), title: 'Ragu. Tekan untuk semak.' }, r.kata) : el('mark.ragu', null, r.kata));
    j = i + r.kata.length;
  }
  p.append(b.teks.slice(j));
  return p;
}

export function dalilEl(d, ringkas) {
  if (!d) return null;
  if (d.status === 'pendek') return el('p.kecil', null, 'Terlalu pendek untuk dipadankan dengan mushaf.');
  if (ringkas && d.status === 'padan') return ringkas === 'live' ? el('p.kecil', null, `Sepadan dengan ${d.rujukan}`)
    : el('details', null, el('summary.kecil', null, `Sepadan dengan ${d.rujukan}. Lihat teks mushaf`), dalilEl(d));
  return d.status === 'padan'
    ? el('.dalil', null, el('p.arab', { lang: 'ar', dir: 'rtl' }, d.mushaf), el('p.kecil', null, `${d.rujukan}, teks mushaf`))
    : el('.dalil.semak', null, el('p.kecil', null, 'Belum disahkan. Semak dengan guru.'));
}
