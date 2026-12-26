import * as db from './db.js';
import * as kt from './kitab.js';
import { MASALAH, sediaGambar } from './gambar.js';
import { kunci } from './gemini.js';
import { betulkanCetak, letakKata, sepadan } from './teks.js';
import { isi, kotak, el, roti, teksRagu, dalilEl, tanyaPengguna } from './ui.js';

const nama = (k) => [k.kitab, k.bab].filter(Boolean).join(', ');
const jumlahRagu = (m) => m.baris.reduce((a, b) => a + b.ragu.length, 0);

export async function senaraiKitab() {
  const kitab = (await db.semua('kitab')).sort((a, b) => b.tarikh - a.tarikh);
  const muka = new Map(await Promise.all(kitab.map(async (k) => [k.id, await kt.semuaMuka(k.id)])));
  const cari = el('input', { type: 'search', placeholder: 'Cari dalam semua kitab', 'aria-label': 'Cari dalam semua kitab' });
  const hasil = el('div');
  const papar = () => {
    const q = cari.value.trim();
    const li = kitab.map((k) => {
      const mm = muka.get(k.id);
      const jumpa = q ? mm.flatMap((m, i) => m.baris.map((b, j) => ({ b, m, i, j })).filter((x) => sepadan(x.b.teks, q))) : [];
      if (q && !jumpa.length && !sepadan(nama(k), q)) return null;
      const ragu = mm.reduce((a, m) => a + jumlahRagu(m), 0), belum = mm.filter((m) => m.status !== 'siap').length;
      return el('li', null,
        el('a', { href: `#/kitab/${k.id}` }, el('strong', { dir: 'auto' }, nama(k)),
          el('span.kecil', null, [`${mm.length} muka`, belum && `${belum} belum dibaca`, ragu && `${ragu} perkataan ragu`].filter(Boolean).join(', '))),
        jumpa.slice(0, 5).map((x) => el('a', { href: `#/kitab/${k.id}/${x.m.no}/${x.j}` }, el('span.kecil', null, `Muka ${x.i + 1}`), el('span.petikan', { dir: 'auto' }, x.b.teks))),
        jumpa.length > 5 && el('p.kecil', null, `${jumpa.length - 5} lagi dalam kitab ini`));
    }).filter(Boolean);
    hasil.replaceChildren(li.length ? el('ul.senarai', null, li) : el('p', null, q ? `Tiada kitab menyebut "${q}".` : 'Belum ada kitab. Mulakan dengan bab yang sedang dipelajari.'));
  };
  cari.oninput = papar;
  const namaKitab = el('input', { id: 'nama-kitab', dir: 'auto', required: true }), bab = el('input', { id: 'nama-bab', dir: 'auto' });
  const tambah = async (e) => {
    e.preventDefault();
    if (!namaKitab.value.trim()) return;
    const k = { id: crypto.randomUUID(), tarikh: Date.now(), kitab: namaKitab.value.trim(), bab: bab.value.trim() };
    navigator.storage?.persist?.();
    await db.simpan('kitab', k);
    location.hash = `#/kitab/${k.id}`;
  };
  isi.replaceChildren(el('h1', null, 'Kitab Saya'),
    el('p.kecil', null, 'Gambar muka kitab disalin menjadi teks untuk dibaca, dicari, dan dirujuk ketika transkrip kelas.'),
    kitab.length ? cari : '', hasil,
    el('h2', null, 'Tambah kitab'),
    el('form', { onsubmit: tambah }, el('label', { htmlFor: 'nama-kitab' }, 'Nama kitab'), namaKitab,
      el('label', { htmlFor: 'nama-bab' }, 'Bab atau fasal'), bab, el('div.deret', null, el('button.utama', null, 'Teruskan'))));
  papar();
}

// Papar gambar asal, dizum pada tempat baris itu jika diketahui.
async function gambarEl(m, atas) {
  const g = await db.ambil('gambar', [m.kitabId, m.no]);
  if (!g) return el('p.kecil', null, 'Gambar asal tiada dalam telefon ini.');
  const url = URL.createObjectURL(new Blob([g.data], { type: 'image/jpeg' }));
  const img = el('img', { src: url, alt: 'Gambar asal muka kitab' });
  const bingkai = el('.gambar.besar', { tabindex: '0' }, img);
  const letak = () => {
    bingkai.scrollTop = atas == null ? 0 : img.offsetHeight * atas - bingkai.clientHeight / 2;
    bingkai.scrollLeft = img.offsetWidth; // tulisan Arab bermula dari kanan
  };
  img.onload = () => { URL.revokeObjectURL(url); letak(); };
  const zum = el('button', { type: 'button', onclick: () => { zum.textContent = bingkai.classList.toggle('besar') ? 'Kecilkan' : 'Besarkan'; letak(); } }, 'Kecilkan');
  return el('div', null, bingkai, el('div.deret', null, zum));
}

export async function halamanKitab(id, kepada, baris, pasangBersih) {
  const k = await db.ambil('kitab', id);
  if (!k) { isi.replaceChildren(el('h1', null, 'Kitab tidak dijumpai'), el('a', { href: '#/kitab' }, 'Kembali ke Kitab Saya')); return; }
  let hidup = true, muka = [], kemajuan = '', ralat = '';
  pasangBersih(() => { hidup = false; });
  const nota = el('div', { role: 'status' }), badan = el('div');

  const muat = async () => { muka = await kt.semuaMuka(id); if (hidup) papar(); };
  const baca = async () => {
    ralat = '';
    if (!kunci()) { ralat = 'Kunci Gemini belum ada. Gambar sudah disimpan. Masukkan kunci dalam Tetapan, kemudian tekan "Sambung baca".'; return papar(); }
    try { await kt.bacaKitab(id, (t) => { if (t) { kemajuan = t; if (hidup) papar(); } else muat(); }); }
    catch (e) { ralat = `${e.message} Muka yang siap tidak diulang.`; }
    kemajuan = '';
    await muat();
    // Muka yang ditambah ketika bacaan hampir tamat.
    if (hidup && !ralat && muka.some((m) => m.status === 'menunggu')) baca();
  };

  const masuk = async (fail, ganti) => {
    const senarai = [...fail].sort((a, b) => a.lastModified - b.lastModified);
    let gagal = '';
    for (const [i, f] of senarai.entries()) {
      nota.replaceChildren(el('div.nota', null, `Menyimpan gambar ${i + 1} daripada ${senarai.length}`));
      try { await kt.tambahMuka(id, await sediaGambar(f), ganti); }
      catch (e) { gagal = e.name === 'QuotaExceededError' ? 'Ruang telefon tidak cukup untuk menyimpan gambar.' : e.message; }
    }
    await muat();
    if (gagal) roti(gagal);
    if (muka.some((m) => m.status === 'menunggu')) baca();
  };
  const pilihFail = (label, sifat, ganti, utama) => {
    const f = el('input.sorok', { type: 'file', accept: 'image/*', tabindex: '-1', 'aria-hidden': 'true', ...sifat, onchange: async () => { const x = [...f.files]; f.value = ''; if (x.length) await masuk(x, ganti); } });
    return [el(utama ? 'button.utama' : 'button', { onclick: () => f.click() }, label), f];
  };

  const simpan = async (m, i, baru) => {
    baru = await kt.semakQuran(baru);
    let jadi = false;
    await kt.ubahMuka(m, (v) => { jadi = true; v.baris[i] = baru; return v; });
    if (!jadi) roti('Muka ini sudah berubah. Pembetulan tidak disimpan.');
    await muat();
  };
  const semakRagu = async (m, i, r) => {
    const b = m.baris[i];
    const pilih = async (betul) => {
      betul = betul.trim(); if (!betul) return;
      kotak.close();
      await simpan(m, i, betulkanCetak(b, r.kata, betul));
      roti(betul === r.kata ? 'Perkataan disahkan.' : 'Perkataan dibetulkan.');
    };
    const jelas = !r.kata.includes('[tidak jelas]');
    const lain = el('input', { id: 'lain', dir: 'auto', autocomplete: 'off', value: r.kata.replace('[tidak jelas]', '').trim() });
    const gambar = await gambarEl(m, b.atas);
    if (!hidup) return;
    kotak.replaceChildren(gambar,
      el('p', { dir: 'auto' }, teksRagu({ teks: b.teks, ragu: [r] })),
      el('.pilih', null, [...(jelas ? [r.kata] : []), ...r.pilihan].map((p) => el('button', { dir: 'auto', onclick: () => pilih(p) }, p))),
      el('form', { onsubmit: (e) => { e.preventDefault(); pilih(lain.value); } },
        el('label', { htmlFor: 'lain' }, 'Atau tulis yang betul'), lain,
        el('div.deret', null, el('button.utama', null, 'Simpan'), el('button', { type: 'button', onclick: () => kotak.close() }, 'Tutup'))));
    kotak.onclose = null; kotak.showModal();
  };
  const ubah = async (m, i) => {
    const b = m.baris[i], t = el('textarea', { id: 'ubah', dir: 'auto', value: b.teks });
    const gambar = await gambarEl(m, b.atas);
    if (!hidup) return;
    kotak.replaceChildren(gambar, el('label', { htmlFor: 'ubah' }, 'Ubah teks'), t,
      b.asal && el('p.kecil', { dir: 'auto' }, `Asal: ${b.asal}`),
      el('div.deret', null, el('button.utama', { onclick: async () => {
        const teks = t.value.replace(/\s+/g, ' ').trim(); if (!teks) return;
        kotak.close();
        await simpan(m, i, { ...b, teks, asal: teks === b.teks ? b.asal : b.asal ?? b.teks, ragu: b.ragu.filter((r) => letakKata(teks, r.kata) >= 0) });
      } }, 'Simpan'), el('button', { onclick: () => kotak.close() }, 'Tutup')));
    kotak.onclose = null; kotak.showModal();
  };
  const lihat = async (m) => {
    const gambar = await gambarEl(m);
    if (!hidup) return;
    kotak.replaceChildren(gambar, el('div.deret', null, el('button', { onclick: () => kotak.close() }, 'Tutup')));
    kotak.onclose = null; kotak.showModal();
  };
  const semula = async (m) => {
    if (m.baris.length && !await tanyaPengguna('Baca semula muka ini? Pembetulan kamu pada muka ini akan diganti.', 'Baca semula')) return;
    await kt.bacaSemula(m); await muat(); baca();
  };

  const mukaEl = (m, i) => {
    const siap = m.status === 'siap', r = jumlahRagu(m);
    const keadaan = {
      menunggu: 'Menunggu dibaca.',
      tahan: `Gambar ini nampak ${m.masalah.map((x) => MASALAH[x]).join(' dan ')}. Ambil semula supaya bacaannya tepat.`,
      gagal: m.ralat,
    }[m.status];
    return el('section.muka.kitab', { 'data-no': m.no }, el('h2', null, `Muka ${i + 1}`),
      keadaan && el('div.nota', null, keadaan),
      siap && m.kurang && el('div.nota', null, 'Satu bacaan menjumpai tulisan tepi yang tiada di sini. Semak dengan gambar.'),
      siap && m.sekali && el('div.nota', null, 'Muka ini dibaca sekali sahaja, jadi kesilapan mungkin tidak bertanda. Baca semula kemudian.'),
      siap && el('p.kecil', null, r ? `${r} perkataan ragu bertanda kuning. Tekan untuk semak dengan gambar.` : 'Tiada perkataan ragu.'),
      m.baris.map((b, j) => el(`.alinea.${b.jenis}`, { 'data-j': j }, teksRagu(b, siap ? (x) => semakRagu(m, j, x) : null), dalilEl(b.dalil, 'lipat'),
        siap && el('button.ubah', { onclick: () => ubah(m, j) }, 'Ubah'))),
      el('div.deret.kaki', null,
        el('button', { onclick: () => lihat(m) }, 'Lihat gambar'),
        m.status === 'tahan' && el('button', { onclick: async () => { await kt.bacaSemula(m); await muat(); baca(); } }, 'Baca juga'),
        pilihFail('Ganti gambar', {}, m, m.status === 'tahan'),
        (siap || m.status === 'gagal') && el('button', { onclick: () => semula(m) }, 'Baca semula'),
        i > 0 && el('button', { onclick: async () => { await kt.tukarSusunan(m, muka[i - 1]); await muat(); } }, 'Naikkan'),
        el('button.bahaya', { onclick: async () => { if (await tanyaPengguna(`Buang muka ${i + 1} bersama gambar dan teksnya?`, 'Buang muka', 'Batal', true)) { await db.buangMuka(id, m.no); await muat(); } } }, 'Buang')));
  };
  const papar = () => {
    if (!hidup) return;
    const tunggu = muka.some((m) => m.status === 'menunggu');
    nota.replaceChildren(...(kemajuan ? [el('div.nota', null, `${kemajuan}. Biarkan app terbuka.`)]
      : ralat || tunggu ? [el('div.nota', null, el('p', null, ralat || 'Ada muka yang belum dibaca.'), tunggu && el('button.utama', { onclick: baca }, 'Sambung baca'))] : []));
    badan.replaceChildren(...muka.map(mukaEl));
  };

  isi.replaceChildren(el('h1', { dir: 'auto' }, nama(k)),
    el('p.kecil', null, 'Satu muka satu gambar, tepat dari atas, dalam cahaya terang tanpa flash. Gambar dihantar kepada Google untuk dibaca.'),
    el('div.deret', null, pilihFail('Ambil gambar', { capture: 'environment' }, null, true), pilihFail('Pilih gambar', { multiple: true })),
    nota, badan,
    el('p.kecil', null, 'Teks ini disalin AI. Harakat tidak disemak dua kali. Rujuk kitab asal dan guru.'),
    el('h2', null, 'Urus kitab'),
    el('div.deret', null, el('button.bahaya', { onclick: async () => {
      if (await tanyaPengguna('Padam kitab ini bersama semua gambar dan teksnya?', 'Padam kitab', 'Batal', true)) { await db.buangKitab(id); location.hash = '#/kitab'; }
    } }, 'Padam kitab')));
  await muat();
  if (kt.sedangBaca(id)) { kemajuan = 'Sedang membaca'; papar(); baca(); }
  if (kepada != null) {
    const s = badan.querySelector(`[data-no="${Number(kepada)}"]`), b = s?.querySelector(`[data-j="${Number(baris)}"]`);
    b?.classList.add('sorot'); (b || s)?.scrollIntoView({ block: 'center' });
  }
}
