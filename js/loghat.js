// Petunjuk loghat guru untuk enjin: perubahan bunyi, dan perkataan khas dengan maknanya.
export const LOGHAT = {
  Kelantan: {
    bunyi: 'Hujung -an, -am, -ang jadi bunyi "e" (makan: make, ayam: aye). Hujung a jadi "o" (apa: gapo, mana: mano). Hujung s jadi h (habis: habih). r jadi gh. ai jadi "a" (pakai: paka). Konsonan awal ditekan boleh menggantikan imbuhan atau sendi (ke pasar: ppasa).',
    kata: 'ambo=saya, kawe=saya, demo=kamu, gapo=apa, guano=macam mana, bakpo=kenapa, sapo=siapa, oghe=orang, hok=yang, nok=hendak, tok=tidak, tokse=tidak mahu, tokleh=tidak boleh, takdok=tiada, dok=sedang atau duduk, sokmo=selalu, royak=beritahu, kabo=beritahu, kecek=cakap, tubik=keluar, kelik=balik, pitih=duit, bekwoh=kenduri, jange=jangan, molek=elok, cakno=ambil berat, ghalik=leka, kekgi=nanti, pah=lepas itu, lagu mano=macam mana, lagu tu=macam itu, mitok=minta, so=satu, duo=dua, tigo=tiga, pak=empat, limo=lima, ne=enam, tujoh=tujuh, lape=lapan, smile=sembilan, puloh=puluh',
  },
  Terengganu: {
    bunyi: 'Hujung -n dan -m jadi "ng" (makan: makang, malam: malang). Hujung a jadi "e" (apa: ape). Hujung s jadi h. r jadi gh.',
    kata: 'ambe=saya, mung=kamu, nape=apa, mende=apa, guane=macam mana, bakpe=kenapa, hok=yang, nok=hendak, dok=tidak, dok leh=tidak boleh, dok soh=tidak usah, sokmo=selalu, kabo=beritahu, tubik=keluar, wak=buat, pah=lepas itu',
  },
  'Utara (Kedah, Perlis, P. Pinang)': {
    bunyi: 'Hujung r jadi bunyi "q" (besar: besaq, air: ayaq). Hujung l jadi "i" (tinggal: tinggai). Hujung s jadi "ih" (habis: habih).',
    kata: 'hang=kamu, hangpa=kamu semua, cek=saya, depa=mereka, awat=kenapa, pasai=kerana, pasaipa=kenapa, pi=pergi, mai=datang, hat=yang, dok=sedang, takdak=tiada, tak dan=tidak sempat, tok sah=tidak usah, habaq=beritahu, lagu mana=macam mana, lagu tu=macam itu, satgi=nanti, sat=sekejap, lani=sekarang, loqlaq=tidak senonoh',
  },
  Perak: {
    bunyi: 'Hujung a jadi "e" (apa: ape, mana: mane).',
    kata: 'teman=saya, mike=kamu, kome=kamu semua, deme=mereka, ate=habis itu, idak=tidak, opah=nenek, nengok=tengok',
  },
  'Negeri Sembilan': {
    bunyi: 'Hujung a jadi "o" (apa: apo, mana: mano). e pepet jadi "o" (empat: ompek, benar: bona). Hujung -at boleh jadi "-ek". r jadi gh.',
    kata: 'den=saya, ekau=kamu, apo=apa, poie=pergi, kek=di atau kepada, dek=oleh atau kerana, tak do=tiada, yo=ya, duo=dua, tigo=tiga, ompek=empat, limo=lima, onam=enam',
  },
  Pahang: {
    bunyi: 'Hujung a jadi "e" di banyak kawasan. Bunyi berbeza ikut daerah.',
    kata: 'koi=saya, aok=kamu, awok=kamu, kome=kamu semua',
  },
  'Melaka dan Johor': {
    bunyi: 'Hujung a jadi e pepet (apa: ape). Di Melaka hujung -ar boleh jadi "-o" (besar: beso).',
    kata: '',
  },
  Sarawak: {
    bunyi: 'Banyak perkataan khas. Hujung -k sering jelas.',
    kata: 'kamek=saya atau kami, kitak=kamu, sidak=mereka, nya=dia, sik=tidak, sik ada=tiada, tok=ini, kinek=sekarang, madah=beritahu, polah=buat, gine=macam mana, nang=memang, kelak=nanti, juak=juga',
  },
  Sabah: {
    bunyi: 'Vokal seperti dieja. Partikel "bah" kerap digunakan.',
    kata: 'sia=saya, kamurang=kamu semua, diorang=mereka, nda=tidak, buli=boleh, pigi=pergi, bilang=kata, limpas=lalu, bah=penegas',
  },
  Patani: {
    bunyi: 'Hampir sama dengan Kelantan. Mungkin ada perkataan Thai.',
    kata: 'ambo=saya, demo=kamu, gapo=apa, hok=yang, nok=hendak, sokmo=selalu, royak=beritahu, kecek=cakap, tubik=keluar, kelik=balik',
  },
};

export const senaraiLoghat = (s) => (s || '').split('; ').filter((l) => LOGHAT[l]);

export function petunjukLoghat(s) {
  const l = senaraiLoghat(s);
  if (!l.length) return 'Loghat guru: tidak dinyatakan. Dengar sendiri dan kenali loghatnya.';
  return l.map((n) => `Loghat ${n}. Bunyi: ${LOGHAT[n].bunyi}${LOGHAT[n].kata ? ` Perkataan dan makna: ${LOGHAT[n].kata}.` : ''}`).join('\n');
}
