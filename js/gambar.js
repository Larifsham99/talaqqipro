// Kecilkan gambar muka kitab dan nilai sama ada ia cukup jelas untuk dibaca.
const SISI = 2200, SISI_NILAI = 1600, PETAK = 32;

export const MASALAH = { gelap: 'gelap', kabur: 'kabur atau bergoyang' };

const persentil = (a, p) => a.sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];

// kelabu: kecerahan 0-255. Ketajaman ialah lompatan terbesar antara piksel berjiran
// berbanding beza dakwat dan kertas; arah yang lebih lemah dipakai supaya goyangan dikesan.
export function nilaiGambar(kelabu, lebar, tinggi) {
  const cerah = [], tajam = [];
  for (let y = 0; y + PETAK < tinggi; y += PETAK) for (let x = 0; x + PETAK < lebar; x += PETAK) {
    let min = 255, maks = 0, dx = 0, dy = 0;
    for (let j = y; j < y + PETAK; j++) for (let i = x, k = j * lebar + x; i < x + PETAK; i++, k++) {
      const v = kelabu[k];
      if (v < min) min = v;
      if (v > maks) maks = v;
      dx = Math.max(dx, Math.abs(v - kelabu[k + 1]));
      dy = Math.max(dy, Math.abs(v - kelabu[k + lebar]));
    }
    cerah.push(maks);
    if (maks - min > 40) tajam.push(Math.min(dx, dy) / (maks - min));
  }
  const kertas = cerah.length ? persentil(cerah, 0.75) : 255;
  const ketajaman = tajam.length ? persentil(tajam, 0.5) : 0;
  const masalah = [];
  if (kertas < 90) masalah.push('gelap');
  // Tiada petak berkontras: muka kosong atau terlalu kabur untuk dilihat.
  else if (tajam.length < cerah.length * 0.02 || ketajaman < 0.2) masalah.push('kabur');
  return { masalah, kertas, ketajaman };
}

function lukis(imej, sisi) {
  const s = Math.min(1, sisi / Math.max(imej.width, imej.height));
  const c = document.createElement('canvas');
  c.width = Math.round(imej.width * s); c.height = Math.round(imej.height * s);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(imej, 0, 0, c.width, c.height);
  return [c, g];
}

export async function sediaGambar(fail) {
  let imej;
  try { imej = await createImageBitmap(fail, { imageOrientation: 'from-image' }); }
  catch { throw new Error(`"${fail.name}" tidak dapat dibuka. Guna gambar JPG atau PNG.`); }
  const [kecil, g] = lukis(imej, SISI_NILAI);
  const d = g.getImageData(0, 0, kecil.width, kecil.height).data;
  const kelabu = new Uint8Array(kecil.width * kecil.height);
  for (let i = 0; i < kelabu.length; i++) kelabu[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
  const { masalah } = nilaiGambar(kelabu, kecil.width, kecil.height);
  const [besar] = lukis(imej, SISI);
  imej.close();
  const blob = await new Promise((ok) => besar.toBlob(ok, 'image/jpeg', 0.85));
  if (!blob) throw new Error(`"${fail.name}" terlalu besar untuk telefon ini.`);
  return { data: await blob.arrayBuffer(), masalah };
}
