# Kitab Saya: reka bentuk ringkas

**Niat.** Kitab yang kurang masyhur tidak dikenali enjin, jadi istilah dan matannya mudah tersalah eja. Pengguna memasukkan gambar muka kitab; app menyalin teksnya untuk dibaca, dicari, dan dijadikan rujukan ejaan ketika transkrip.

**Anti-matlamat.** Meneka tulisan kabur diam-diam. Membaiki atau menyambung ayat kitab. Memasukkan isi kitab yang guru tidak sebut ke dalam transkrip.

## Pilihan yang ditimbang
| Pilihan | Baik | Buruk |
|---|---|---|
| **Gambar dibaca Gemini (dipilih)** | Kunci sama, 0 kos, faham Arab, Jawi dan rumi | Kongsi had harian; gambar dihantar kepada Google |
| OCR dalam telefon (Tesseract) | Privasi | Lemah untuk Jawi dan cetakan lama |
| Taip sendiri | Paling tepat | Terlalu lambat |

## Aliran
1. Kitab Saya: nama kitab dan bab, kemudian beberapa gambar. Satu rekod untuk satu bab.
2. Gambar dikecilkan (sisi panjang 2200 piksel) dan dinilai dalam telefon. Gelap atau kabur: berhenti, minta ambil semula, atau "Baca juga".
3. Setiap muka dibaca dua kali oleh dua model berlainan. Perkataan yang berbeza, tercicir atau terlebih ditanda kuning, termasuk perkataan pendek seperti لا. Harakat tidak dibandingkan. Jika bacaan kedua gagal, muka itu ditanda "dibaca sekali sahaja".
4. Tekan tanda kuning: gambar asal dipapar pada tempat baris itu, kemudian pilih atau taip.
5. Carian merentas semua kitab, abai harakat dan bentuk huruf Jawi.
6. Kelas baru: pilih kitab dan bab. Teksnya menjadi rujukan ejaan sahaja (maksimum 30,000 huruf). Dhobit tetap dibina daripada transkrip sahaja.

## Data
IndexedDB berasingan `talaqqipro-kitab`: `kitab`, `muka`, `gambar`. `talaqqipro` kekal versi 1 kerana dikongsi dengan app perpustakaan-fiqh. Sandaran memuatkan teks, bukan gambar.

## Langkah bina
1. `teks.js`: `bandingCetak`, padanan huruf Jawi. `gambar.js`: `nilaiGambar`. Ujian teras.
2. `db.js`: pangkalan data kitab berasingan; `kitab.js`: baca, sambung semula, teks rujukan.
3. `ui.js` (dipisah daripada `app.js`), `halaman-kitab.js`, pilihan dalam Kelas baru.
4. Ujian aliran penuh, termasuk kelas lama kekal, gambar kabur, had harian habis.

## Had
- PDF belum disokong. Tangkap skrin muka PDF itu.
- Ujian automatik memakai jawapan Gemini palsu. Ketepatan sebenar mesti diukur dengan muka kitab sebenar.
- Dua model boleh tersalah dengan cara yang sama, jadi teks tanpa tanda kuning pun belum tentu betul.
