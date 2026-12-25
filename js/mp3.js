import { Mp3Encoder } from '../vendor/lamejs.js';
import { kuatkan } from './pemotong.js';

export const KBPS = 48;

export function jadiMp3(pcm, sr) {
  const enc = new Mp3Encoder(1, sr, KBPS);
  const i16 = kuatkan(pcm);
  const bahagian = [];
  for (let i = 0; i < i16.length; i += 1152) {
    const b = enc.encodeBuffer(i16.subarray(i, i + 1152));
    if (b.length) bahagian.push(new Uint8Array(b));
  }
  const akhir = enc.flush();
  if (akhir.length) bahagian.push(new Uint8Array(akhir));
  return cantum(bahagian);
}

export function cantum(senarai) {
  const out = new Uint8Array(senarai.reduce((a, b) => a + b.byteLength, 0));
  let i = 0;
  for (const b of senarai) { out.set(b instanceof Uint8Array ? b : new Uint8Array(b), i); i += b.byteLength; }
  return out;
}

export const tempohMp3 = (bait) => (bait * 8) / (KBPS * 1000);
