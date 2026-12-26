const STOR = { kelas: 'id', segmen: ['kelasId', 'no'], audio: ['kelasId', 'no'], akhir: ['kelasId', 'blok'], ingatan: 'id' };
// Pangkalan data berasingan. TalaqqiPro dan perpustakaan-fiqh berkongsi 'talaqqipro' pada domain yang sama;
// menaikkan versinya akan menghalang app yang belum dikemas kini daripada membuka kelas.
const STOR_KITAB = { kitab: 'id', muka: ['kitabId', 'no'], gambar: ['kitabId', 'no'] };
const janji = {};

function buka(nama, senarai) {
  return (janji[nama] ||= new Promise((ok, gagal) => {
    const r = indexedDB.open(nama, 1);
    r.onupgradeneeded = () => Object.entries(senarai).forEach(([n, keyPath]) => r.result.createObjectStore(n, { keyPath }));
    r.onsuccess = () => ok(r.result);
    r.onerror = () => { janji[nama] = null; gagal(r.error); };
  }));
}
async function tx(stor, mod, buat) {
  const db = await ([stor].flat()[0] in STOR_KITAB ? buka('talaqqipro-kitab', STOR_KITAB) : buka('talaqqipro', STOR));
  return new Promise((ok, gagal) => {
    const t = db.transaction(stor, mod);
    const r = buat(t);
    t.oncomplete = () => ok(r?.result);
    t.onerror = t.onabort = () => gagal(t.error);
  });
}
const julat = (id) => IDBKeyRange.bound([id, -Infinity], [id, Infinity]);

export const ambil = (s, k) => tx(s, 'readonly', (t) => t.objectStore(s).get(k));
export const simpan = (s, v) => tx(s, 'readwrite', (t) => t.objectStore(s).put(v));
export const buang = (s, k) => tx(s, 'readwrite', (t) => t.objectStore(s).delete(k));
export const semua = (s, id) => tx(s, 'readonly', (t) => t.objectStore(s).getAll(id ? julat(id) : undefined));

// Baca dan tulis dalam satu transaksi, supaya dua kerja serentak tidak saling menindih.
export const ubah = (s, k, f) => tx(s, 'readwrite', (t) => {
  const o = t.objectStore(s);
  const g = o.get(k);
  g.onsuccess = () => { const v = f(g.result); if (v) o.put(v); };
});

// Audio dan rekodnya mesti masuk bersama.
export const simpanSegmen = (seg, data) => tx(['segmen', 'audio'], 'readwrite', (t) => {
  t.objectStore('segmen').put(seg);
  t.objectStore('audio').put({ kelasId: seg.kelasId, no: seg.no, data });
});
export const buangKelas = (id) => tx(['kelas', 'segmen', 'audio', 'akhir'], 'readwrite', (t) => {
  t.objectStore('kelas').delete(id);
  for (const s of ['segmen', 'audio', 'akhir']) t.objectStore(s).delete(julat(id));
});
export const buangAudio = (id) => tx('audio', 'readwrite', (t) => { t.objectStore('audio').delete(julat(id)); });

// Muka dan gambarnya mesti masuk bersama.
export const simpanMuka = (muka, data) => tx(['muka', 'gambar'], 'readwrite', (t) => {
  t.objectStore('muka').put(muka);
  t.objectStore('gambar').put({ kitabId: muka.kitabId, no: muka.no, data });
});
export const buangMuka = (id, no) => tx(['muka', 'gambar'], 'readwrite', (t) => { for (const s of ['muka', 'gambar']) t.objectStore(s).delete([id, no]); });
export const buangKitab = (id) => tx(['kitab', 'muka', 'gambar'], 'readwrite', (t) => {
  t.objectStore('kitab').delete(id);
  for (const s of ['muka', 'gambar']) t.objectStore(s).delete(julat(id));
});

const SANDAR = ['kelas', 'segmen', 'akhir', 'ingatan'], SANDAR_KITAB = ['kitab', 'muka'];
export async function sandaran() {
  const nama = [...SANDAR, ...SANDAR_KITAB];
  const isi = await Promise.all(nama.map((s) => semua(s)));
  return { app: 'talaqqipro', versi: 2, ...Object.fromEntries(nama.map((s, i) => [s, isi[i]])) };
}
export async function pulih(d) {
  if (d?.app !== 'talaqqipro' || !Array.isArray(d.kelas)) throw new Error('Fail ini bukan sandaran TalaqqiPro.');
  for (const s of [SANDAR, SANDAR_KITAB])
    await tx(s, 'readwrite', (t) => { for (const n of s) for (const v of d[n] || []) t.objectStore(n).put(v); });
}
