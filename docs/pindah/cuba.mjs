// Uji hasil pindah.py dalam Chromium dengan Gemini palsu:
//   node docs/pindah/cuba.mjs /laluan/ke/perpustakaan-fiqh [folder-gambar]
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { createRequire } from 'node:module'; import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const akar=process.argv[2], G=process.argv[3];
const J={js:'text/javascript',css:'text/css',html:'text/html',json:'application/json',svg:'image/svg+xml',webmanifest:'application/manifest+json',woff2:'font/woff2'};
const srv=createServer(async(q,r)=>{const f=new URL(q.url,'http://x').pathname.replace(/^\/lib\//,'')||'index.html';try{const d=await readFile(akar+'/'+f);r.setHeader('content-type',J[f.split('.').pop()]||'application/octet-stream');r.end(d)}catch{r.statusCode=404;r.end()}});
await new Promise(o=>srv.listen(0,o)); const url=`http://localhost:${srv.address().port}/lib/`;
const br=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
const c=await br.newContext({viewport:{width:390,height:844},permissions:['microphone','clipboard-read','clipboard-write']}); const p=await c.newPage(); p.setDefaultTimeout(12000);
const ralat=[];p.on('pageerror',e=>ralat.push(e.message));p.on('console',m=>m.type()==='error'&&ralat.push(m.text()));
await c.route('https://generativelanguage.googleapis.com/**',r=>{const q=r.request(),b=q.postData();if(!b)return r.fulfill({json:{models:[{name:'models/gemini-9.0-flash',supportedGenerationMethods:['generateContent']}]}});
 const t=JSON.parse(b).contents[0].parts.at(-1).text;const d=t.startsWith('Ilmu:')?{tajuk:'W',ringkasan:'Ringkasan kelas.',point:[{teks:'Point satu.',baris:0}],isi:[],istilah:[],dalil:[{jenis:'quran',teks:'إذا قمتم إلى الصلاة فاغسلوا وجوهكم',maksud:'',baris:1}],soal_jawab:[],amalan:[]}:{baris:[{mula:'00:01',teks:'Orang yang berhadas kecil.',jenis:'biasa',ragu:[{kata:'berhadas',pilihan:['berhadis']}]},{mula:'00:08',teks:'إذا قمتم إلى الصلاة فاغسلوا وجوهكم',jenis:'quran',ragu:[]}]};
 return r.fulfill({json:{candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(d)}]}}]}})});
const k=n=>p.getByRole('button',{name:n,exact:true}).click(); const s=async n=>{if(G)await p.screenshot({path:`${G}/${n}.png`})};
try{
 await p.goto(url+'#profil');await p.getByRole('link',{name:'Pengajian talaqqi'}).click();await p.getByText('Pengajian kamu').waitFor();await s('1');
 await p.goto(url+'#talaqqi/tetapan');await p.getByLabel('Kunci',{exact:true}).fill('x');await k('Simpan dan uji');await p.getByText('Kunci berfungsi').waitFor();
 await p.goto(url+'#talaqqi/baru');await p.getByRole('combobox',{name:'Kitab',exact:true}).fill('Safinah al-Naja');await s('2');await k('Mula rakam');
 await p.getByText('Mic terputus').waitFor({state:'hidden'});await p.getByText('Orang yang').waitFor({timeout:40000});await k('Penting!');await s('3');
 // rakaman kekal walaupun buka kitab
 await p.evaluate(()=>{location.hash='#teks/safinah-al-naja/1'});await p.locator('#badan h2').waitFor();
 assert.equal(await p.evaluate(()=>document.body.classList.contains('talaqqi-rakam')),false);
 await p.evaluate(()=>{location.hash='#talaqqi/rakam'});await p.getByText('Orang yang').first().waitFor();
 await k('Tamat');await k('Tamatkan kelas');await p.getByText('Ringkasan kelas.').waitFor({timeout:20000});await p.getByText("Al-Ma'idah 5:6").waitFor();await s('4');
 await p.getByRole('tab',{name:'Transkrip'}).click();await p.getByRole('button',{name:'berhadas'}).click();await p.locator('.pilih button').nth(1).click();await p.getByText('App akan ingat').waitFor();
 await p.locator('#v-talaqqi .balik').click();await p.waitForTimeout(400);console.log('selepas Kembali:',await p.evaluate(()=>location.hash));
 await p.goto(url+'#pdf');const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.locator('#import').click()]);console.log('import PDF ok',!!fc);
 await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(1500);await c.setOffline(true);srv.closeAllConnections();srv.close();await p.goto(url+'#talaqqi');await p.reload();await p.getByText('Pengajian kamu').waitFor();console.log('luar talian ok');
 await p.evaluate(()=>{document.documentElement.dataset.tema='gelap'});await s('5');await p.locator('.senarai a').first().click();await p.getByRole('tab',{name:'Dhobit'}).click();await s('6');
 console.log('LULUS');
}catch(e){await s('gagal');console.error(e.message);process.exitCode=1}finally{if(ralat.length){console.error(ralat);process.exitCode=1}await br.close();srv.close()}
