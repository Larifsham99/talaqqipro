import * as db from './db.js';
import { Pemotong, rms } from './pemotong.js';
import { jadiMp3 } from './mp3.js';
import * as otak from './otak.js';

const SENYAP = 0.0015;
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

async function simpanPotongan(kelasId, no, s) {
  const senyap = s.puncakRms < SENYAP;
  const seg = { kelasId, no, mula: s.mula, tempoh: s.tempoh, status: senyap ? 'senyap' : 'menunggu', baris: [] };
  await db.simpanSegmen(seg, jadiMp3(s.pcm, s.sr).buffer);
  return seg;
}

export class Rakaman extends EventTarget {
  constructor(kelas) {
    super();
    this.kelas = kelas; this.no = 0; this.beratur = []; this.baris = [];
    this.tulis = Promise.resolve(); this.aktif = false; this.aras = 0; this.sampel = 0;
  }
  beritahu(jenis, data) { this.dispatchEvent(new CustomEvent(jenis, { detail: data })); }
  get masa() { return this.ctx ? this.sampel / this.ctx.sampleRate : 0; }

  async mula() {
    try { this.ctx = new AudioContext({ sampleRate: 16000 }); await this.pasang(); }
    catch (e) {
      if (e.name === 'NotAllowedError' || e.name === 'NotFoundError') { this.ctx?.close(); throw e; }
      this.ctx?.close(); // sesetengah browser menolak 16 kHz
      this.ctx = new AudioContext(); await this.pasang();
    }
    this.pemotong = new Pemotong(this.ctx.sampleRate);
    this.aktif = true;
    this.ctx.onstatechange = () => this.sambung();
    this.lihat = () => this.sambung();
    document.addEventListener('visibilitychange', this.lihat);
    this.jaga = setInterval(() => this.periksa(), 2000);
    this.akhirData = Date.now();
    this.kunciSkrin();
    this.kerjaLive();
  }

  async pasang() {
    const tapis = localStorage.getItem('tapis') === '1';
    this.strim = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: false, noiseSuppression: tapis, autoGainControl: true },
    });
    if (!this.nod) {
      await this.ctx.audioWorklet.addModule('js/pekerja-audio.js');
      this.nod = new AudioWorkletNode(this.ctx, 'tangkap', { channelCount: 1, channelCountMode: 'explicit' });
      this.nod.port.onmessage = (e) => this.data(e.data);
      const bisu = this.ctx.createGain(); bisu.gain.value = 0;
      this.nod.connect(bisu).connect(this.ctx.destination);
    }
    this.punca?.disconnect();
    this.punca = this.ctx.createMediaStreamSource(this.strim);
    this.punca.connect(this.nod);
    await this.ctx.resume();
  }

  data(pcm) {
    if (!this.aktif) return;
    this.akhirData = Date.now();
    this.sampel += pcm.length;
    this.aras = rms(pcm);
    for (const s of this.pemotong.masuk(pcm)) this.terima(s);
  }

  terima(s) {
    s.sr = this.ctx.sampleRate;
    const no = this.no++;
    this.tulis = this.tulis.then(async () => {
      const seg = await simpanPotongan(this.kelas.id, no, s);
      await db.ubah('kelas', this.kelas.id, (k) => k && { ...k, tempoh: s.mula + s.tempoh });
      if (seg.status === 'menunggu') this.beratur.push(seg);
      this.beritahu('giliran');
    }).catch((e) => this.beritahu('ralat', `Audio gagal disimpan: ${e.message}. Semak ruang telefon.`));
  }

  periksa() {
    const trek = this.strim?.getAudioTracks()[0];
    const putus = Date.now() - this.akhirData > 4000 || !trek || trek.readyState === 'ended' || trek.muted;
    if (putus !== this.putus) { this.putus = putus; this.beritahu('mic', !putus); }
    if (putus) this.sambung();
  }

  async sambung() {
    if (!this.aktif || document.hidden || this.sedangSambung) return;
    this.sedangSambung = true;
    try {
      this.kunciSkrin();
      if (this.ctx.state !== 'running') await Promise.race([this.ctx.resume(), tidur(1500)]);
      const t = this.strim.getAudioTracks()[0];
      if (t.readyState === 'ended' || Date.now() - this.akhirData > 4000) { t.stop(); await this.pasang(); }
    } catch { /* periksa() akan cuba lagi */ } finally { this.sedangSambung = false; }
  }

  async kunciSkrin() {
    try { if (!this.skrin || this.skrin.released) this.skrin = await navigator.wakeLock.request('screen'); }
    catch { this.beritahu('skrin', false); }
  }

  async kerjaLive() {
    while (this.aktif) {
      const seg = this.beratur[0];
      if (!seg) { await tidur(500); continue; }
      try {
        const baris = await otak.live(this.kelas, seg, this.baris.slice(-4).map((b) => b.teks).join(' '));
        await db.simpan('segmen', { ...seg, baris, status: 'siap' });
        this.beratur.shift(); this.baris.push(...baris);
        this.beritahu('baris', baris); this.beritahu('talian', '');
      } catch (e) {
        this.beritahu('talian', `${e.message} Rakaman tetap berjalan.`);
        if (['talian', 'kunci', 'habis', 'sibuk', 'laju'].includes(e.jenis)) await tidur(e.jenis === 'habis' ? 60000 : 5000);
        else { await db.simpan('segmen', { ...seg, status: 'gagal' }); this.beratur.shift(); }
      }
      this.beritahu('giliran');
    }
  }

  async tanda() {
    const t = this.masa;
    await db.ubah('kelas', this.kelas.id, (k) => k && { ...k, tanda: [...(k.tanda || []), t] });
    return t;
  }

  async tamat() {
    const s = this.pemotong.tamat();
    this.aktif = false;
    if (s) this.terima(s);
    clearInterval(this.jaga);
    document.removeEventListener('visibilitychange', this.lihat);
    this.strim.getTracks().forEach((t) => t.stop());
    this.skrin?.release?.();
    await this.tulis;
    await this.ctx.close();
    await db.ubah('kelas', this.kelas.id, (k) => k && { ...k, status: 'separuh' });
  }
}

export async function importFail(kelas, fail, lapor) {
  lapor('Membaca audio');
  const ctx = new OfflineAudioContext(1, 1, 16000);
  let a;
  try { a = await ctx.decodeAudioData(await fail.arrayBuffer()); }
  catch { throw new Error('Fail audio ini tidak dapat dibaca. Cuba MP3 atau M4A.'); }
  const sr = 16000, p = new Pemotong(sr);
  let no = 0;
  const simpan = async (s) => { if (s) { s.sr = sr; await simpanPotongan(kelas.id, no++, s); } };
  const saluran = Array.from({ length: a.numberOfChannels }, (_, i) => a.getChannelData(i));
  for (let i = 0; i < a.length; i += sr * 10) {
    const pcm = saluran[0].slice(i, i + sr * 10);
    for (const c of saluran.slice(1)) for (let j = 0; j < pcm.length; j++) pcm[j] += c[i + j];
    if (saluran.length > 1) for (let j = 0; j < pcm.length; j++) pcm[j] /= saluran.length;
    for (const s of p.masuk(pcm)) await simpan(s);
    lapor(`Menyimpan audio ${Math.min(100, Math.round((i / a.length) * 100))}%`);
    await tidur(0);
  }
  await simpan(p.tamat());
  await db.ubah('kelas', kelas.id, (k) => k && { ...k, tempoh: a.duration, status: 'separuh' });
}
