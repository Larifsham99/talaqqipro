# Rekod penuh TalaqqiPro

Untuk memasukkan ciri talaqqi ke dalam PWA perpustakaan fiqh (`perpustakaan-fiqh`, nama app "Maktabah Kitab Pondok").
Ditulis 26 Disember 2026 berdasarkan TalaqqiPro `74b0550` (`talaqqipro-5`) dan perpustakaan `04960f2` (`fiqah-v9`).

**Ringkasnya.** Pemindahan sudah dicuba dalam salinan perpustakaan dan berjaya. Skrip `docs/pindah/pindah.py` membuat semuanya: folder baru `talaqqi/` dan kira-kira 20 baris ubahan pada lima fail perpustakaan. Repo perpustakaan sebenar belum disentuh. Belum diuji dengan telefon, kunci Gemini atau suara ustaz sebenar.

1. [Apa yang ciri ini buat](#1-apa-yang-ciri-ini-buat)
2. [Aliran satu kelas](#2-aliran-satu-kelas)
3. [Peta fail](#3-peta-fail)
4. [Data yang disimpan](#4-data-yang-disimpan)
5. [Gemini](#5-gemini)
6. [Peraturan ketepatan dan dalil](#6-peraturan-ketepatan-dan-dalil)
7. [Pertembungan dengan perpustakaan](#7-pertembungan-dengan-perpustakaan)
8. [Cara memindahkan](#8-cara-memindahkan)
9. [Perkara untuk diputuskan](#9-perkara-untuk-diputuskan)
10. [Had dan perkara yang belum diuji](#10-had-dan-perkara-yang-belum-diuji)
11. [Lesen](#11-lesen)

## 1. Apa yang ciri ini buat

| Ciri | Butiran |
|---|---|
| Rakam kelas | Audio disimpan dalam telefon dahulu, kemudian baru dihantar. Tanpa internet, rakaman tetap berjalan dan potongan audio beratur. |
| Transkrip langsung | Melayu bercampur Arab, lewat kira-kira setengah minit. |
| Dengar semula | Selepas kelas, setiap blok hingga 10 minit didengar semula oleh model lebih kuat. |
| Perkataan ragu | Bertanda kuning. Tekan untuk dengar, kemudian pilih atau tulis yang betul. App mengingat pembetulan. |
| Penting! | Butang semasa kelas. Baris yang ditanda didahulukan dalam dhobit. |
| Dhobit | Point penting (paling banyak 10), ringkasan, isi penting, istilah, dalil, soal jawab, pesanan dan amalan. Setiap butir kecuali ringkasan ada minit untuk dimainkan semula. |
| Semakan ayat | Petikan Quran dipadan dengan teks mushaf dalam app. Hadis sentiasa "semak dengan guru". |
| 17 ilmu | Boleh pilih beberapa sekali. Setiap ilmu membawa senarai istilah sebagai petunjuk ejaan. |
| 10 loghat | Petunjuk bunyi dan perkataan khas untuk enjin. |
| Import audio | Kelas lama melalui proses yang sama. |
| Carian | Semua transkrip. Harakat diabaikan. |
| Kongsi | Point sahaja sebagai teks pendek, atau catatan penuh sebagai fail `.txt`. |
| Sandaran | Fail JSON, tanpa audio. |

Ilmu: Ceramah umum, Fiqh, Faraid, Munakahat, Muamalat, Usul fiqh dan kaedah, Akidah, Tasawuf, Hadis, Al-Quran dan tafsir, Tajwid, Nahu dan sorof, Balaghah, Mantiq, Falak, Adab dan akhlak, Sirah dan lain-lain.

Loghat: Kelantan, Terengganu, Utara, Perak, Negeri Sembilan, Pahang, Melaka dan Johor, Sarawak, Sabah, Patani.

## 2. Aliran satu kelas

1. **Kelas baru.** Pilih ilmu, kitab, bab, guru dan loghat. Kitab yang pernah dipakai membawa balik ilmu dan istilahnya; guru membawa balik loghatnya. "Tambah istilah bab ini" meminta 30 hingga 60 istilah daripada Gemini.
2. **Rakam** (`rakam.js`). Mic mono, 16 kHz jika browser membenarkan. `Pemotong` memotong setiap 15 hingga 25 saat pada tempat senyap. Suara jauh dikuatkan sehingga 8 kali, dijadikan MP3 48 kbps, dan disimpan. Potongan senyap tidak dihantar.
3. **Langsung** (`otak.live`). Model ringan mentranskrip satu potongan pada satu masa, dengan empat baris terakhir sebagai konteks.
4. **Tamat.** Status kelas menjadi `separuh`, dan `otak.siapkan` bermula.
5. **Dengar semula.** Model kuat mendengar setiap blok **tanpa** melihat draf langsung. Dua hasil dibandingkan; perkataan berbeza yang bunyinya dekat ditanda ragu (`teks.tandaBeza`). Jika kurang 80% potongan ada draf, contohnya kelas import, model ringan diminta mendengar blok itu juga.
6. **Dhobit** (`otak.buatDhobit`). Disusun daripada transkrip bernombor baris. Butir tanpa baris yang sah dibuang.
7. Status menjadi `siap`. Jika terputus di tengah jalan, blok yang sudah siap tidak diulang.

Mic yang terputus diperiksa setiap 2 saat dan disambung semula. Skrin ditahan supaya tidak padam jika telefon membenarkan.

## 3. Peta fail

JavaScript biasa, tanpa langkah binaan, sama seperti perpustakaan.

| Fail | Tugas | Bergantung kepada |
|---|---|---|
| `js/app.js` | Semua halaman, pemain audio, laluan | semua di bawah |
| `js/otak.js` | Arahan kepada Gemini, dengar semula, dhobit | db, gemini, mp3, quran, teks, istilah, loghat |
| `js/rakam.js` | Mic, potongan, barisan langsung, import | db, otak, pemotong, mp3 |
| `js/gemini.js` | Kunci, pilihan model, ralat, cuba semula | tiada |
| `js/db.js` | IndexedDB, sandaran, pulih | tiada |
| `js/teks.js` | Banding, ragu, carian, masa, teks point | tiada |
| `js/quran.js` | Padanan ayat dengan mushaf | teks, `vendor/quran.json` |
| `js/pemotong.js` | Potong pada senyap, kuatkan suara | tiada |
| `js/mp3.js` | MP3 | pemotong, `vendor/lamejs.js` |
| `js/pekerja-audio.js` | AudioWorklet yang menangkap bunyi | tiada |
| `js/istilah.js`, `js/loghat.js` | Senarai ilmu, istilah, loghat | tiada |

Saiz tambahan kira-kira 1.7 MB, terutamanya `vendor/quran.json` (1.35 MB) dan `vendor/lamejs.js` (0.26 MB).

Halaman: senarai (`#/`), `#/baru`, `#/rakam`, `#/kelas/<id>[/<saat>]`, `#/tetapan`. Dalam perpustakaan, `#/` menjadi `#talaqqi/`.

## 4. Data yang disimpan

IndexedDB `talaqqipro`, versi 1:

| Stor | Kunci | Isi |
|---|---|---|
| `kelas` | `id` | `tarikh`, `tempoh`, `status`, `tanda[]` (saat butang Penting! ditekan), `ilmu`, `kitab`, `bab`, `guru`, `loghat`, `istilah`, `dhobit` |
| `segmen` | `[kelasId, no]` | `mula`, `tempoh`, `status`, `baris[]` (draf langsung) |
| `audio` | `[kelasId, no]` | `data` (MP3) |
| `akhir` | `[kelasId, blok]` | `segmen[]`, `baris[]` selepas dengar semula, `model` |
| `ingatan` | `salah>betul` | `salah`, `betul`, `kali` |

- `status` kelas: `rakam`, `separuh`, `siap`. `status` segmen: `menunggu`, `siap`, `senyap`, `gagal`.
- Satu baris: `{ t, teks, jenis, ragu: [{ kata, pilihan[] }], dalil, asal }`. `t` ialah saat dari awal kelas. `jenis`: `biasa`, `quran`, `hadis`, `arab`. `asal` ialah teks sebelum dibetulkan.
- `ilmu` dicantum dengan `", "` dan `loghat` dengan `"; "`. Jangan guna pemisah itu dalam nama ilmu atau loghat baru.
- `dhobit`: `{ tajuk, ringkasan, point[], isi[], istilah[], dalil[], soal_jawab[], amalan[] }`. Kelas sebelum 26 Disember 2026 tiada `point`.

`localStorage`: `kunci` (kunci Gemini), `model` (senarai model), `tapis` (tapis bunyi mic).

Audio 48 kbps bersamaan kira-kira 22 MB sejam.

## 5. Gemini

- Dipanggil terus dari browser ke `generativelanguage.googleapis.com` dengan kunci pengguna sendiri. Tiada pelayan.
- `ujiKunci` membaca senarai model dan memilih `flash` serta `flash-lite` stabil yang terbaru. Nama `-latest` menjadi pelapis.
- Peranan `ringan`: transkrip langsung dan istilah bab. Peranan `kuat`: dengar semula dan dhobit.
- Jawapan dipaksa ikut skema JSON.

| Ralat | Tindakan app |
|---|---|
| `kunci` | Berhenti, minta semak Tetapan |
| `talian` | Simpan dan sambung kemudian |
| `laju` (had seminit) | Tunggu, kemudian cuba semula |
| `habis` (had harian) | Turun ke model lain; cuba model itu semula selepas 30 minit |
| `sibuk` | Cuba semula dengan jeda yang makin panjang |
| `model` atau `lain` | Terus ke model seterusnya |
| `jawapan` rosak | Cuba sekali lagi, kemudian model lain |

Anggaran bagi satu jam rakaman: 150 hingga 240 panggilan ringan, 6 atau 7 panggilan kuat, dan satu panggilan dhobit. Had percuma dilaporkan sekitar 500 (Flash-Lite) dan 20 (Flash) sehari, dan boleh berubah.

## 6. Peraturan ketepatan dan dalil

Kekalkan peraturan ini walaupun paparan diubah. Inilah yang menghalang app mereka-reka agama.

1. Tulis hanya yang kedengaran. Jangan lengkapkan ayat atau hadis daripada ingatan model.
2. Lebih baik mengaku ragu daripada meneka. Tanda `(?)` kekal sampai ke dhobit dan teks yang dikongsi.
3. Setiap butir dhobit mesti ada nombor baris transkrip.
4. Dalil dibuang jika kurang 60% perkataannya ada dalam transkrip.
5. Ayat Quran dipaparkan daripada mushaf, bukan daripada model. Jika tidak sepadan: "Belum disahkan. Semak dengan guru."
6. Hadis tidak pernah disahkan oleh app.
7. Kata nafi loghat mengubah hukum: "dok" bermaksud tidak di Terengganu tetapi sedang di Kelantan. Kekalkan, dan tanda ragu jika tidak jelas.
8. Angka dan pecahan faraid disalin, tidak dikira semula.
9. Pembetulan pengguna ialah petunjuk, bukan ganti automatik.
10. Dhobit, point dan catatan yang dikongsi membawa pesanan supaya merujuk guru.

## 7. Pertembungan dengan perpustakaan

| Pertembungan | Penyelesaian yang diuji |
|---|---|
| Fail `app.js`, `db.js`, `teks.js` dan `sw.js` sama nama | Semua masuk folder `talaqqi/`. `sw.js` TalaqqiPro tidak dibawa. |
| `id` sama: `isi` dan `fail`. Tanpa pemisahan, "Import PDF" boleh membuka pemilih fail yang salah | Shadow DOM pada `<div id="talaqqi">` |
| Kelas CSS sama: `.baris`, `.nota`, `.tab`, `.deret`, `.arab`, `.kecil`, `.petikan` dan lain-lain | Shadow DOM |
| `el()` menerima parameter berbeza dalam dua app | Setiap satu guna versi sendiri |
| Laluan `#/baru` dan `#teks/...` | `#talaqqi/baru`; bilangan bahagian sama, jadi `split('/')` kekal betul |
| `location.replace` mengelirukan kiraan "Kembali" perpustakaan | Guna `gantiLaluan` daripada `ui.js` |
| `js/pekerja-audio.js` dan `vendor/quran.json` dicari dari folder induk | `new URL(..., import.meta.url)` |
| Bar bawah menutup butang Penting! dan Tamat | Disembunyikan semasa halaman rakam |
| Warna, fon dan tema gelap | Guna pemboleh ubah warna dan fon perpustakaan; Atkinson tidak dibawa |
| Deploy hanya menyalin fail yang disenaraikan | `talaqqi` ditambah dalam `pages.yml`. **Jika tertinggal, ciri ini 404 di laman sebenar walaupun elok di komputer.** |
| Service worker hanya menyimpan fail dalam `FAIL` | 15 fail ditambah, `VERSI` dinaikkan ke `fiqah-v10` |

### Simpanan dikongsi antara dua app

Kedua-dua app berada di `larifsham99.github.io`, jadi browser menganggapnya satu asal yang sama.

- **Baik:** dalam browser yang sama, kelas dan kunci Gemini sedia ada terus muncul dalam perpustakaan. Tiada pemindahan data.
- **iPhone:** app yang dipasang ke skrin utama biasanya mempunyai simpanan sendiri. Guna Tetapan, "Muat turun sandaran", kemudian "Pulihkan". Audio tidak ikut.
- **Jangan buka kedua-duanya serentak semasa merakam.** App kedua akan menukar kelas yang sedang dirakam kepada "Dhobit belum siap", dan boleh memproses kelas yang sama dua kali.
- **Keselamatan:** semua laman lain di `larifsham99.github.io` juga boleh membaca kunci Gemini itu. Jangan terbitkan kod yang tidak dipercayai di akaun ini.
- Jika nama atau versi database diubah, ubah dalam kedua-dua app, atau hentikan TalaqqiPro yang berasingan.

## 8. Cara memindahkan

Dari folder repo ini, dengan salinan `perpustakaan-fiqh` yang bersih:

```bash
python3 docs/pindah/pindah.py /laluan/ke/perpustakaan-fiqh
```

Skrip berhenti jika kod perpustakaan sudah berubah dan tempat yang dicari tidak dijumpai. Ia menyalin `js/`, `vendor/`, `gaya.css` dan ujian teras ke `talaqqi/`, kemudian mengubah:

| Fail perpustakaan | Ubahan |
|---|---|
| `index.html` | Seksyen `v-talaqqi` dengan kepala, butang Kembali dan tetapan |
| `app.js` | Laluan `talaqqi`, modul dimuat hanya apabila dibuka, pautan dalam Profil |
| `style.css` | Sembunyikan bar semasa merakam; warna merah untuk tema gelap |
| `sw.js` | Senarai `FAIL` dan `VERSI` |
| `.github/workflows/pages.yml` | Terbitkan folder `talaqqi` dan jalankan ujiannya |

Kemudian uji, dari repo ini:

```bash
node docs/pindah/cuba.mjs /laluan/ke/perpustakaan-fiqh
```

Dan dari folder perpustakaan:

```bash
node --test uji/*.mjs talaqqi/ujian/*.test.js
```

`cuba.mjs` memerlukan Playwright. Ujian penuh `ujian/e2e.mjs` milik TalaqqiPro ditulis untuk app asal dan tidak dibawa.

**Sebelum diterbitkan, ubah dengan tangan:**

- [ ] "Maklumat aplikasi" dalam `app.js` menyatakan app berfungsi tanpa Internet dan data kekal dalam peranti. Tambah bahawa audio talaqqi dihantar kepada Google, dan tier percuma boleh digunakan untuk menambah baik produk Google.
- [ ] `README.md`: folder `talaqqi/`, dan kredit dalam bahagian 11.
- [ ] Dalam `sw.js`, naikkan `VERSI` setiap kali `talaqqi/vendor/` atau senarai `FAIL` berubah. Fail lain dikemas kini sendiri.
- [ ] Rakam satu kelas pendek dengan telefon dan kunci sebenar.

### Hasil percubaan

Dijalankan 26 Disember 2026 pada salinan perpustakaan, dalam Chromium, dengan mic dan jawapan Gemini palsu:

- 19 daripada 19 ujian teras lulus (5 perpustakaan, 14 talaqqi).
- Lulus: simpan kunci, kelas baru, rakam, transkrip langsung, Penting!, buka kitab Safinah semasa merakam lalu kembali ke rakaman, tamat, dhobit, padanan ayat, betulkan perkataan ragu, butang Kembali, Import PDF dan buka semula tanpa internet. Tiada ralat JavaScript.
- Paparan disemak dalam tema cerah dan gelap.

## 9. Perkara untuk diputuskan

| Soalan | Cadangan |
|---|---|
| Di mana pautan masuk? Skrip meletaknya dalam Profil | Pindahkan ke bar bawah menggantikan Nota, kerana Nota sudah ada sebagai tab dalam Simpanan |
| Kekalkan TalaqqiPro yang berasingan? | Kekalkan sehingga versi perpustakaan diuji dengan kelas sebenar, kemudian tinggalkan satu sahaja supaya tidak perlu membaiki dua tempat |
| Ilmu asal bagi kelas pertama ialah "Ceramah umum" | Tukar kepada "Fiqh" |

Sambungan yang sesuai dengan perpustakaan tetapi **belum dibina**:

- Butang "Rakam kelas kitab ini" pada halaman kitab, dengan nama kitab diisi sendiri.
- Istilah bab diambil daripada teks kitab yang sudah ada, supaya ejaan lebih tepat tanpa panggilan Gemini.
- "Simpan ke Nota" untuk point penting, melalui `simpanNota` dan `teksPoint`.
- Pautan daripada dhobit ke fasal kitab yang dibincangkan.

## 10. Had dan perkara yang belum diuji

- **Ketepatan transkrip dengan suara ustaz sebenar belum diukur.** Mulakan dengan "Import audio" kelas lama.
- Pemindahan belum diuji pada iPhone, Safari atau telefon Android sebenar.
- Skrin mesti kekal hidup. iPhone boleh memutuskan mic apabila skrin dikunci.
- App mesti kekal terbuka ketika dhobit disiapkan. Kerja yang terputus boleh disambung.
- Mic hanya berfungsi melalui HTTPS atau `localhost`.
- Import membaca keseluruhan audio ke dalam memori, jadi rakaman yang sangat panjang mungkin gagal pada telefon lemah.
- Sandaran tidak termasuk audio. Data hilang jika data browser dipadam.
- Perpustakaan tiada Content-Security-Policy, sedangkan TalaqqiPro ada. Jika mahu ditambah kemudian, benarkan sambungan ke `generativelanguage.googleapis.com`, media `blob:` dan skrip tema dalam `index.html`.

## 11. Lesen

Bawa kredit ini bersama:

- Teks Al-Quran: quranenc.com melalui quran-json 3.1.2, CC BY 4.0, teks tidak diubah.
- MP3: `@breezystack/lamejs`, LGPL 3.0. Kekalkan `vendor/lamejs-LICENSE.txt`.
- Kedua-duanya sudah disebut di bawah halaman Tetapan talaqqi.
