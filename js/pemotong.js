// Potong audio pada tempat senyap, supaya perkataan tidak terbelah dua.
export class Pemotong {
  constructor(sr, { min = 15, max = 25, jeda = 0.5 } = {}) {
    this.sr = sr;
    this.bingkai = Math.round(sr * 0.1);
    this.min = Math.round(min * 10);
    this.max = Math.round(max * 10);
    this.jeda = Math.round(jeda * 10);
    this.sampel = [];   // bingkai 100ms
    this.kuat = [];     // RMS setiap bingkai
    this.baki = new Float32Array(0);
    this.jumlah = 0;    // sampel yang sudah dikeluarkan
  }

  masuk(pcm) {
    const semua = new Float32Array(this.baki.length + pcm.length);
    semua.set(this.baki);
    semua.set(pcm, this.baki.length);
    const keluar = [];
    let i = 0;
    for (; i + this.bingkai <= semua.length; i += this.bingkai) {
      const b = semua.slice(i, i + this.bingkai);
      this.sampel.push(b);
      this.kuat.push(rms(b));
      const n = this.cariPotongan();
      if (n) keluar.push(this.keluarkan(n));
    }
    this.baki = semua.slice(i);
    return keluar;
  }

  cariPotongan() {
    const n = this.kuat.length;
    if (n < this.min) return 0;
    const purata = this.kuat.reduce((a, b) => a + b, 0) / n;
    const ekor = this.kuat.slice(-this.jeda);
    if (ekor.every((k) => k < purata * 0.3)) return n - Math.floor(this.jeda / 2);
    if (n < this.max) return 0;
    let terbaik = n, rendah = Infinity;
    for (let i = this.min; i <= n - 3; i++) {
      const t = this.kuat[i] + this.kuat[i + 1] + this.kuat[i + 2];
      if (t < rendah) { rendah = t; terbaik = i + 1; }
    }
    return terbaik;
  }

  keluarkan(n, ekstra = new Float32Array(0)) {
    const b = this.sampel.splice(0, n);
    const k = this.kuat.splice(0, n);
    const pcm = new Float32Array(b.length * this.bingkai + ekstra.length);
    b.forEach((x, i) => pcm.set(x, i * this.bingkai));
    pcm.set(ekstra, b.length * this.bingkai);
    const mula = this.jumlah / this.sr;
    this.jumlah += pcm.length;
    return { pcm, mula, tempoh: pcm.length / this.sr, puncakRms: k.length ? Math.max(...k) : rms(ekstra) };
  }

  tamat() {
    if (!this.sampel.length && !this.baki.length) return null;
    const s = this.keluarkan(this.sampel.length, this.baki);
    this.baki = new Float32Array(0);
    return s;
  }
}

export function rms(a) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * a[i];
  return a.length ? Math.sqrt(s / a.length) : 0;
}

// Kuatkan suara yang jauh. Had 8x supaya bunyi latar tidak melampau.
export function kuatkan(pcm) {
  let puncak = 0;
  for (let i = 0; i < pcm.length; i++) puncak = Math.max(puncak, Math.abs(pcm[i]));
  const g = puncak ? Math.min(8, Math.max(1, 0.8 / puncak)) : 1;
  const out = new Int16Array(pcm.length);
  for (let i = 0; i < pcm.length; i++) out[i] = Math.max(-1, Math.min(1, pcm[i] * g)) * 32767;
  return out;
}
