# TalaqqiPro

PWA untuk merakam pengajian talaqqi, mentranskrip Melayu bercampur Arab, dan menyusun dhobit serta point penting yang mudah dikongsi. Tiada server. Semua kelas disimpan dalam telefon.

## Guna
1. Buka app melalui HTTPS (mic memerlukannya) dan pasang ke skrin utama.
2. Tetapan: masukkan kunci Gemini percuma daripada Google AI Studio. **Jangan sekali-kali letak kunci dalam repo ini.**
3. Kelas baru: isi kitab dan bab, kemudian rakam atau import audio.
4. Kitab Saya (pilihan): ambil gambar muka kitab, semak perkataan bertanda kuning, kemudian pilih kitab itu dalam Kelas baru sebagai rujukan ejaan.

## Bangunkan
Tiada langkah binaan. `npm run mula` membuka app di `localhost:8080`; `npm test` menjalankan ujian teras; `node ujian/e2e.mjs` menguji aliran penuh dalam Chromium dengan jawapan Gemini palsu.

Tukar `VERSI` dalam `sw.js` setiap kali fail app berubah.

Reka bentuk dan had: `docs/superpowers/specs/2026-12-25-talaqqipro-design.md` dan `2026-12-26-kitab-saya-design.md`.

## Sumber
- Teks Al-Quran: quranenc.com melalui [quran-json](https://github.com/risan/quran-json), CC BY 4.0
- MP3: [@breezystack/lamejs](https://www.npmjs.com/package/@breezystack/lamejs), LGPL 3.0
- Fon Amiri dan Atkinson Hyperlegible, SIL OFL / lesen fon masing-masing
