const STOR = { kelas: 'id', segmen: ['kelasId', 'no'], audio: ['kelasId', 'no'], akhir: ['kelasId', 'blok'], ingatan: 'id',
  kitab: 'id', muka: ['kitabId', 'no'], gambar: ['kitabId', 'no'] };
let janji;

function buka() {
  return (janji ||= new Promise((ok, gagal) => {
    const r = indexedDB.open('talaqqipro', 2);
    r.onupgradeneeded = () => Object.entries(STOR).forEach(([n, keyPath]) => {
      if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath });
    });
    r.onblocked = () => { janji = null; gagal(new Error('TalaqqiPro terbuka di tab lain. Tutup tab itu, kemudian buka semula app.')); };
    r.onsuccess = () => {
      r.result.onversionchange = () => { r.result.close(); janji = null; };
      ok(r.result);
    };
    r.onerror = () => { janji = null; gagal(r.error); };
  }));
}
async function tx(stor, mod, buat) {
  const db = await buka();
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

const SANDAR = ['kelas', 'segmen', 'akhir', 'ingatan', 'kitab', 'muka'];
export async function sandaran() {
  const isi = await Promise.all(SANDAR.map((s) => semua(s)));
  return { app: 'talaqqipro', versi: 2, ...Object.fromEntries(SANDAR.map((s, i) => [s, isi[i]])) };
}
export function pulih(d) {
  if (d?.app !== 'talaqqipro' || !Array.isArray(d.kelas)) throw new Error('Fail ini bukan sandaran TalaqqiPro.');
  const s = SANDAR;
  return tx(s, 'readwrite', (t) => { for (const n of s) for (const v of d[n] || []) t.objectStore(n).put(v); });
}
