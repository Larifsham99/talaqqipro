"""Masukkan TalaqqiPro ke dalam salinan repo perpustakaan-fiqh.

    python3 docs/pindah/pindah.py /laluan/ke/perpustakaan-fiqh

Setiap penggantian mesti jumpa teks asalnya tepat sekali. Jika fail sudah berubah,
skrip berhenti; pulihkan dengan git, kemudian buat langkah itu dengan tangan.
"""
import re, shutil, sys
from pathlib import Path

ASAL = Path(__file__).resolve().parents[2]
S = sys.argv[1].rstrip('/') + '/'
T = Path(S + 'talaqqi')
if not Path(S + 'books.json').exists(): sys.exit('Folder ini bukan perpustakaan-fiqh.')
if T.exists(): sys.exit('Folder talaqqi/ sudah ada. Tiada apa diubah.')
for d in ('js', 'vendor'): shutil.copytree(ASAL / d, T / d)
(T / 'ujian').mkdir()
shutil.copy(ASAL / 'gaya.css', T)
shutil.copy(ASAL / 'ujian/teras.test.js', T / 'ujian')

def r(f): return open(S+f,encoding='utf-8').read()
def w(f,t): open(S+f,'w',encoding='utf-8').write(t)
def g(t,a,b,n=1):
    assert t.count(a)==n,(a,t.count(a)); return t.replace(a,b)
# enjin
f='talaqqi/js/rakam.js'; w(f,g(r(f),"addModule('js/pekerja-audio.js')","addModule(new URL('./pekerja-audio.js', import.meta.url))"))
f='talaqqi/js/quran.js'; w(f,g(r(f),"fetch('vendor/quran.json')","fetch(new URL('../vendor/quran.json', import.meta.url))"))
# app
f='talaqqi/js/app.js'; t=r(f)
t=t.replace('#/','#talaqqi/')
t=g(t,"const isi = document.getElementById('isi');\nconst kotak = document.getElementById('kotak');","""import { gantiLaluan } from '../../ui.js';

const hos = document.getElementById('talaqqi');
const akar = hos.attachShadow({ mode: 'open' });
akar.innerHTML = `<link rel="stylesheet" href="${new URL('../gaya.css', import.meta.url)}">
<main id="isi" tabindex="-1"></main><div id="roti" role="status" aria-live="polite"></div><dialog id="kotak"></dialog>`;
const isi = akar.getElementById('isi');
const kotak = akar.getElementById('kotak');""")
t=g(t,"document.getElementById('roti')","akar.getElementById('roti')")
t=g(t,"document.body.classList.add('rakam')","document.body.classList.add('talaqqi-rakam'); hos.classList.add('rakam')")
t=g(t,"document.body.classList.remove('rakam')","document.body.classList.remove('talaqqi-rakam'); hos.classList.remove('rakam')")
t=re.sub(r"location\.replace\(",'gantiLaluan(',t)
t=g(t,"async function laluan() {","export async function buka() {")
i=t.index("addEventListener('hashchange', laluan);")
t=t[:i]+"""export function tutup() {
  bersihkan(); bersihkan = () => {};
  if (kotak.open) kotak.close();
}
addEventListener('beforeunload', (e) => { if (rakaman) e.preventDefault(); });
"""
w(f,t)
# gaya
f='talaqqi/gaya.css'; t=r(f)
t=re.sub(r'@font-face\{.*?\}\n','',t)
t=g(t,':root{',':host{display:block;background:var(--lantai);color:var(--dakwat);font:1.0625rem/1.55 "Noto Sans",Amiri,system-ui,sans-serif;')
t=re.sub(r'^html\{.*\n|^body\{.*\n|^#atas.*\n|^body\.rakam #atas.*\n','',t,flags=re.M)
t=re.sub(r'body\.rakam\{',':host(.rakam){',t); t=t.replace('body.rakam ',':host(.rakam) ')
t=re.sub(r'--lantai:#e9efec;.*?--ragu:#ffdc5e','--lantai:var(--dasar);--kertas:var(--latar);--zaitun:var(--tekan);--merah:#b4232a;--ragu:#ffdc5e;min-height:calc(100dvh - 4rem)',t)
t=t.replace('#d5e6df','var(--lembut)')
t=g(t,'.utama{background:var(--zaitun);color:#fff}','.utama{background:var(--zaitun);color:var(--atas-tekan)}')
t=g(t,'background:var(--dakwat);color:#fff;border-radius:.5rem','background:var(--dakwat);color:var(--latar);border-radius:.5rem')
t=g(t,'bottom:calc(1.2rem + env','bottom:calc(5.5rem + env')
w(f,t)
# hos
t=r('index.html')
t=g(t,'    <section id="v-pdf" hidden>','''    <section id="v-talaqqi" hidden>
      <header class="palang tengah"><button class="bulat balik" aria-label="Kembali"><svg class="ikon"><use href="#i-kiri"/></svg></button><h1>Pengajian Talaqqi</h1><a class="bulat" href="#talaqqi/tetapan" aria-label="Tetapan talaqqi"><svg class="ikon"><use href="#i-gear"/></svg></a></header>
      <div id="talaqqi"></div>
    </section>

    <section id="v-pdf" hidden>''')
w('index.html',t)
t=r('app.js')
t=g(t,"profil: 'profil' };\nconst NAV","profil: 'profil', talaqqi: 'talaqqi' };\nconst NAV")
t=g(t,"baca: '#pdf' };","baca: '#pdf' };\nlet talaqqi; // modul dimuat hanya apabila dibuka")
t=g(t,"  if (v !== 'teks') tutupTeks();","  if (v !== 'teks') tutupTeks();\n  if (v !== 'talaqqi') talaqqi?.tutup();")
t=g(t,"  if (v === 'profil') paparProfil();\n  segar()","""  if (v === 'profil') paparProfil();
  if (v === 'talaqqi') import('./talaqqi/js/app.js').then(m => { talaqqi = m; if (laluanKini.split('/')[0] === 'talaqqi') return m.buka(); })
    .catch(() => mesej('Talaqqi gagal dimuatkan. Semak sambungan dan cuba lagi.'));
  segar()""")
t=g(t,"kembali(v === 'teks' ? (n ? '#teks/' + id : '#utama') : INDUK[v] || '#utama');","kembali(v === 'teks' ? (n ? '#teks/' + id : '#utama') : v === 'talaqqi' && id ? '#talaqqi' : INDUK[v] || '#utama');")
t=g(t,"    item('jam', 'Riwayat bacaan', '#sejarah'),","    item('pena', 'Pengajian talaqqi', '#talaqqi'),\n    item('jam', 'Riwayat bacaan', '#sejarah'),")
w('app.js',t)
w('style.css',r('style.css')+"\nbody.talaqqi-rakam #nav,body.talaqqi-rakam #v-talaqqi>.palang{display:none}\n[data-tema=gelap] #talaqqi{--merah:#ff8f8f}\n")
t=r('sw.js')
t=g(t,"'fiqah-v9'","'fiqah-v10'")
t=g(t,"'manifest.webmanifest',","'manifest.webmanifest',\n  ...['gaya.css', 'js/app.js', 'js/db.js', 'js/gemini.js', 'js/istilah.js', 'js/loghat.js', 'js/mp3.js', 'js/otak.js', 'js/pekerja-audio.js', 'js/pemotong.js', 'js/quran.js', 'js/rakam.js', 'js/teks.js', 'vendor/lamejs.js', 'vendor/quran.json'].map(f => 'talaqqi/' + f),")
w('sw.js',t)
t=r('.github/workflows/pages.yml'); t=g(t,'node --test uji/*.mjs','node --test uji/*.mjs talaqqi/ujian/*.test.js')
w('.github/workflows/pages.yml',g(t,'vendor kitab _site/','vendor kitab talaqqi _site/'))
# ujian: senarai fail kini dalam sw.js perpustakaan, fon ikut perpustakaan
f='talaqqi/ujian/teras.test.js'; t=g(r(f),"new URL('../sw.js'","new URL('../../sw.js'")
w(f,g(t,"['js', 'fon', 'vendor']","['js', 'vendor']"))
print('Siap. Semak dengan git diff.')
