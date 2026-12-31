// Hanafuda Play Online — service worker
// Cards & images: cache-first (instant after first visit).
// Pages & scripts: network-first, falling back to cache (works offline).
const V='hpo-v341' /* naikkan juga data-ver di baris <html> index.html (dipakai Catatan error & buka cepat) */
/* Gambar, mp3 & file terenkripsi (.bin tema/skin/BGM, juga skin & Matsuri di storage Supabase) TIDAK ikut V:
   cache-nya tetap antar rilis, jadi pemain tidak unduh ulang tiap update atau tiap buka app.
   WAJIB naikkan IV kalau ada file gambar/mp3/.bin yang DIGANTI dengan nama sama (file baru bernama baru tidak perlu).
   Skin upload Developer (storage arts/...?v=N) aman: versinya ada di URL. */
const IV='img-3';
const IMG='hpo-'+IV, APP=V+'-app', EXT='hpo-ext-1'; /* EXT: font & library CDN, URL-nya sudah berversi */
const CARDS=[...Array(48).keys(),'back'].map(i=>'cards/'+i+'.webp');
const BACKS=[...Array(12).keys()].map(i=>'backs/'+(i+1)+'.webp');
const RANKS=[0,1,2,3,4].map(i=>'ranks/'+i+'.webp');
const SHELL=['./','index.html','game.html','sim.js','i18n.js','online.js','friends.js','sound.js','theme.js','arena.js','reward.js','oya.js','pixel.js','install.js','avatar.js','getar.js','yaku3d.js','bayar.js','qr.js','dev.js','pet.js','pet3d.js','manifest.webmanifest','hana-192.png','favicon.png'];

/* Buka cepat: kalau index.html yang baru diterima masih rilis V ini (data-ver di tag <html>), semua skrip langsung diambil
   dari simpanan HP dan diperiksa ulang di belakang. Ada rilis baru = network-first seperti biasa, jadi rilis tetap langsung tampil. */
const SAMA='__sama';let sama=null;
const cekSama=async res=>{let a='';try{const rd=res.clone().body.getReader(),d=new TextDecoder();for(let i=0;i<4&&!/data-ver="[^"]*"/.test(a);i++){const q=await rd.read();if(q.done)break;a+=d.decode(q.value,{stream:true})}rd.cancel().catch(()=>{})}catch(e){}
  sama=(a.match(/data-ver="([^"]*)"/)||[])[1]===V.slice(4);caches.open(APP).then(c=>c.put(SAMA,new Response(sama?'1':''))).catch(()=>{})};
const bacaSama=async()=>{if(sama===null){const h=await(await caches.open(APP)).match(SAMA);sama=!!h&&await h.text()==='1'}return sama};

self.addEventListener('install',e=>{
  e.waitUntil(Promise.all([
    caches.open(IMG).then(c=>Promise.all(CARDS.concat(BACKS,RANKS).map(u=>c.match(u).then(h=>h||c.add(u))))),
    caches.open(APP).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'}))))
  ]).catch(()=>{}).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>!k.startsWith(V)&&k!==IMG&&k!==EXT).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

const cacheFirst=async(req,name,exact)=>{
  const c=await caches.open(name);const hit=await c.match(req,{ignoreSearch:!exact});if(hit&&!(hit.type==='opaque'&&req.mode==='cors'))return hit; /* a copy saved without CORS cannot answer a CORS request */
  let res;try{res=await fetch(req)}catch(e){await new Promise(r=>setTimeout(r,300));res=await fetch(req)}
  if(!res.ok&&res.type!=='opaque'){try{const again=await fetch(req,{cache:'reload'});if(again.ok)res=again}catch(e){}}
  if(res.ok||res.type==='opaque')c.put(req,res.clone());return res;
};
/* pages & scripts: the network first (a release shows at once), but on a slow connection the saved copy is
   used after 2.5 s and the download carries on in the background for the next visit */
const networkFirst=async(req,name)=>{
  const c=await caches.open(name);
  const key=req.url.split('?')[0].split('#')[0];
  const net=fetch(req.url,{cache:'no-cache',credentials:'same-origin'}).then(res=>{if(res.ok)c.put(key,res.clone());return res});
  const utama=/\/(index\.html)?$/.test(new URL(key).pathname);
  const saved=async()=>await c.match(key)||await c.match(req,{ignoreSearch:true});
  const hit0=await saved();
  if(!hit0){try{return await net}catch(err){throw err}}
  net.catch(()=>{});
  if(!utama&&name===APP&&await bacaSama())return hit0;
  return Promise.race([net.catch(()=>hit0),new Promise(r=>setTimeout(()=>r(hit0),2500))]).then(res=>res.ok?res:hit0).then(async res=>{if(utama&&name===APP)await cekSama(res);return res});
};

self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    if(/\.(webp|png|jpg|svg|mp3)$/.test(u.pathname)||/\/(bgm|themes|arts)\/.+\.bin$/.test(u.pathname))return e.respondWith(cacheFirst(r,IMG));
    if(/\/pet\/.+\.bin$/.test(u.pathname))return e.respondWith(cacheFirst(r,IMG,true)); /* model pet: versinya di URL (?v=N, pet3d.js) */
    if(u.pathname.includes('/supabase/'))return;
    return e.respondWith(networkFirst(r,APP));
  }
  // encrypted skins & Matsuri copies in Supabase storage (public buckets artc/arts): same rule as the pictures
  if(u.hostname==='kqlqewzwdbbupbewpbye.supabase.co'&&/^\/storage\/v1\/object\/public\/(artc|arts)\//.test(u.pathname))return e.respondWith(cacheFirst(r,IMG,true));
  if(u.hostname==='cdn.jsdelivr.net'||u.hostname==='fonts.gstatic.com')return e.respondWith(cacheFirst(r,EXT));
  if(u.hostname==='fonts.googleapis.com')return e.respondWith(networkFirst(r,EXT));
  // everything else (Supabase API/Realtime) goes straight to the network
});
