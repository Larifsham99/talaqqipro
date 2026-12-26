import * as db from './db.js';
import { tanya, RalatGemini } from './gemini.js';
import { cantum, tempohMp3 } from './mp3.js';
import { SEBUTAN_DEKAT } from './istilah.js';
import { petunjukLoghat } from './loghat.js';
import { tandaBeza, letakKata, saat, normal, perkataan, tandaRagu } from './teks.js';
import * as quran from './quran.js';
import { teksRujukan } from './kitab.js';

const T = (type, x) => ({ type, ...x });
const S = T('STRING'), N = T('INTEGER');
const senarai = (items) => T('ARRAY', { items });
const objek = (properties, required = Object.keys(properties)) => T('OBJECT', { properties, required });

const SKEMA_BARIS = objek({
  baris: senarai(objek({
    mula: T('STRING', { description: 'MM:SS dari awal audio ini' }),
    teks: S,
    jenis: T('STRING', { enum: ['biasa', 'quran', 'hadis', 'arab'] }),
    ragu: senarai(objek({ kata: S, pilihan: senarai(S) })),
  })),
});

export function arahanTranskrip(kelas, ingatan, teksKitab = '') {
  const pernah = ingatan.slice().sort((a, b) => b.kali - a.kali).slice(0, 80).map((i) => `${i.salah} => ${i.betul}`).join('; ');
  return `Kamu jurutulis pengajian talaqqi di Malaysia. Transkrip audio kata demi kata.

Konteks kelas
Ilmu: ${kelas.ilmu}. Kitab: ${kelas.kitab || 'tidak dinyatakan'}. Bab: ${kelas.bab || 'tidak dinyatakan'}. Guru: ${kelas.guru || 'tidak dinyatakan'}.
${petunjukLoghat(kelas.loghat)}
Istilah yang mungkin disebut: ${kelas.istilah}
${teksKitab ? `
Teks kitab yang sedang dipelajari, untuk rujukan ejaan matan dan istilah sahaja:
<<<
${teksKitab}
>>>
- Guru mungkin membaca sebahagian, melangkau, atau menyebut lain daripada kitab. Tulis apa yang kedengaran, bukan apa yang tertulis dalam kitab. Jangan masukkan ayat kitab yang guru tidak sebut.
- Jika bunyi berbeza daripada kitab, tulis ikut bunyi dan tanda ragu dengan perkataan kitab sebagai pilihan. (?) dalam teks kitab bermaksud bacaannya belum pasti.
` : ''}
Bahasa
- Guru bercampur Melayu (termasuk loghat) dan Arab, kadang Inggeris, bertukar pada bila-bila masa dalam satu ayat.
- Ucapan Melayu dan istilah serapan ditulis dalam rumi. Jangan terjemah.
- Loghat: jika hanya sebutan yang berubah, guna ejaan biasa supaya mudah dibaca dan dicari (contoh: "make" bermaksud makan ditulis makan). Jika perkataannya memang khas loghat, kekalkan (contoh: sokmo, royak, habaq).
- Kata nafi mengubah hukum. "dok" bermaksud tidak dalam Terengganu, tetapi sedang atau duduk dalam Utara dan Kelantan. "tok" bermaksud tidak dalam Kelantan, tetapi ini dalam Sarawak. Kekalkan perkataan itu seperti disebut, dan tanda ragu jika tidak jelas sama ada guru menafikan atau tidak.
- Matan kitab, ayat, hadis dan frasa Arab yang dibaca ditulis dalam huruf Arab.

Ketepatan
- Pilih perkataan ikut bunyi DAN maksud ayat serta bab. Sebutan yang selalu tertukar: ${SEBUTAN_DEKAT}.
- Istilah di atas ialah petunjuk ejaan sahaja. Jangan masukkan istilah yang tidak disebut.
- Jika tidak pasti sesuatu perkataan, tulis pilihan terbaik dalam teks dan senaraikan dalam "ragu": "kata" sama tepat seperti dalam teks, "pilihan" 1 hingga 3 kemungkinan lain. Lebih baik mengaku ragu daripada meneka diam-diam.
- Bahagian yang langsung tidak dapat didengar: tulis [tidak jelas].
- Guru sering melompat ke ilmu lain (contoh: daripada fiqh ke faraid, tasawuf atau sirah). Itu biasa. Bila topik berubah, pilih perkataan ikut topik semasa, bukan paksa kepada bab asal.
- Angka, pecahan dan bahagian (contoh: satu perenam, dua pertiga) mesti tepat seperti disebut. Jangan kira semula atau betulkan. Jika ragu, tanda ragu.
- Jangan tambah, ringkas, sambung ayat atau lengkapkan ayat Quran atau hadis daripada ingatan. Tulis hanya yang kedengaran.
- Jika tiada ucapan, pulangkan baris kosong [].
${kelas.ilmu.includes('Tajwid') ? `- Kelas ini menyentuh tajwid. Contoh bacaan, walaupun satu perkataan, ditulis dalam huruf Arab. Nama huruf yang disebut ditulis dalam rumi (contoh: nun, mim, qaf). Jika murid tersalah baca lalu guru membetulkan, tulis kedua-duanya seperti yang kedengaran.
` : ''}${pernah ? `- Pengguna pernah membetulkan (salah => betul). Guna hanya jika sesuai konteks: ${pernah}\n` : ''}
Bentuk
- Satu baris untuk satu ayat atau isi, lebih kurang 5 hingga 20 saat.
- jenis: "quran" jika membaca ayat Quran, "hadis" jika membaca teks hadis, "arab" untuk bacaan Arab lain seperti matan, "biasa" untuk syarahan. Asingkan bacaan Arab yang panjang kepada baris sendiri.`;
}

// Kemas jawapan model: masa menaik dalam julat, ragu yang benar-benar ada dalam teks.
export function kemas(data, dari, tempoh, skala = 1) {
  let lepas = 0;
  return (Array.isArray(data?.baris) ? data.baris : []).filter((b) => b?.teks?.trim()).map((b) => {
    lepas = Math.min(tempoh, Math.max(lepas, saat(b.mula) * skala));
    const teks = b.teks.trim();
    return {
      t: dari + lepas, teks, jenis: b.jenis || 'biasa',
      ragu: (b.ragu || []).filter((r) => letakKata(teks, r.kata) >= 0)
        .map((r) => ({ kata: r.kata, pilihan: [...new Set(r.pilihan || [])].filter((p) => p && p !== r.kata).slice(0, 4) })),
    };
  });
}

async function semakBaris(baris) {
  try { await quran.sedia(); } catch { return baris; }
  return baris.map((b) => ({ ...b, dalil: quran.semakDalil(b.jenis, b.teks) }));
}

const setia = async (kelas) => arahanTranskrip(kelas, await db.semua('ingatan'), await teksRujukan(kelas.kitabId));

export async function live(kelas, seg, sebelum) {
  const { data: mp3 } = await db.ambil('audio', [seg.kelasId, seg.no]);
  const { data } = await tanya({
    peranan: 'ringan', sistem: await setia(kelas), skema: SKEMA_BARIS, mp3: new Uint8Array(mp3),
    teks: (sebelum ? `Ucapan sejurus sebelum audio ini, untuk konteks sahaja, jangan ulang: "${sebelum.slice(-300)}"\n` : '') + 'Transkrip audio ini.',
  });
  return semakBaris(kemas(data, seg.mula, seg.tempoh));
}

const BLOK = 600;
export function bahagiBlok(segmen) {
  const out = [];
  for (const s of segmen) {
    const b = out.at(-1);
    if (b && b.tempoh + s.tempoh <= BLOK) { b.seg.push(s); b.tempoh += s.tempoh; } else out.push({ seg: [s], tempoh: s.tempoh });
  }
  return out;
}

async function dengarSemula(kelas, blok) {
  const audio = await Promise.all(blok.seg.map((s) => db.ambil('audio', [s.kelasId, s.no])));
  if (audio.some((a) => !a)) throw new RalatGemini('audio', 'Audio kelas ini sudah dibuang.');
  const mp3 = cantum(audio.map((a) => a.data));
  const dari = blok.seg[0].mula;
  const skala = blok.tempoh / tempohMp3(mp3.length);
  const sistem = await setia(kelas);
  const minta = async (peranan) => {
    const r = await tanya({ peranan, sistem, skema: SKEMA_BARIS, mp3, teks: 'Transkrip keseluruhan audio ini dari awal sampai akhir. Jangan langkau mana-mana bahagian.' });
    return { baris: kemas(r.data, dari, blok.tempoh, skala), model: r.model };
  };
  const { baris: akhir, model } = await minta('kuat');
  const perlu = blok.seg.filter((s) => s.status !== 'senyap');
  let draf = blok.seg.flatMap((s) => s.baris || []);
  // Kelas import atau live tercicir: minta telinga kedua supaya ada bandingan.
  if (perlu.filter((s) => s.status === 'siap').length < perlu.length * 0.8)
    draf = await minta('ringan').then((r) => r.baris, () => draf);
  return { baris: await semakBaris(tandaBeza(draf, akhir, await db.semua('ingatan'))), model };
}

const SKEMA_DHOBIT = objek({
  tajuk: S, ringkasan: S,
  point: senarai(objek({ teks: S, baris: N })),
  isi: senarai(objek({ teks: S, baris: N })),
  istilah: senarai(objek({ istilah: S, makna: S, baris: N })),
  dalil: senarai(objek({ jenis: T('STRING', { enum: ['quran', 'hadis'] }), teks: S, maksud: S, baris: N })),
  soal_jawab: senarai(objek({ soalan: S, jawapan: S, baris: N })),
  amalan: senarai(objek({ teks: S, baris: N })),
});

export async function bacaBaris(id) {
  const [akhir, segmen] = await Promise.all([db.semua('akhir', id), db.semua('segmen', id)]);
  const ada = new Set(akhir.flatMap((a) => a.segmen));
  return [
    ...akhir.flatMap((a) => a.baris.map((b, i) => ({ ...b, kunci: ['akhir', a.blok, i] }))),
    ...segmen.filter((s) => !ada.has(s.no)).flatMap((s) => (s.baris || []).map((b, i) => ({ ...b, draf: true, kunci: ['segmen', s.no, i] }))),
  ].sort((a, b) => a.t - b.t);
}

// Baris yang sedang disebut ketika butang Penting ditekan (tangan lewat ~5 saat).
export const barisTanda = (baris, tanda) => new Set(tanda.map((t) => {
  const i = baris.findLastIndex((b) => b.t <= Math.max(0, t - 5));
  return Math.max(0, i);
}));

const MAKS_POINT = 10;
// Lebih daripada had: yang ditanda murid didahulukan. Akhirnya ikut turutan kelas.
const pilihPoint = (point, baris, tanda) => point.filter((x) => x.teks?.trim())
  .sort((a, b) => tanda.has(b.baris) - tanda.has(a.baris)).slice(0, MAKS_POINT)
  .sort((a, b) => a.baris - b.baris)
  .map((x) => ({ ...x, teks: tandaRagu(x.teks.trim(), baris[x.baris].ragu) }));

export function tapisDhobit(d, baris, tanda = new Set()) {
  const semua = new Set(baris.flatMap((b) => perkataan(b.teks).map(normal)));
  const sahBaris = (x) => Number.isInteger(x.baris) && x.baris >= 0 && x.baris < baris.length;
  const s = (a) => (Array.isArray(a) ? a : []).filter(sahBaris).map((x) => ({ ...x, t: baris[x.baris].t }));
  return {
    tajuk: d.tajuk || '', ringkasan: d.ringkasan || '',
    point: pilihPoint(s(d.point), baris, tanda),
    isi: s(d.isi), istilah: s(d.istilah), soal_jawab: s(d.soal_jawab), amalan: s(d.amalan),
    dalil: s(d.dalil).filter((x) => {
      const w = perkataan(x.teks).map(normal);
      return w.length && w.filter((y) => semua.has(y)).length / w.length >= 0.6;
    }),
  };
}

export async function buatDhobit(kelas) {
  const baris = await bacaBaris(kelas.id);
  if (!baris.length) throw new RalatGemini('kosong', 'Tiada ucapan dapat ditranskrip daripada rakaman ini.');
  const tanda = barisTanda(baris, kelas.tanda || []);
  const { data } = await tanya({
    peranan: 'kuat', skema: SKEMA_DHOBIT,
    sistem: `Kamu menyusun dhobit (catatan pengajian) daripada transkrip kelas talaqqi. Tulis dalam Bahasa Melayu yang mudah.
- Guna HANYA apa yang ada dalam transkrip. Jangan tambah hukum, dalil, rujukan, nombor hadis, tahap hadis atau huraian daripada pengetahuan sendiri.
- Setiap butir mesti ada nombor baris asalnya.
- point: versi paling ringkas untuk ulang kaji, 5 hingga 10 butir ikut turutan kelas. Satu ayat pendek yang lengkap dan boleh difahami tanpa membaca yang lain. Dahulukan baris bertanda *, kemudian yang guru ulang atau tekankan. Kekalkan syarat dan pengecualian yang mengubah hukum. Jika isi kelas sedikit, beri kurang; jangan reka untuk mencukupkan.
- isi: perkara penting yang guru tekankan, ulang, atau susun. Baris bertanda * dipilih oleh murid, wajib masuk.
- istilah: istilah yang guru terangkan, dengan makna menurut guru.
- dalil: ayat Quran atau hadis yang dibaca. Salin teks tepat seperti transkrip. maksud: menurut guru, kosongkan jika tidak disebut.
- soal_jawab: soalan yang benar-benar ditanya dalam kelas. amalan: pesanan atau amalan yang guru suruh.
- Guru mungkin berloghat. Fahami maknanya dan tulis dhobit dalam bahasa baku. Berhati-hati dengan kata nafi loghat; jika tidak pasti guru menafikan atau tidak, tulis (?) pada butir itu.
${petunjukLoghat(kelas.loghat)}
- Kelas mungkin menyentuh beberapa ilmu. Jika begitu, mulakan setiap butir isi dengan nama ilmunya, contoh "Faraid: ...", dan susun mengikut ilmu.
- Angka dan pecahan disalin tepat seperti transkrip. Jangan kira sendiri.
- Jika guru menyebut khilaf, nyatakan kedua-dua pandangan. Senarai yang tiada isi dibiarkan kosong.
- Perkataan diikuti (?) masih diragui. Jangan bina hukum di atasnya; kekalkan tanda (?).`,
    teks: `Ilmu: ${kelas.ilmu}\nKitab: ${kelas.kitab}\nBab: ${kelas.bab}\nGuru: ${kelas.guru}\n\n` + baris.map((b, i) => `[${i}]${tanda.has(i) ? '*' : ''} ${tandaRagu(b.teks, b.ragu)}`).join('\n'),
  });
  const d = tapisDhobit(data, baris, tanda);
  try { await quran.sedia(); d.dalil = d.dalil.map((x) => ({ ...x, semak: quran.semakDalil(x.jenis, x.teks) })); } catch { /* tanpa mushaf: papar "semak" */ }
  return d;
}

const jalan = new Map();
// Dengar semula + dhobit. Boleh disambung: blok yang siap tidak diulang.
export function siapkan(id, lapor = () => {}) {
  if (!jalan.has(id)) jalan.set(id, (async () => {
    const kelas = await db.ambil('kelas', id);
    const segmen = await db.semua('segmen', id);
    const siap = new Set((await db.semua('akhir', id)).map((a) => a.blok));
    const blok = bahagiBlok(segmen);
    for (let i = 0; i < blok.length; i++) {
      const no = blok[i].seg[0].no;
      if (siap.has(no)) continue;
      lapor(`Dengar semula bahagian ${i + 1} daripada ${blok.length}`);
      const r = blok[i].seg.every((s) => s.status === 'senyap') ? { baris: [], model: '' } : await dengarSemula(kelas, blok[i]);
      await db.simpan('akhir', { kelasId: id, blok: no, segmen: blok[i].seg.map((s) => s.no), ...r });
    }
    lapor('Susun dhobit');
    const dhobit = await buatDhobit(await db.ambil('kelas', id));
    await db.ubah('kelas', id, (k) => k && { ...k, dhobit, status: 'siap' });
  })().finally(() => jalan.delete(id)));
  return jalan.get(id);
}
export const sedangSiapkan = (id) => jalan.has(id);

export async function janaIstilah(kelas) {
  const rujukan = await teksRujukan(kelas.kitabId);
  const { data } = await tanya({
    peranan: 'ringan', skema: objek({ istilah: senarai(S) }),
    sistem: 'Senaraikan istilah yang lazim disebut dalam bab pengajian yang diberi, untuk membantu ejaan transkrip. Ejaan rumi seperti digunakan di pondok dan masjid Malaysia. Istilah sahaja, tanpa huraian, 30 hingga 60 istilah. Jika teks kitab diberi, ambil istilah daripada teks itu dahulu.',
    teks: `Ilmu: ${kelas.ilmu}\nKitab: ${kelas.kitab}\nBab: ${kelas.bab}` + (rujukan && `\n\nTeks kitab:\n${rujukan}`),
  });
  return (data.istilah || []).join(', ');
}
