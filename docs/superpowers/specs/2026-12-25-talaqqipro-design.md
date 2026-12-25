# TalaqqiPro: reka bentuk ringkas

**Niat.** Rakam pengajian talaqqi, transkrip Melayu bercampur Arab, dan siapkan dhobit automatik. Masalah utama: perkataan tersalah pilih kerana dwibahasa, bunyi kabur dan sebutan serupa.

**Pengguna dan had.** Seorang pengguna, 0 kos, telefon. Tiada server, tiada login.

**Anti-matlamat.** Meneka diam-diam. Mereka ayat Quran atau hadis. Kehilangan rakaman.

## Pilihan yang ditimbang
| Pilihan | Baik | Buruk |
|---|---|---|
| **Gemini percuma, kunci sendiri (dipilih)** | Dengar audio, boleh diberi istilah kitab, satu kunci untuk semua, browser boleh panggil terus | Ada had harian. Google boleh guna data tier percuma |
| Enjin suara dalam browser | Percuma, laju | Satu bahasa sekali guna, berebut mic dengan rakaman |
| Whisper dalam telefon | Privasi penuh | Perlahan, bateri habis, tak boleh beri konteks dengan baik |

Pengguna memilih "0 kos"; pilihan enjin ialah keputusan pembina.

## Aliran
1. Sebelum: pilih kitab, bab, guru, ilmu. Istilah dimuat.
2. Semasa: mic dipotong 15-25 saat pada tempat senyap, dikuatkan, dijadikan MP3, disimpan dalam IndexedDB **sebelum** dihantar. Model ringan transkrip. Tanpa internet, segmen beratur.
3. Selepas: blok 10 minit didengar semula oleh model lebih kuat, **tanpa** melihat draf live. Dua hasil dibanding; perkataan yang berbeza tetapi bunyinya dekat ditanda ragu. Model juga menanda raguannya sendiri.
4. Pengguna menekan perkataan ragu, dengar audio, pilih. Pembetulan menjadi petunjuk kelas akan datang, bukan ganti automatik.
5. Dhobit: setiap isi merujuk nombor baris transkrip, jadi boleh dimainkan semula.

## Dalil
- Ayat Quran dipadan dengan teks mushaf dalam app. Tidak sepadan: "semak dengan guru".
- Hadis sentiasa "semak dengan guru".
- Dalil yang tidak wujud dalam transkrip dibuang daripada dhobit.

## Had yang diketahui
- Skrin mesti kekal hidup. iPhone boleh memutuskan mic apabila skrin dikunci.
- Live lewat lebih kurang setengah minit.
- Had harian Gemini dilaporkan sekitar 500 (Flash-Lite) dan 20 (Flash); ia boleh berubah. Jika habis, app turun ke model lain atau sambung kemudian.
- Ketepatan sebenar mesti diukur dengan rakaman kuliah sebenar melalui "Import audio".
