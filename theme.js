/* Hanafuda Play Online — card themes (supporter rewards).
   Previews (themes/<id>/<n>.webp) are public and carry a "PREVIEW" mark.
   The clean art is one encrypted file per theme (themes/<id>/full.bin); the
   server hands out its key only to accounts that own the theme. */
(function(){
const LIST=[
 {id:'malam',n:'Malam Minimalis',e:'Minimalist Night'},
 {id:'minimal',n:'Minimalis',e:'Minimalist'},
 {id:'ukiyoe',n:'Ukiyo-e Gading',e:'Ukiyo-e Ivory'},
 {id:'washi',n:'Ukiyo-e',e:'Ukiyo-e'},
 {id:'ukiyoewashi',n:'Ukiyo-e v2',e:'Ukiyo-e v2'},
 {id:'pop',n:'Pop Ceria',e:'Bright Pop'},
 {id:'kertas',n:'Potongan Kertas',e:'Paper Cut'},
 {id:'imut',n:'Imut',e:'Cute'},
 {id:'komik',n:'Komik Aksi',e:'Action Comic'},
 {id:'komikklasik',n:'Komik Klasik',e:'Classic Comic'},
 {id:'lofi',n:'Lo-Fi Santai',e:'Cozy Lo-Fi'},
 {id:'kontemporer',n:'Kontemporer',e:'Contemporary'},
 {id:'flora',n:'Bunga Tersembunyi',e:'Hidden Blossoms'}];
/* [one theme, all themes] */
const PRICE={idr:[49000,249000],usd:[10,60]};
/* card artworks: single cards redrawn, sold one by one or in packs (prices are checked again on the server).
   pop = where the card sits inside its pop-out picture: [x, y, picture width, picture height] */
const ART_SETS=[{id:'ka1',n:'Komik Aksi #1',e:'Action Comic #1',cards:[0,8,28,32,40,44],
 pop:{0:[41,41,460,717],8:[20,41,440,716],28:[20,41,460,716],32:[41,20,460,717],40:[20,20,440,716],44:[20,20,460,716]}},
 {id:'ka2',n:'Komik Aksi #2 · Tane',e:'Action Comic #2 · Animals',cards:[4,12,16,20,24,29,36,41],
 pop:{4:[48,48,471,729],12:[24,48,447,727],16:[24,48,448,727],20:[24,48,472,729],24:[48,24,471,727],29:[24,24,447,725],36:[24,24,448,725],41:[24,24,472,727]}}];
const ART_NAMES={0:['Bangau','Crane'],8:['Tirai Sakura','Cherry Curtain'],28:['Bulan','Moon'],32:['Sake','Sake Cup'],40:['Orang Hujan','Rain Man'],44:['Phoenix','Phoenix'],4:['Uguisu','Bush Warbler'],12:['Kukuk','Cuckoo'],16:['Jembatan','Bridge'],20:['Kupu-kupu','Butterflies'],24:['Babi Hutan','Boar'],29:['Angsa','Geese'],36:['Rusa','Deer'],41:['Walet','Swallow']};
const PACKS=[{id:'pack:ka1-goko',n:'Paket Gokō · 5 Cahaya',set:'ka1',cards:[0,8,28,40,44],idr:59000},
 {id:'pack:ka2-isc',n:'Paket Ino-Shika-Chō',set:'ka2',cards:[20,24,36],idr:39000},
 {id:'pack:ka2-tane',n:'Paket Tane · 8 hewan',set:'ka2',cards:[4,12,16,20,24,29,36,41],idr:99000}];
const ART_PRICE={idr:15000};
/* reward skins: not sold, earned in Arena Musim by reaching Hikari in that mode, or in Story (mode 'kaisar'); the server grants them */
const REWARD_SETS=[{id:'ameninja',mode:'ninja',cards:[40],n:'Ame Ninja',e:'Ame Ninja'},{id:'amesamurai',mode:'samurai',cards:[40],n:'Ame Samurai',e:'Ame Samurai'},{id:'ameshogun',mode:'emperor2',cards:[40],n:'Ame Shogun',e:'Ame Shogun'},
 /* Story · Istana Kaisar: beating the Emperor gives it (the shop grants it from the synced save); worn with the washi Ukiyo-e theme */
 {id:'kaibangau',mode:'kaisar',th:'washi',cards:[0],n:'Bangau Kaisar',e:"Emperor's Crane"}];
const ARTS=[...ART_SETS,...REWARD_SETS].flatMap(s=>s.cards.map(c=>({id:`art:${s.id}-${c}`,set:s.id,cid:c,th:s.th||'',reward:!!s.mode})));
/* skins & packs uploaded from Developer → Dashboard Toko: the shop lists them (mine.dyn); files live in Supabase storage */
const SB_ST='https://kqlqewzwdbbupbewpbye.supabase.co/storage/v1/object/public/';
const DYN={};let dynSig='';
function applyDyn(list){list=list||[];const sig=JSON.stringify(list);if(sig===dynSig)return;dynSig=sig;
 for(const k in DYN)delete DYN[k];
 for(let i=ART_SETS.length-1;i>=0;i--)if(ART_SETS[i].dyn)ART_SETS.splice(i,1);
 for(let i=ARTS.length-1;i>=0;i--)if(ARTS[i].dyn)ARTS.splice(i,1);
 for(let i=PACKS.length-1;i>=0;i--)if(PACKS[i].dyn)PACKS.splice(i,1);
 const at=ARTS.findIndex(a=>a.reward);
 list.filter(x=>x.k==='art').forEach(x=>{DYN[x.id]=x;let S=ART_SETS.find(q=>q.id===x.set);
  if(!S){S={id:x.set,n:x.sn||x.set,e:x.sn||x.set,cards:[],dyn:true};ART_SETS.push(S)}S.cards.push(x.cid);
  ARTS.splice(at<0?ARTS.length:ARTS.findIndex(a=>a.reward),0,{id:x.id,set:x.set,cid:x.cid,th:x.th||'',reward:false,dyn:true})});
 list.filter(x=>x.k==='pack').forEach(x=>PACKS.push({id:x.id,n:x.n,e:x.e,set:x.set,cards:x.cards||[],idr:x.idr||0,dyn:true}))}
const dynUrl=(a,ext)=>`${SB_ST}arts/${a.set}/${a.cid}.${ext}?v=${(DYN[a.id]||{}).v||1}`;
const rewardOf=aid=>{const a=ARTS.find(x=>x.id===aid);return a&&a.reward?REWARD_SETS.find(r=>r.id===a.set):null};
const J=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}};
const JS=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const EMPTY={owned:[],arts:[],keys:{},admin:false};
/* STORY_THEME: the washi Ukiyo-e theme, won by finishing the 12 dojos (the old 'ukiyoe' = Ukiyo-e Gading is now an ordinary developer-only theme);
   the palace duels show it month by month (KAISAR_THEME is the same theme) */
const FREE=['flora'],STORY_THEME='washi',KAISAR_THEME='washi';
let mine=J('hpo-themes',EMPTY);if(!mine.arts)mine.arts=[];applyDyn(mine.dyn);
const tz=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){return''}})();
const local=/^Asia\/(Jakarta|Pontianak|Makassar|Jayapura)$/.test(tz)||/^id\b/i.test(navigator.language||'');
const cur=()=>J('hpo-cur',null)||(local?'idr':'usd');
const setCur=c=>JS('hpo-cur',c);
/* dollars (card, through Polar): the server sends the prices in cents, only for what can be bought right now; empty = closed */
const usd=id=>{const c=(mine.usd||{})[id];return c?'$'+(c%100?(c/100).toFixed(2):c/100):''},usdOpen=()=>Object.keys(mine.usd||{}).length>0,dol=()=>cur()==='usd'&&usdOpen();
const money=(c,v)=>c==='idr'?'Rp'+v.toLocaleString('id-ID'):'$'+v;
const price=(i,id)=>cur()==='idr'?money('idr',pr(id||(i?'*':'')).now):money(cur(),PRICE[cur()][i]);
const owns=id=>mine.owned.includes(id)&&!!mine.keys[id];
const sel=()=>J('hpo-theme','')||'';
/* players may use Klasik, the free themes and Ukiyo-e once Story is finished; the developer may use any theme */
const storyDone=()=>{if(mine.story&&mine.story.done)return true;try{const m=(JSON.parse(localStorage.getItem('kk-story'))||{}).m||{};for(let i=0;i<12;i++)if(!((m[i]||[])[3]>0))return false;return true}catch(e){return false}};
/* reward themes: won by reaching Hikari in Matsuri (the shop lists them in mine.reward) */
const isReward=id=>(mine.reward||[]).includes(id);
const usable=id=>owns(id)&&(mine.admin||FREE.includes(id)||isReward(id)||id===STORY_THEME&&storyDone());
const kaisarOwned=()=>owns(KAISAR_THEME);
const active=()=>{const s=sel();return s&&usable(s)?s:''};
function set(id){JS('hpo-theme',id||null);if(window.HPO_ON)HPO_ON.push()}
const user=()=>window.HPO_ON&&HPO_ON.user();
async function shop(body){if(!window.HPO_ON)throw new Error('offline');return HPO_ON.shop(body)}
async function refresh(){
 /* guests get the free themes too (the shop answers a guest sign-in with them) */
 if(!user()&&mine.owned.some(t=>!FREE.includes(t))){mine=EMPTY;JS('hpo-themes',null)}
 const r=await shop({action:'mine'});mine={owned:r.owned||[],arts:r.arts||[],keys:r.keys||{},admin:!!r.admin,all:!!r.all,story:r.story||null,guest:!!r.guest,reward:r.reward||[],cat:r.cat||{},dyn:r.dyn||[],usd:r.usd||{},pets:r.pets||[]};applyDyn(mine.dyn);JS('hpo-themes',mine);return mine}
/* decrypt a theme once per page; result: 48 object URLs */
const URLS={},LOADING={};
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function load(id){
 if(URLS[id])return Promise.resolve(URLS[id]);
 if(LOADING[id])return LOADING[id];
 return LOADING[id]=(async()=>{
  const k=mine.keys[id];if(!k)throw new Error('locked');
  const res=await fetch(`themes/${id}/full.bin`);if(!res.ok)throw new Error('download');
  const buf=new Uint8Array(await res.arrayBuffer());
  const key=await crypto.subtle.importKey('raw',b64(k),'AES-GCM',false,['decrypt']);
  const plain=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},key,buf.slice(12)));
  const n=new DataView(plain.buffer).getUint32(0,true),idx=JSON.parse(new TextDecoder().decode(plain.slice(4,4+n))),o=4+n;
  return URLS[id]=idx.map(([s,l])=>URL.createObjectURL(new Blob([plain.slice(o+s,o+s+l)],{type:'image/webp'})))
 })().finally(()=>{delete LOADING[id]})}
/* Matsuri: the room hands out the festival theme, how many months (from January) wear it for this player, and
   only the keys of those months (ks[g] opens cards 8g..8g+7 of the Matsuri copy in storage artc/mat/<theme>/<g>.bin,
   made by supabase/functions/mat-gen; the paid theme's own key is never sent). The other cards stay Klasik,
   the player's own theme and skins are off. matsuri(null) ends it. */
let MAT=null;const MURL={};
const MAT_BASE='https://kqlqewzwdbbupbewpbye.supabase.co/storage/v1/object/public/artc/mat/';
function matGroup(theme,g,k){const id=theme+'-'+g;if(MURL[id])return Promise.resolve(MURL[id]);
 return (async()=>{const res=await fetch(`${MAT_BASE}${theme}/${g}.bin`);if(!res.ok)throw new Error('download');
  const buf=new Uint8Array(await res.arrayBuffer());
  const key=await crypto.subtle.importKey('raw',b64(k),'AES-GCM',false,['decrypt']);
  const plain=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},key,buf.slice(12)));
  const n=new DataView(plain.buffer).getUint32(0,true),idx=JSON.parse(new TextDecoder().decode(plain.slice(4,4+n))),o=4+n;
  return MURL[id]=idx.map(([s,l])=>URL.createObjectURL(new Blob([plain.slice(o+s,o+s+l)],{type:'image/webp'})))})()}
function matsuri(m){if(!m||!m.theme){MAT=null;return Promise.resolve(false)}
 MAT={id:m.theme,n:Math.max(0,Math.min(12,m.months|0)),u:{}};WORN={};const M=MAT;
 return Promise.all((m.ks||[]).map((k,g)=>k?matGroup(m.theme,g,k).then(us=>{us.forEach((u,i)=>{M.u[8*g+i]=u})}).catch(()=>{}):0)).then(()=>Object.keys(M.u).length>0)}
const matFace=cid=>MAT&&(cid>>2)<MAT.n&&MAT.u[cid]?MAT.u[cid]:`cards/${cid}.webp`;
/* Story · Istana Kaisar: the duels open the washi Ukiyo-e theme (the Emperor's reward) two months at a time on every
   card (both players): duel j wears months 0..2j+1, the Emperor's duel all 48. The shop (action 'kaisar') hands out
   the keys of themes/washi/g<g>.bin (cards 8g..8g+7) for the duels the synced save has reached; once the theme is
   owned its own key is used. showcase(months) wears it; showcase(null) ends it. */
let SHOW=null;const GURL={};
function kaiGroup(g,k){if(GURL[g])return Promise.resolve(GURL[g]);
 return (async()=>{const res=await fetch(`themes/${KAISAR_THEME}/g${g}.bin`);if(!res.ok)throw new Error('download');
  const buf=new Uint8Array(await res.arrayBuffer());
  const key=await crypto.subtle.importKey('raw',b64(k),'AES-GCM',false,['decrypt']);
  const plain=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},key,buf.slice(12)));
  const n=new DataView(plain.buffer).getUint32(0,true),idx=JSON.parse(new TextDecoder().decode(plain.slice(4,4+n))),o=4+n;
  return GURL[g]=idx.map(([s,l])=>URL.createObjectURL(new Blob([plain.slice(o+s,o+s+l)],{type:'image/webp'})))})()}
async function showcase(n){if(n==null){SHOW=null;return 0}
 const S={};SHOW=S;const m=Math.min(48,n*4);
 if(mine.keys[KAISAR_THEME]){let U;try{U=await load(KAISAR_THEME)}catch(e){U=null}if(SHOW!==S)return 0;
  if(U){for(let c=0;c<m;c++)S[c]=U[c];return m}}
 if(!user())return 0;
 if(window.HPO_ON)await HPO_ON.push().catch(()=>{});
 let r;try{r=await shop({action:'kaisar'})}catch(e){return 0}if(SHOW!==S)return 0;
 const ks=(r&&r.ks)||[],need=Math.ceil(m/8);
 await Promise.all(ks.slice(0,need).map((k,g)=>k?kaiGroup(g,k).then(us=>{us.forEach((u,i)=>{if(8*g+i<m)S[8*g+i]=u})}).catch(()=>{}):0));
 return SHOW===S?Object.keys(S).length:0}
const showFace=cid=>SHOW[cid]||`cards/${cid}.webp`;
/* the card art in use: the chosen theme once it is unlocked, else the classic deck */
let ON='';
function ready(ms=6000){const id=active(),arts=Promise.all([readyArts(),readyOpp()]);
 const th=id?load(id).then(()=>ON=id).catch(()=>{ON='';return''}):(ON='',Promise.resolve(''));
 return Promise.race([Promise.all([th,arts]).then(()=>ON),new Promise(r=>setTimeout(r,ms))])}
/* artworks: owned ones are worn automatically; hpo-art keeps the player's choice per card ('' = classic/theme) */
const ownsArt=a=>(mine.arts||[]).includes(a)&&!!mine.keys[a];
/* each skin belongs to one theme (a.th, '' = Klasik) and is worn only while that theme is on; hpo-art keeps the choice per card (key cid, or '<theme>:cid') */
const thOf=a=>a&&a.th||'';
const artPick=(cid,th='')=>{const ch=J('hpo-art',{}),k=th?th+':'+cid:cid;if(k in ch)return ch[k]&&ownsArt(ch[k])&&thOf(ARTS.find(x=>x.id===ch[k]))===th?ch[k]:'';const a=ARTS.find(x=>x.cid===cid&&thOf(x)===th&&ownsArt(x.id));return a?a.id:''};
const artOf=cid=>MAT||SHOW?'':artPick(cid,active());
function wearArt(cid,aid,th){th=th||thOf(ARTS.find(x=>x.id===aid))||'';const ch=J('hpo-art',{});ch[th?th+':'+cid:cid]=aid||'';JS('hpo-art',ch)}
const AURL={},ALOAD={};
function loadArt(aid){
 if(AURL[aid])return Promise.resolve(AURL[aid]);if(ALOAD[aid])return ALOAD[aid];
 const a=ARTS.find(x=>x.id===aid);
 return ALOAD[aid]=(async()=>{const k=mine.keys[aid];if(!a||!k)throw new Error('locked');
  const res=await fetch(DYN[aid]?dynUrl(a,'bin'):`arts/${a.set}/${a.cid}.bin`);if(!res.ok)throw new Error('download');
  const buf=new Uint8Array(await res.arrayBuffer());
  const key=await crypto.subtle.importKey('raw',b64(k),'AES-GCM',false,['decrypt']);
  const plain=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},key,buf.slice(12)));
  const n=new DataView(plain.buffer).getUint32(0,true),idx=JSON.parse(new TextDecoder().decode(plain.slice(4,4+n))),o=4+n;
  const [card,pop]=idx.map(([s,l])=>URL.createObjectURL(new Blob([plain.slice(o+s,o+s+l)],{type:'image/webp'})));
  return AURL[aid]={card,pop}})().finally(()=>{delete ALOAD[aid]})}
const artPreview=aid=>{const a=ARTS.find(x=>x.id===aid);return a?(DYN[aid]?dynUrl(a,'webp'):`arts/${a.set}/${a.cid}.webp`):''};
const artName=(aid,en)=>{const a=ARTS.find(x=>x.id===aid),r=rewardOf(aid),d=DYN[aid];return r?r[en?'e':'n']:d?(en&&d.e||d.n):a?ART_NAMES[a.cid][en?1:0]:''};
/* prices from the shop catalog (Developer → Dashboard Toko): normal price, promo, label, hidden. The server checks them again at checkout. */
/* pet yang dijual (gambar pet/<k>.webp, model di pet3d.js). Belum tampil untuk pemain sampai produknya dinyalakan di Developer → Dashboard Toko
   (baris katalog dengan hidden=false); developer selalu melihat dan boleh memakai semuanya */
const PETS=[{k:'naga',n:'Ryūsei',j:['Naga','Dragon'],s:'ryu',d:['Menyemburkan api saat yaku jadi','Breathes fire when you make a yaku']},{k:'homura',n:'Homura',j:['Hōō','Phoenix'],s:'hoo',d:['Terbang dengan sayap menyala saat yaku jadi','Takes flight on glowing wings when you make a yaku']},{k:'mikazuki',n:'Mikazuki',j:['Kelinci bulan','Moon rabbit'],s:'usa',d:['Menumbuk mochi, menjatuhkan bulan saat yaku jadi','Pounds mochi and drops the moon when you make a yaku']},{k:'kaede',n:'Kaede',j:['Rusa','Deer'],s:'sika',d:['Menerjang di antara daun maple saat yaku jadi','Charges through swirling maple leaves when you make a yaku']},{k:'chitose',n:'Chitose',j:['Bangau','Crane'],s:'tsuru',d:['Menari dengan sayap terbuka saat menang','Dances with open wings when you win']},{k:'shigure',n:'Shigure',j:['Katak berpayung','Umbrella frog'],s:'kero',d:['Memutar payung saat yaku jadi, berteduh saat kalah','Twirls the umbrella on a yaku, shelters under it when you lose']},{k:'shion',n:'Shion',j:['Momonga','Flying squirrel'],s:'momo',d:['Melayang dengan selaput terbang terbuka saat yaku jadi','Glides on open wings when you make a yaku']},{k:'koki',n:'Kōki',j:['Kirin','Kirin'],s:'kirin',lk:'kaisar',d:['Melompat dengan surai menyala keemasan saat yaku jadi','Leaps with a glowing golden mane when you make a yaku']},{k:'mamori',n:'Mamori',j:['Komainu','Komainu'],s:'koma',lk:'guard',d:['Merunduk siaga lalu mengaum saat yaku jadi','Crouches on guard, then roars when you make a yaku']}].map(p=>({...p,id:'pet:'+p.k})),PET_PRICE=29000;
const ownsPet=id=>(mine.pets||[]).includes(id),petShown=id=>{const c=(mine.cat||{})[id];return !!c&&c.h===false};
/* pet istana baru bisa dibeli setelah lawannya kalah di Story: Kōki = Kaisar, Mamori = keenam pengawal. Server memeriksa lagi. '' = terbuka */
const petGate=id=>{const p=PETS.find(q=>q.id===id);if(!p||!p.lk||ownsPet(id))return'';const s=mine.story||{};let k=[];try{k=(JSON.parse(localStorage.getItem('kk-story'))||{}).k||[]}catch(e){}
 const ok=storyDone()&&(p.lk==='kaisar'?s.kaisar||k[6]>0:s.kw>=6||[0,1,2,3,4,5].every(i=>k[i]>0));return ok?'':p.lk};
/* boleh dipakai: pet gratis, yang dibeli, dan semuanya untuk developer */
const petOk=k=>!PETS.some(p=>p.k===k)||!!mine.admin||ownsPet('pet:'+k);
const basePr=id=>id&&id.startsWith('pet:')?PET_PRICE:id==='*'?PRICE.idr[1]:id&&id.startsWith('pack:')?(PACKS.find(p=>p.id===id)||{}).idr:id&&id.startsWith('art:')?ART_PRICE.idr:PRICE.idr[0];
function pr(id){const c=(mine.cat||{})[id],was=c&&c.p||basePr(id),on=c&&c.s!=null&&(!c.to||Date.parse(c.to)>Date.now());
 return{now:on?c.s:was,was,sale:on,to:on?c.to:null,off:on?Math.round((1-c.s/was)*100):0,label:c&&c.l||'',hidden:!!(c&&c.h),banner:!!(c&&c.b),pin:!!(c&&c.pin)}}
const artPrice=id=>money('idr',id?pr(id).now:Math.min(...ARTS.filter(a=>!a.reward).map(a=>pr(a.id).now)));
let WORN={};
function readyArts(){const ids=[...new Set(DECKIDS.map(artOf).filter(Boolean))];WORN={};
 return Promise.all(ids.map(aid=>loadArt(aid).then(u=>{const a=ARTS.find(x=>x.id===aid);WORN[a.cid]=u.card}).catch(()=>{})))}
const DECKIDS=[...Array(48).keys()];
const face=cid=>MAT?matFace(cid):SHOW?showFace(cid):WORN[cid]||ON&&URLS[ON]&&URLS[ON][cid]||`cards/${cid}.webp`;
/* the deck without this player's artworks (theme or classic): used for cards another player owns */
const baseFace=cid=>MAT?matFace(cid):SHOW?showFace(cid):ON&&URLS[ON]&&URLS[ON][cid]||`cards/${cid}.webp`;
const wears=cid=>!MAT&&!SHOW&&!!WORN[cid];
/* online: the artworks I wear (card id -> art id), sent to the room so my opponent sees them */
const wornMap=()=>{const m={};DECKIDS.forEach(c=>{const a=artOf(c);if(a)m[c]=a});return m}; /* not WORN: it may still be loading when the room starts */
/* online: the opponent's artworks. The room hands out the key of the opponent-view copy only
   (storage bucket artc/<set>/<cid>.c.bin, made by supabase/functions/artc-gen: the card picture, never the pop-out) */
const OPPON={},OPPK={};
function setOppArts(map){const jobs=[];for(const cid in map||{}){const [aid,k]=map[cid];if(OPPK[cid]===aid)continue;OPPK[cid]=aid;
  const a=ARTS.find(x=>x.id===aid);if(!a||!k)continue;
  jobs.push((async()=>{const res=await fetch(`https://kqlqewzwdbbupbewpbye.supabase.co/storage/v1/object/public/artc/${a.set}/${a.cid}.c.bin`);if(!res.ok)throw new Error('download');
   const buf=new Uint8Array(await res.arrayBuffer());const key=await crypto.subtle.importKey('raw',b64(k),'AES-GCM',false,['decrypt']);
   const plain=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},key,buf.slice(12)));
   const n=new DataView(plain.buffer).getUint32(0,true),idx=JSON.parse(new TextDecoder().decode(plain.slice(4,4+n))),o=4+n;
   OPPON[cid]=URL.createObjectURL(new Blob([plain.slice(o+idx[0][0],o+idx[0][0]+idx[0][1])],{type:'image/webp'}))})().catch(()=>{delete OPPK[cid]}))}
 return Promise.all(jobs).then(()=>jobs.length)}
function clearOppArts(){for(const c in OPPON){URL.revokeObjectURL(OPPON[c]);delete OPPON[c]}for(const c in OPPK)delete OPPK[c]}
const oppOnline=cid=>OPPON[cid]||baseFace(cid);
const hasOppOnline=cid=>!!OPPON[cid];
/* test mode, admin only: open the site with ?uji=artlawan (?uji=off ends it). In matches against the AI the
   opponent wears every artwork on the cards it owns, while your own cards stay classic. */
try{const q=new URLSearchParams(location.search).get('uji');if(q==='artlawan')JS('hpo-uji','artlawan');else if(q==='off')JS('hpo-uji',null)}catch(e){}
const uji=()=>J('hpo-uji','')==='artlawan'&&!!mine.admin;
const OPP={};
function readyOpp(){if(!uji())return Promise.resolve();
 return Promise.all(ARTS.map(a=>OPP[a.cid]?0:loadArt(a.id).then(u=>{OPP[a.cid]=u.card}).catch(()=>{OPP[a.cid]=artPreview(a.id)})))}
const oppFace=cid=>SHOW?showFace(cid):OPP[cid]||`cards/${cid}.webp`;
const preview=(id,k)=>`themes/${id}/${k}.webp`;
const name=t=>t.n; /* English names come from i18n.js */
/* re-read ownership saved by the app page (the game page may stay open between matches) */
function reload(){MAT=null;SHOW=null;mine=J('hpo-themes',EMPTY);if(!mine.arts)mine.arts=[];applyDyn(mine.dyn)}
window.HPO_THEME={PETS,petGate,ownsPet,petShown,petOk,KAISAR_THEME,kaisarOwned,thOf,isReward,matsuri,showcase,storyDone,usable,artPick,FREE,STORY_THEME,ART_SETS,REWARD_SETS,rewardOf,ARTS,PACKS,ART_NAMES,ownsArt,artOf,wearArt,loadArt,artPreview,artName,artPrice,pr,reload,LIST,PRICE,cur,setCur,usd,usdOpen,dol,price,money,owns,sel,active,set,refresh,load,ready,face,preview,name,shop,
 uji,oppFace,baseFace,wears,wornMap,setOppArts,clearOppArts,oppOnline,hasOppOnline,mine:()=>mine,isAdmin:()=>!!mine.admin,local};
})();
