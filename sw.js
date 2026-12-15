// Hanafuda Play Online — service worker
// Cards & images: cache-first (instant after first visit).
// Pages & scripts: network-first, falling back to cache (works offline).
const V='hpo-v123';
const IMG=V+'-img', APP=V+'-app', EXT=V+'-ext';
const CARDS=[...Array(48).keys(),'back'].map(i=>'cards/'+i+'.webp');
const BACKS=[...Array(12).keys()].map(i=>'backs/'+(i+1)+'.webp');
const RANKS=[0,1,2,3,4].map(i=>'ranks/'+i+'.webp');
const SHELL=['./','index.html','game.html','i18n.js','online.js','friends.js','sound.js','theme.js','arena.js','manifest.webmanifest','icon-192.png'];

self.addEventListener('install',e=>{
  e.waitUntil(Promise.all([
    caches.open(IMG).then(c=>c.addAll(CARDS.concat(BACKS,RANKS))),
    caches.open(APP).then(c=>c.addAll(SHELL))
  ]).catch(()=>{}).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>!k.startsWith(V)).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

const cacheFirst=async(req,name)=>{
  const c=await caches.open(name);const hit=await c.match(req,{ignoreSearch:true});if(hit)return hit;
  let res;try{res=await fetch(req)}catch(e){await new Promise(r=>setTimeout(r,300));res=await fetch(req)}
  if(!res.ok&&res.type!=='opaque'){try{const again=await fetch(req,{cache:'reload'});if(again.ok)res=again}catch(e){}}
  if(res.ok||res.type==='opaque')c.put(req,res.clone());return res;
};
const networkFirst=async(req,name)=>{
  const c=await caches.open(name);
  const key=req.url.split('?')[0].split('#')[0];
  try{const res=await fetch(req.url,{cache:'no-cache',credentials:'same-origin'});if(res.ok)c.put(key,res.clone());return res}
  catch(err){const hit=await c.match(key)||await c.match(req,{ignoreSearch:true});if(hit)return hit;throw err}
};

self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    if(/\.(webp|png|jpg|svg|mp3)$/.test(u.pathname))return e.respondWith(cacheFirst(r,IMG));
    if(u.pathname.includes('/supabase/'))return;
    return e.respondWith(networkFirst(r,APP));
  }
  if(u.hostname==='cdn.jsdelivr.net'||u.hostname==='fonts.gstatic.com')return e.respondWith(cacheFirst(r,EXT));
  if(u.hostname==='fonts.googleapis.com')return e.respondWith(networkFirst(r,EXT));
  // everything else (Supabase API/Realtime) goes straight to the network
});
