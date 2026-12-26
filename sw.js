// Tukar versi setiap kali fail app berubah.
const VERSI = 'talaqqipro-6';
const FAIL = ['./', 'index.html', 'gaya.css', 'manifest.webmanifest', 'ikon/ikon.svg', 'ikon/ikon-192.png', 'ikon/ikon-512.png',
  'js/app.js', 'js/db.js', 'js/gambar.js', 'js/gemini.js', 'js/halaman-kitab.js', 'js/istilah.js', 'js/kitab.js', 'js/loghat.js', 'js/mp3.js', 'js/otak.js', 'js/pekerja-audio.js', 'js/pemotong.js',
  'js/quran.js', 'js/rakam.js', 'js/teks.js', 'js/ui.js', 'vendor/lamejs.js', 'vendor/quran.json',
  'fon/amiri.woff2', 'fon/atkinson.woff2', 'fon/atkinson-bold.woff2'];

self.addEventListener('install', (e) => e.waitUntil(
  caches.open(VERSI).then((c) => c.addAll(FAIL.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('talaqqipro-') && x !== VERSI).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSI).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
