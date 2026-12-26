import * as db from './db.js';
import * as otak from './otak.js';
import { kunci, ujiKunci } from './gemini.js';
import { Rakaman, importFail } from './rakam.js';
import { ILMU, tambahIlmu, buangIlmu, senaraiIlmu } from './istilah.js';
import { LOGHAT, senaraiLoghat } from './loghat.js';
import { adaArab, betulkan, letakKata, masa, normal, sepadan, tandaRagu, teksPoint, PESANAN } from './teks.js';
import { sedia, semakDalil } from './quran.js';

const isi = document.getElementById('isi');
const kotak = document.getElementById('kotak');
let rakaman = null;
let bersihkan = () => {};
const kerja = new Map(); // kelasId -> teks kemajuan

// ---- alat kecil ----
function el(tag, sifat, ...anak) {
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
function roti(t) {
  const r = document.getElementById('roti');
  r.textContent = t; clearTimeout(masaRoti);
  masaRoti = setTimeout(() => { r.textContent = ''; }, 5000);
}
const tarikh = (t) => new Date(t).toLocaleDateString('ms-MY', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const tajuk = (k) => [k.kitab, k.bab].filter(Boolean).join(', ') || k.dhobit?.tajuk || 'Pengajian';
const arab = (s) => { const w = s.split(/\s+/); return w.filter(adaArab).length > w.length / 2; };
const teksEl = (s, tag = 'p') => el(tag + (arab(s) ? '.arab' : ''), { dir: 'auto', lang: arab(s) ? 'ar' : null }, s);

function tanyaPengguna(soalan, ya, tidak = 'Batal', bahaya = false) {
  return new Promise((ok) => {
    const tutup = (v) => { ok(v); kotak.close(); };
    kotak.replaceChildren(el('p', null, soalan), el('div.deret', null,
      el(bahaya ? 'button.bahaya' : 'button.utama', { onclick: () => tutup(true) }, ya),
      el('button', { onclick: () => tutup(false) }, tidak)));
    kotak.onclose = () => ok(false);
    kotak.showModal();
  });
}

function muatTurun(nama, kandungan, jenis) {
  const a = el('a', { href: URL.createObjectURL(new Blob([kandungan], { type: jenis })), download: nama });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

// ---- pemain audio ----
const pemain = { bunyi: new Audio(), giliran: 0, hingga: Infinity };
pemain.berhenti = () => { pemain.giliran++; pemain.bunyi.pause(); };
pemain.main = async (id, t, lama = Infinity) => {
  pemain.berhenti();
  const g = pemain.giliran;
  const segmen = await db.semua('segmen', id);
  t = Math.max(0, t);
  let i = segmen.findLastIndex((s) => s.mula <= t);
  const hingga = t + lama;
  const seterusnya = async () => {
    const s = segmen[i];
    if (g !== pemain.giliran || !s || s.mula >= hingga) return;
    const a = await db.ambil('audio', [id, s.no]);
    if (!a) return roti('Audio kelas ini sudah dibuang.');
    if (g !== pemain.giliran) return;
    URL.revokeObjectURL(pemain.bunyi.src);
    pemain.bunyi.src = URL.createObjectURL(new Blob([a.data], { type: 'audio/mpeg' }));
    const mula = Math.max(0, t - s.mula);
    pemain.bunyi.onloadedmetadata = () => { if (mula) pemain.bunyi.currentTime = mula; };
    pemain.bunyi.ontimeupdate = () => { if (s.mula + pemain.bunyi.currentTime >= hingga) pemain.berhenti(); };
    pemain.bunyi.onended = () => { i++; t = 0; seterusnya(); };
    await pemain.bunyi.play().catch(() => {});
  };
  await seterusnya();
};

// ---- halaman ----
async function utama() {
  const cari = el('input', { type: 'search', placeholder: 'Cari perkataan, kitab atau guru', 'aria-label': 'Cari semua kelas' });
  const hasil = el('div');
  let semua = (await db.semua('kelas')).sort((a, b) => b.tarikh - a.tarikh);
  for (const k of semua) if (k.status === 'rakam' && rakaman?.kelas.id !== k.id) { k.status = 'separuh'; await db.simpan('kelas', k); }
  let muat;
  const papar = async () => {
    const q = cari.value.trim();
    if (!semua.length) {
      return hasil.replaceChildren(el('div.nota', null, el('p', null, kunci()
        ? 'Belum ada kelas. Mula rakam, atau uji dahulu dengan rakaman kuliah lama.'
        : 'Sebelum kelas pertama, masukkan kunci Gemini percuma dalam Tetapan.')));
    }
    let baris = new Map();
    if (q) {
      muat ||= Promise.all(semua.map(async (k) => [k.id, await otak.bacaBaris(k.id)])).then((x) => new Map(x));
      baris = await muat;
      if (q !== cari.value.trim()) return;
    }
    const li = semua.map((k) => {
      let jumpa = [];
      if (q) {
        jumpa = baris.get(k.id).filter((b) => sepadan(b.teks + ' ' + (b.dalil?.rujukan || ''), q));
        const kepala = [k.kitab, k.bab, k.guru, k.ilmu, k.dhobit?.tajuk, k.dhobit?.ringkasan].join(' ');
        if (!jumpa.length && !sepadan(kepala, q)) return null;
      }
      const s = { rakam: 'Sedang rakam', separuh: 'Dhobit belum siap', siap: '' }[k.status];
      return el('li', null,
        el('a', { href: k.status === 'rakam' ? '#/rakam' : `#/kelas/${k.id}` }, el('strong', null, tajuk(k)),
          el('span.kecil', null, [k.guru, tarikh(k.tarikh), masa(k.tempoh || 0), s].filter(Boolean).join(', '))),
        jumpa.slice(0, 3).map((b) => el('a', { href: `#/kelas/${k.id}/${Math.floor(b.t)}` }, el('span.kecil', null, masa(b.t)), el('span.petikan', { dir: 'auto' }, b.teks))),
        jumpa.length > 3 && el('p.kecil', null, `${jumpa.length - 3} lagi dalam kelas ini`));
    }).filter(Boolean);
    hasil.replaceChildren(li.length ? el('ul.senarai', null, li) : el('p', null, `Tiada kelas menyebut "${q}".`));
  };
  let tunggu;
  cari.oninput = () => { clearTimeout(tunggu); tunggu = setTimeout(papar, 200); };
  isi.replaceChildren(
    el('h1', null, 'Pengajian kamu'),
    el('div.deret', null, rakaman
      ? el('a.butang.utama.penuh', { href: '#/rakam' }, 'Kembali ke rakaman')
      : el('a.butang.utama.penuh', { href: '#/baru' }, 'Kelas baru')),
    semua.length ? cari : '', hasil);
  await papar();
}

async function baru() {
  const lama = (await db.semua('kelas')).sort((a, b) => b.tarikh - a.tarikh);
  const pilihan = (id, m) => el('datalist', { id }, [...new Set(lama.map((k) => k[m]).filter(Boolean))].map((v) => el('option', { value: v })));
  const akhir = lama[0];
  const f = {
    kitab: el('input', { id: 'kitab', list: 'dk', placeholder: 'Matla\' al-Badrain', value: akhir?.kitab || '' }),
    bab: el('input', { id: 'bab', placeholder: 'Bab wuduk' }),
    guru: el('input', { id: 'guru', list: 'dg', placeholder: 'Nama ustaz', value: akhir?.guru || '' }),
    istilah: el('textarea', { id: 'istilah' }),
  };
  for (const [m, d] of [['kitab', 'dk'], ['guru', 'dg']]) f[m].setAttribute('list', d);
  const kotakIlmu = Object.keys(ILMU).map((i) => el('input', { type: 'checkbox', value: i, onchange: (e) => {
    f.istilah.value = e.target.checked ? tambahIlmu(f.istilah.value, i) : buangIlmu(f.istilah.value, i, dipilih());
  } }));
  const dipilih = () => kotakIlmu.filter((x) => x.checked).map((x) => x.value);
  const guna = (ilmu, istilah) => {
    for (const x of kotakIlmu) x.checked = ilmu.includes(x.value);
    f.istilah.value = istilah || ilmu.reduce(tambahIlmu, '');
  };
  const sama = () => lama.find((k) => k.kitab && k.kitab === f.kitab.value.trim());
  // Kitab yang pernah dipelajari membawa balik ilmu dan istilahnya.
  f.kitab.onchange = () => { const k = sama(); if (k) guna(senaraiIlmu(k.ilmu), k.istilah); };
  if (sama()) f.kitab.onchange(); else guna(akhir ? senaraiIlmu(akhir.ilmu) : ['Ceramah umum']);
  const kotakLoghat = Object.keys(LOGHAT).map((l) => el('input', { type: 'checkbox', value: l }));
  // Guru yang sama, loghat yang sama.
  f.guru.onchange = () => {
    const k = lama.find((x) => x.guru && x.guru === f.guru.value.trim());
    if (k) for (const x of kotakLoghat) x.checked = senaraiLoghat(k.loghat).includes(x.value);
  };
  f.guru.onchange();
  const data = () => ({ loghat: kotakLoghat.filter((x) => x.checked).map((x) => x.value).join('; '), ilmu: dipilih().join(', ') || 'Ceramah umum', kitab: f.kitab.value.trim(), bab: f.bab.value.trim(), guru: f.guru.value.trim(), istilah: f.istilah.value.trim() });
  const cipta = async () => {
    const k = { id: crypto.randomUUID(), tarikh: Date.now(), tempoh: 0, tanda: [], status: 'rakam', ...data() };
    navigator.storage?.persist?.();
    await db.simpan('kelas', k);
    return k;
  };
  const status = el('p', { role: 'status' });
  const jana = el('button', { onclick: async () => {
    jana.disabled = true; status.textContent = 'Mencari istilah bab ini';
    try {
      const t = await otak.janaIstilah(data());
      const ada = new Set(f.istilah.value.split(',').map((x) => normal(x)));
      f.istilah.value += ', ' + t.split(',').map((x) => x.trim()).filter((x) => x && !ada.has(normal(x))).join(', ');
      status.textContent = 'Istilah ditambah.';
    } catch (e) { status.textContent = e.message; }
    jana.disabled = false;
  } }, 'Tambah istilah bab ini');
  const mula = el('button.utama.penuh', { onclick: async () => {
    mula.disabled = true;
    const k = await cipta(), r = new Rakaman(k);
    try { await r.mula(); rakaman = r; location.hash = '#/rakam'; }
    catch (e) {
      await db.buangKelas(k.id); mula.disabled = false;
      status.textContent = e.name === 'NotAllowedError' ? 'Mic tidak dibenarkan. Benarkan mic untuk laman ini dalam tetapan browser, kemudian cuba lagi.' : `Mic tidak dapat dibuka: ${e.message}`;
    }
  } }, 'Mula rakam');
  const fail = el('input', { type: 'file', accept: 'audio/*,video/mp4', id: 'fail', onchange: async () => {
    if (!fail.files[0]) return;
    mula.disabled = fail.disabled = true;
    const k = await cipta();
    try {
      await importFail(k, fail.files[0], (t) => { status.textContent = t; });
      siapkan(k.id); location.hash = `#/kelas/${k.id}`;
    } catch (e) { await db.buangKelas(k.id); status.textContent = e.message; mula.disabled = fail.disabled = false; }
  } });
  isi.replaceChildren(
    el('h1', null, 'Kelas baru'),
    el('p.kecil', null, 'Lagi lengkap maklumat ini, lagi tepat pilihan perkataan.'),
    el('fieldset', null, el('legend', null, 'Ilmu (boleh pilih lebih daripada satu)'), kotakIlmu.map((x) => el('label.cip', null, x, x.value))),
    el('label', { htmlFor: 'kitab' }, 'Kitab'), f.kitab, pilihan('dk', 'kitab'),
    el('label', { htmlFor: 'bab' }, 'Bab'), f.bab,
    el('label', { htmlFor: 'guru' }, 'Guru'), f.guru, pilihan('dg', 'guru'),
    el('fieldset', null, el('legend', null, 'Loghat guru (biar kosong jika tidak pasti)'), kotakLoghat.map((x) => el('label.cip', null, x, x.value))),
    el('label', { htmlFor: 'istilah' }, 'Istilah yang mungkin disebut'), f.istilah,
    el('div.deret', null, jana),
    el('div.nota', null, 'Minta izin guru sebelum merakam. Biarkan skrin hidup sepanjang kelas.'),
    !kunci() && el('div.nota', null, 'Kunci Gemini belum ada. Rakaman tetap disimpan, tetapi transkrip menunggu kunci. ', el('a', { href: '#/tetapan' }, 'Masukkan kunci')),
    status, mula,
    el('label', { htmlFor: 'fail' }, 'Atau import audio kelas lama'), fail);
}

function halamanRakam() {
  if (!rakaman) { location.replace('#/'); return; }
  const r = rakaman;
  document.body.classList.add('rakam');
  const jam = el('span.jam'), aras = el('i'), amaran = el('p.amaran', { hidden: true }), giliran = el('p.kecil');
  const senarai = el('div', { 'aria-live': 'off' });
  const salah = { mic: '', talian: '', ralat: '', skrin: '' };
  const papar = () => { const t = salah.ralat || salah.mic || salah.talian || salah.skrin; amaran.textContent = t; amaran.hidden = !t; };
  const tambah = (baris) => {
    const bawah = innerHeight + scrollY > document.body.scrollHeight - 160;
    senarai.append(...baris.map((b) => el('.baris', null, el('span.kecil', null, masa(b.t)), el('.teks', null, teksRagu(b), dalilEl(b.dalil, 'live')))));
    if (bawah) scrollTo({ top: document.body.scrollHeight });
  };
  const kemasGiliran = () => {
    const n = r.beratur.length;
    giliran.textContent = n > 1 ? `${n} potongan audio menunggu transkrip` : senarai.children.length ? '' : 'Teks pertama keluar selepas kira-kira setengah minit.';
  };
  const dengar = {
    baris: (e) => tambah(e.detail), giliran: kemasGiliran,
    mic: (e) => { salah.mic = e.detail ? '' : 'Mic terputus. Sedang cuba sambung semula. Pastikan app ini di skrin.'; papar(); },
    talian: (e) => { salah.talian = e.detail; papar(); },
    ralat: (e) => { salah.ralat = e.detail; papar(); },
    skrin: () => { salah.skrin = 'Skrin mungkin terpadam sendiri. Panjangkan masa skrin dalam tetapan telefon.'; papar(); },
  };
  Object.entries(dengar).forEach(([n, f]) => r.addEventListener(n, f));
  const detik = setInterval(() => { jam.textContent = masa(r.masa); aras.style.transform = `scaleX(${Math.min(1, r.aras * 8)})`; }, 200);
  bersihkan = () => { clearInterval(detik); document.body.classList.remove('rakam'); Object.entries(dengar).forEach(([n, f]) => r.removeEventListener(n, f)); };
  const tamat = el('button.tamat', { onclick: async () => {
    if (!await tanyaPengguna('Tamatkan kelas dan siapkan dhobit?', 'Tamatkan kelas', 'Terus rakam')) return;
    tamat.disabled = true;
    await r.tamat(); rakaman = null;
    siapkan(r.kelas.id); location.replace(`#/kelas/${r.kelas.id}`);
  } }, 'Tamat');
  isi.replaceChildren(
    el('.papan', null, el('.atas', null, el('span', null, tajuk(r.kelas)), jam), el('.aras', { 'aria-hidden': 'true' }, aras), amaran, giliran),
    senarai,
    el('.kawal', null, el('button.penting', { onclick: async () => { roti(`Ditanda penting pada ${masa(await r.tanda())}`); navigator.vibrate?.(40); } }, 'Penting!'), tamat));
  tambah(r.baris); kemasGiliran();
}

function teksRagu(b, tekan) {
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

function dalilEl(d, ringkas) {
  if (!d) return null;
  if (d.status === 'pendek') return el('p.kecil', null, 'Terlalu pendek untuk dipadankan dengan mushaf.');
  if (ringkas && d.status === 'padan') return ringkas === 'live' ? el('p.kecil', null, `Sepadan dengan ${d.rujukan}`)
    : el('details', null, el('summary.kecil', null, `Sepadan dengan ${d.rujukan}. Lihat teks mushaf`), dalilEl(d));
  return d.status === 'padan'
    ? el('.dalil', null, el('p.arab', { lang: 'ar', dir: 'rtl' }, d.mushaf), el('p.kecil', null, `${d.rujukan}, teks mushaf`))
    : el('.dalil.semak', null, el('p.kecil', null, 'Belum disahkan. Semak dengan guru.'));
}

async function siapkan(id) {
  if (otak.sedangSiapkan(id)) return;
  const lapor = (t, ralat) => { kerja.set(id, { t, ralat }); dispatchEvent(new CustomEvent('kerja', { detail: id })); };
  try { await otak.siapkan(id, lapor); kerja.delete(id); dispatchEvent(new CustomEvent('kerja', { detail: id })); }
  catch (e) { lapor(e.message, true); }
}

async function kelas(id, kepada) {
  let k = await db.ambil('kelas', id);
  if (!k) { isi.replaceChildren(el('h1', null, 'Kelas tidak dijumpai'), el('a', { href: '#/' }, 'Kembali ke senarai')); return; }
  let tab = kepada != null || !k.dhobit ? 'transkrip' : 'dhobit';
  let baris = [];
  const badan = el('div'), kemajuan = el('div', { role: 'status' }), kepala = el('div');
  const main = (t, lama) => pemain.main(id, t, lama);
  const minit = (t) => el('button.minit', { onclick: () => main(t - 1), 'aria-label': `Dengar dari ${masa(t)}` }, masa(t));

  const simpanBaris = async (b, baru) => {
    const [stor, no, i] = b.kunci;
    try { await sedia(); baru.dalil = semakDalil(baru.jenis, baru.teks); } catch { /* kekalkan */ }
    await db.ubah(stor, [id, no], (v) => { v.baris[i] = { t: b.t, teks: baru.teks, jenis: baru.jenis, ragu: baru.ragu, dalil: baru.dalil, asal: baru.asal }; return v; });
    await muat();
  };
  const ingat = (salah, betul) => {
    const kid = normal(salah) + '>' + normal(betul);
    if (!normal(salah) || !normal(betul) || normal(salah) === normal(betul) || betul.split(/\s+/).length > 3) return;
    return db.ubah('ingatan', kid, (v) => ({ id: kid, salah, betul, kali: (v?.kali || 0) + 1 }));
  };
  const semakRagu = (b, r) => {
    const pilih = async (betul) => {
      betul = betul.trim(); if (!betul) return;
      kotak.close();
      if (betul === r.kata) await Promise.all(r.pilihan.slice(0, 1).map((p) => ingat(p, betul))); else await ingat(r.kata, betul);
      await simpanBaris(b, betulkan(b, r.kata, betul));
      roti(betul === r.kata ? 'Perkataan disahkan.' : 'Perkataan dibetulkan. App akan ingat.');
    };
    const lain = el('input', { id: 'lain', dir: 'auto', autocomplete: 'off' });
    const dengar = () => main(b.t - 1, 9);
    kotak.replaceChildren(
      el('p', { dir: 'auto' }, b.teks),
      el('button', { onclick: dengar }, 'Dengar semula'),
      el('.pilih', null, [r.kata, ...r.pilihan].map((p) => el('button', { dir: 'auto', onclick: () => pilih(p) }, p))),
      el('form', { onsubmit: (e) => { e.preventDefault(); pilih(lain.value); } },
        el('label', { htmlFor: 'lain' }, 'Atau tulis yang betul'), lain,
        el('div.deret', null, el('button.utama', null, 'Simpan'), el('button', { type: 'button', onclick: () => kotak.close() }, 'Tutup'))));
    kotak.onclose = pemain.berhenti;
    kotak.showModal(); dengar();
  };
  const ubahBaris = (b) => {
    const t = el('textarea', { id: 'ubah', dir: 'auto', value: b.teks });
    kotak.replaceChildren(el('label', { htmlFor: 'ubah' }, 'Ubah ayat'), t,
      b.asal && el('p.kecil', { dir: 'auto' }, `Asal: ${b.asal}`),
      el('div.deret', null,
        el('button.utama', { onclick: async () => {
          const teks = t.value.trim(); if (!teks) return;
          kotak.close();
          await simpanBaris(b, { ...b, teks, asal: teks === b.teks ? b.asal : b.asal ?? b.teks, ragu: b.ragu.filter((r) => letakKata(teks, r.kata) >= 0) });
        } }, 'Simpan'),
        el('button', { onclick: () => main(b.t - 1, 20) }, 'Dengar'), el('button', { onclick: () => kotak.close() }, 'Tutup')));
    kotak.onclose = pemain.berhenti; kotak.showModal();
  };

  const transkrip = () => {
    const kena = otak.barisTanda(baris, k.tanda || []);
    const isiKena = new Set((k.dhobit?.isi || []).map((x) => x.t));
    const ragu = baris.reduce((a, b) => a + (b.ragu?.length || 0), 0);
    return [
      baris.length ? el('p.kecil', null, ragu ? `${ragu} perkataan ragu bertanda kuning. Tekan untuk dengar dan pilih.` : 'Tiada perkataan ragu.') : el('p', null, 'Transkrip belum ada.'),
      ...baris.map((b, i) => el('.baris' + (kena.has(i) || isiKena.has(b.t) ? '.kena' : ''), { 'data-t': b.t }, minit(b.t),
        el('.teks', null, teksRagu(b, (r) => semakRagu(b, r)), dalilEl(b.dalil, 'lipat'),
          el('button.ubah', { onclick: () => ubahBaris(b) }, 'Ubah')))),
    ];
  };
  const dhobit = () => {
    const d = k.dhobit;
    if (!d) return [el('p', null, 'Dhobit akan muncul di sini selepas transkrip siap.')];
    const bhg = (nama, senarai, isiEl) => senarai.length ? [el('h2', null, nama), el('ul', null, senarai.map((x) => el('li', null, el('div', { dir: 'auto' }, isiEl(x)), minit(x.t))))] : [];
    return [el('.kitab', null,
      d.point?.length > 0 && el('.point', null, el('h2', null, 'Point penting'),
        el('ol', null, d.point.map((x) => el('li', null, el('div', { dir: 'auto' }, x.teks), minit(x.t)))),
        el('div.deret', null, el('button.utama', { onclick: kongsiPoint }, 'Kongsi point'), el('button', { onclick: salinPoint }, 'Salin'))),
      !d.point && el('p.kecil', null, 'Kelas ini disusun sebelum ada point penting. Tekan "Susun semula dhobit" di bawah untuk mendapatkannya.'),
      el('h2', null, 'Ringkasan'), el('p', null, d.ringkasan),
      bhg('Isi penting', d.isi, (x) => x.teks),
      bhg('Istilah', d.istilah, (x) => [el('strong', null, x.istilah), ': ' + x.makna]),
      bhg('Dalil yang dibaca', d.dalil, (x) => [x.semak?.status === 'padan' ? null : teksEl(x.teks), dalilEl(x.semak || { status: 'semak' }), x.maksud && el('p', null, x.maksud)]),
      bhg('Soal jawab', d.soal_jawab, (x) => [el('strong', null, x.soalan), el('p', null, x.jawapan)]),
      bhg('Pesanan dan amalan', d.amalan, (x) => x.teks)),
    el('p.kecil', null, 'Dhobit ini disusun AI daripada rakaman. Rujuk guru sebelum beramal atau menyebarkannya.')];
  };
  const papar = () => {
    const j = kerja.get(id);
    kepala.replaceChildren(el('h1', null, tajuk(k)), el('p.kecil', null, [k.guru, k.ilmu, tarikh(k.tarikh), masa(k.tempoh || 0)].filter(Boolean).join(', ')));
    kemajuan.replaceChildren(...(j && !j.ralat ? [el('div.nota', null, j.t + '. Biarkan app terbuka.')]
      : j || k.status !== 'siap' ? [el('div.nota', null, el('p', null, j?.t || 'Dhobit kelas ini belum siap.'), el('button.utama', { onclick: () => siapkan(id) }, 'Siapkan dhobit'))] : []));
    const butangTab = (n, l) => el('button', { role: 'tab', 'aria-selected': String(tab === n), onclick: () => { tab = n; papar(); } }, l);
    badan.replaceChildren(el('.tab', { role: 'tablist' }, butangTab('dhobit', 'Dhobit'), butangTab('transkrip', 'Transkrip')),
      ...(tab === 'dhobit' ? dhobit() : transkrip()),
      el('h2', null, 'Urus kelas'),
      el('div.deret', null,
        baris.length > 0 && el('button', { onclick: kongsi }, 'Kongsi catatan'),
        k.status === 'siap' && !j && el('button', { onclick: async () => { await db.ubah('kelas', id, (v) => ({ ...v, status: 'separuh' })); await muat(); siapkan(id); } }, 'Susun semula dhobit'),
        !j && el('button', { onclick: async () => { if (await tanyaPengguna('Buang audio kelas ini? Transkrip dan dhobit kekal, tetapi kamu tidak boleh dengar semula.', 'Buang audio', 'Batal', true)) { await db.buangAudio(id); roti('Audio dibuang.'); } } }, 'Buang audio'),
        !j && el('button.bahaya', { onclick: async () => { if (await tanyaPengguna('Padam kelas ini bersama audio, transkrip dan dhobit?', 'Padam kelas', 'Batal', true)) { await db.buangKelas(id); location.hash = '#/'; } } }, 'Padam kelas')));
  };
  const point = () => teksPoint(tajuk(k), [k.guru, tarikh(k.tarikh)].filter(Boolean).join(', '), k.dhobit.point);
  const salinPoint = async () => {
    try { await navigator.clipboard.writeText(point()); roti('Point disalin. Tampal di mana-mana.'); }
    catch { roti('Point tidak dapat disalin. Guna "Kongsi catatan".'); }
  };
  const kongsiPoint = async () => {
    if (!navigator.share) return salinPoint();
    try { await navigator.share({ text: point() }); } catch (e) { if (e.name !== 'AbortError') await salinPoint(); }
  };
  const kongsi = async () => {
    const t = catatan(k, baris);
    const fail = new File([t], `${tajuk(k).replace(/[^\p{L}\p{N}]+/gu, '-')}.txt`, { type: 'text/plain' });
    if (navigator.canShare?.({ files: [fail] })) await navigator.share({ files: [fail], title: tajuk(k) }).catch(() => {});
    else muatTurun(fail.name, t, 'text/plain');
  };
  const muat = async () => { [k, baris] = await Promise.all([db.ambil('kelas', id), otak.bacaBaris(id)]); papar(); };
  const kemas = async (e) => {
    if (e.detail !== id) return;
    const dulu = k.dhobit;
    if (kotak.open) return; // jangan tukar halaman ketika sedang menyemak
    await muat();
    if (k.dhobit && !dulu) { tab = 'dhobit'; papar(); }
  };
  addEventListener('kerja', kemas);
  bersihkan = () => { removeEventListener('kerja', kemas); pemain.berhenti(); };
  isi.replaceChildren(kepala, kemajuan, badan);
  await muat();
  if (kepada != null) {
    const s = [...badan.querySelectorAll('[data-t]')].find((x) => Math.floor(x.dataset.t) === kepada);
    s?.classList.add('sorot'); s?.scrollIntoView({ block: 'center' });
  }
}

function catatan(k, baris) {
  const d = k.dhobit;
  const b = [tajuk(k), [k.guru, tarikh(k.tarikh)].filter(Boolean).join(', '), ''];
  const bhg = (n, s, f) => { if (s?.length) b.push(n, ...s.map((x) => `- ${f(x)} (${masa(x.t)})`), ''); };
  if (d) {
    bhg('Point penting', d.point, (x) => x.teks);
    b.push('Ringkasan', d.ringkasan, '');
    bhg('Isi penting', d.isi, (x) => x.teks);
    bhg('Istilah', d.istilah, (x) => `${x.istilah}: ${x.makna}`);
    bhg('Dalil yang dibaca', d.dalil, (x) => x.semak?.status === 'padan' ? `${x.semak.mushaf} [${x.semak.rujukan}]` : `${x.teks} [${x.semak?.status === 'pendek' ? 'terlalu pendek untuk dipadankan' : 'belum disahkan, semak dengan guru'}]`);
    bhg('Soal jawab', d.soal_jawab, (x) => `${x.soalan} ${x.jawapan}`);
    bhg('Pesanan dan amalan', d.amalan, (x) => x.teks);
    b.push(PESANAN, '');
  }
  b.push('Transkrip', ...baris.map((x) => `${masa(x.t)}  ${tandaRagu(x.teks, x.ragu)}`));
  return b.join('\n');
}

async function tetapan() {
  const k = el('input', { id: 'kunci', type: 'password', value: kunci(), autocomplete: 'off', placeholder: 'Tampal kunci di sini' });
  const status = el('p', { role: 'status' });
  const ingatan = (await db.semua('ingatan')).sort((a, b) => b.kali - a.kali);
  const guna = await navigator.storage?.estimate?.();
  const tapis = el('input', { type: 'checkbox', checked: localStorage.getItem('tapis') === '1', onchange: () => localStorage.setItem('tapis', tapis.checked ? '1' : '0') });
  const simpan = async (e) => {
    e.preventDefault();
    const v = k.value.trim();
    if (!v) { localStorage.removeItem('kunci'); status.textContent = 'Kunci dibuang.'; return; }
    status.textContent = 'Menguji kunci';
    try { const m = await ujiKunci(v); localStorage.setItem('kunci', v); status.textContent = `Kunci berfungsi. Enjin live: ${m.ringan[0]}. Enjin dengar semula: ${m.kuat[0]}.`; }
    catch (x) {
      if (x.jenis === 'talian') { localStorage.setItem('kunci', v); status.textContent = 'Kunci disimpan, tetapi belum diuji kerana tiada internet.'; }
      else status.textContent = x.message;
    }
  };
  const pulih = el('input', { type: 'file', id: 'pulih', accept: 'application/json,.json', onchange: async () => {
    try { await db.pulih(JSON.parse(await pulih.files[0].text())); roti('Sandaran dipulihkan.'); tetapan(); } catch (e) { roti(e instanceof SyntaxError ? 'Fail ini bukan sandaran TalaqqiPro.' : e.message); }
  } });
  isi.replaceChildren(
    el('h1', null, 'Tetapan'),
    el('h2', null, 'Kunci Gemini percuma'),
    el('p', null, 'Ambil kunci di ', el('a', { href: 'https://aistudio.google.com/apikey', target: '_blank', rel: 'noopener' }, 'Google AI Studio'), ' dengan akaun Google. Jangan hidupkan billing pada projek itu, supaya kos kekal 0.'),
    el('form', { onsubmit: simpan }, el('label', { htmlFor: 'kunci' }, 'Kunci'), k, el('div.deret', null, el('button.utama', null, 'Simpan dan uji'))), status,
    el('div.nota', null, 'Kunci disimpan dalam telefon ini sahaja. Audio dihantar kepada Google untuk ditranskrip, dan Google boleh menggunakan data tier percuma untuk menambah baik produknya. Jangan rakam perkara sulit.'),
    el('h2', null, 'Mic'),
    el('label.semak', null, tapis, 'Tapis bunyi kipas dan aircond'),
    el('p.kecil', null, 'Cuba jika tempat bising. Tutup semula jika suara ustaz dari jauh menjadi putus-putus.'),
    el('h2', null, 'Pembetulan yang app ingat'),
    ingatan.length ? el('ul.senarai', null, ingatan.map((i) => el('li.deret', null, el('span', { dir: 'auto' }, `${i.salah} menjadi ${i.betul}`), el('button', { onclick: async () => { await db.buang('ingatan', i.id); tetapan(); } }, 'Lupakan')))) : el('p', null, 'Belum ada. App belajar setiap kali kamu membetulkan perkataan ragu.'),
    el('h2', null, 'Sandaran'),
    el('p', null, 'Semua kelas berada dalam telefon ini sahaja. Simpan sandaran selalu. Audio tidak termasuk.', guna?.usage ? ` Ruang digunakan: ${Math.round(guna.usage / 1048576)} MB.` : ''),
    el('div.deret', null, el('button', { onclick: async () => muatTurun(`talaqqipro-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(await db.sandaran()), 'application/json') }, 'Muat turun sandaran')),
    el('label', { htmlFor: 'pulih' }, 'Pulihkan daripada fail'), pulih,
    el('p.kecil', null, 'Teks Al-Quran: The Noble Qur\'an Encyclopedia (quranenc.com) melalui quran-json, CC BY 4.0. Pengekod MP3: lamejs, LGPL 3.0.'));
}

async function laluan() {
  bersihkan(); bersihkan = () => {};
  if (kotak.open) kotak.close();
  const [, h, id, t] = location.hash.split('/');
  try {
    if (h === 'baru') await (rakaman ? location.replace('#/rakam') : baru());
    else if (h === 'rakam') halamanRakam();
    else if (h === 'kelas') await kelas(id, t == null ? null : Number(t));
    else if (h === 'tetapan') await tetapan();
    else await utama();
  } catch (e) { isi.replaceChildren(el('h1', null, 'Halaman gagal dibuka'), el('p', null, e.message)); }
  if (t == null) scrollTo(0, 0);
}
addEventListener('hashchange', laluan);
addEventListener('beforeunload', (e) => { if (rakaman) e.preventDefault(); });
navigator.serviceWorker?.register('sw.js');
laluan();
