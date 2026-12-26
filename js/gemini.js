const ASAS = 'https://generativelanguage.googleapis.com/v1beta/';
const LALAI = { ringan: ['gemini-flash-lite-latest', 'gemini-flash-latest'], kuat: ['gemini-flash-latest', 'gemini-flash-lite-latest'] };
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

export const kunci = () => localStorage.getItem('kunci') || '';

export class RalatGemini extends Error {
  constructor(jenis, mesej) { super(mesej); this.jenis = jenis; }
}

async function panggil(laluan, badan, k = kunci()) {
  if (!k) throw new RalatGemini('kunci', 'Kunci Gemini belum dimasukkan. Buka Tetapan.');
  let r;
  try {
    r = await fetch(ASAS + laluan, {
      method: badan ? 'POST' : 'GET',
      headers: { 'x-goog-api-key': k, ...(badan && { 'content-type': 'application/json' }) },
      body: badan && JSON.stringify(badan),
      signal: AbortSignal.timeout?.(300000),
    });
  } catch { throw new RalatGemini('talian', 'Tiada internet. App akan sambung bila talian ada.'); }
  const d = await r.json().catch(() => ({}));
  if (r.ok) return d;
  const m = d.error?.message || `HTTP ${r.status}`;
  const butir = JSON.stringify(d.error?.details || '');
  if (r.status === 429) {
    const harian = /PerDay/i.test(butir) || /limit: 0\b/.test(m);
    const e = new RalatGemini(harian ? 'habis' : 'laju', harian ? 'Had percuma hari ini sudah habis. Sambung esok.' : 'Had seminit dicapai. App tunggu sebentar.');
    e.tunggu = Number(butir.match(/"retryDelay":"([\d.]+)s"/)?.[1]) || 20;
    throw e;
  }
  if (r.status === 401 || r.status === 403 || /API key/i.test(m)) throw new RalatGemini('kunci', 'Google menolak kunci ini. Semak kunci dalam Tetapan.');
  if (r.status === 404) throw new RalatGemini('model', `Model tidak dijumpai: ${m}`);
  if (r.status >= 500) throw new RalatGemini('sibuk', 'Pelayan Google sibuk.');
  throw new RalatGemini('lain', m);
}

// Pilih model stabil terbaru daripada senarai Google; nama "latest" sebagai pelapis.
export function susunModel(senarai) {
  const pilih = (re) => senarai
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => m.name.replace('models/', ''))
    .filter((n) => re.test(n))
    .sort((a, b) => parseFloat(b.split('-')[1]) - parseFloat(a.split('-')[1]))
    .slice(0, 3);
  const kuat = pilih(/^gemini-[\d.]+-flash$/), ringan = pilih(/^gemini-[\d.]+-flash-lite$/);
  return {
    ringan: [...new Set([...ringan, ...LALAI.ringan])],
    kuat: [...new Set([...kuat, ...ringan, ...LALAI.kuat])],
  };
}

export async function ujiKunci(k) {
  const d = await panggil('models?pageSize=1000', null, k);
  const m = susunModel(d.models || []);
  localStorage.setItem('model', JSON.stringify(m));
  return m;
}
const model = (peranan) => {
  try { return JSON.parse(localStorage.getItem('model'))[peranan]; } catch { return LALAI[peranan]; }
};

export function base64(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode(...u8.subarray(i, i + 32768));
  return btoa(s);
}

const habis = new Map(); // model -> masa boleh cuba semula

// Minta JSON ikut skema. Model habis had => turun ke model seterusnya.
export async function tanya({ peranan, sistem, teks, mp3, imej, skema }) {
  const parts = [];
  if (mp3) parts.push({ inlineData: { mimeType: 'audio/mp3', data: base64(mp3) } });
  if (imej) parts.push({ inlineData: { mimeType: 'image/jpeg', data: base64(imej) } });
  parts.push({ text: teks });
  const badan = {
    systemInstruction: { parts: [{ text: sistem }] },
    contents: [{ role: 'user', parts }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: skema },
  };
  let akhir;
  for (const m of model(peranan)) {
    if ((habis.get(m) || 0) > Date.now()) { akhir ||= new RalatGemini('habis', 'Had percuma hari ini sudah habis. Sambung esok.'); continue; }
    for (let cuba = 0; cuba < 3; cuba++) {
      try {
        const d = await panggil(`models/${m}:generateContent`, badan);
        const c = d.candidates?.[0];
        const t = (c?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
        if (c?.finishReason && c.finishReason !== 'STOP') throw new RalatGemini('jawapan', `Jawapan enjin tidak lengkap (${c.finishReason}).`);
        try { return { data: JSON.parse(t), model: m }; } catch { throw new RalatGemini('jawapan', 'Jawapan enjin tidak dapat dibaca.'); }
      } catch (e) {
        akhir = e;
        if (e.jenis === 'kunci' || e.jenis === 'talian') throw e;
        if (e.jenis === 'habis') { habis.set(m, Date.now() + 30 * 60000); break; }
        if (e.jenis === 'laju') await tidur(Math.min(65, e.tunggu + 1) * 1000);
        else if (e.jenis === 'sibuk') await tidur(3000 * 2 ** cuba);
        else if (e.jenis !== 'jawapan' || cuba) break;
      }
    }
  }
  throw akhir;
}
