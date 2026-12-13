/* Hanafuda Play Online — card themes (supporter rewards).
   Previews (themes/<id>/<n>.webp) are public and carry a "PREVIEW" mark.
   The clean art is one encrypted file per theme (themes/<id>/full.bin); the
   server hands out its key only to accounts that own the theme. */
(function(){
const LIST=[
 {id:'malam',n:'Malam Minimalis',e:'Minimalist Night'},
 {id:'minimal',n:'Minimalis',e:'Minimalist'},
 {id:'ukiyoe',n:'Ukiyo-e',e:'Ukiyo-e'},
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
const J=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}};
const JS=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const EMPTY={owned:[],keys:{},admin:false};
let mine=J('hpo-themes',EMPTY);
const tz=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){return''}})();
const local=/^Asia\/(Jakarta|Pontianak|Makassar|Jayapura)$/.test(tz)||/^id\b/i.test(navigator.language||'');
const cur=()=>J('hpo-cur',null)||(local?'idr':'usd');
const setCur=c=>JS('hpo-cur',c);
const money=(c,v)=>c==='idr'?'Rp'+v.toLocaleString('id-ID'):'$'+v;
const price=i=>money(cur(),PRICE[cur()][i]);
const owns=id=>mine.owned.includes(id)&&!!mine.keys[id];
const sel=()=>J('hpo-theme','')||'';
const active=()=>{const s=sel();return s&&owns(s)?s:''};
function set(id){JS('hpo-theme',id||null);if(window.HPO_ON)HPO_ON.push()}
const user=()=>window.HPO_ON&&HPO_ON.user();
async function shop(body){if(!window.HPO_ON)throw new Error('offline');return HPO_ON.shop(body)}
async function refresh(){
 if(!user()){mine=EMPTY;JS('hpo-themes',null);return mine}
 const r=await shop({action:'mine'});mine={owned:r.owned||[],keys:r.keys||{},admin:!!r.admin,all:!!r.all};JS('hpo-themes',mine);return mine}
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
/* the card art in use: the chosen theme once it is unlocked, else the classic deck */
let ON='';
function ready(ms=6000){const id=active();if(!id){ON='';return Promise.resolve('')}
 return Promise.race([load(id).then(()=>ON=id),new Promise(r=>setTimeout(r,ms))]).catch(()=>{ON='';return''})}
const face=cid=>ON&&URLS[ON]&&URLS[ON][cid]||`cards/${cid}.webp`;
const preview=(id,k)=>`themes/${id}/${k}.webp`;
const name=t=>t.n; /* English names come from i18n.js */
/* re-read ownership saved by the app page (the game page may stay open between matches) */
function reload(){mine=J('hpo-themes',EMPTY)}
window.HPO_THEME={reload,LIST,PRICE,cur,setCur,price,money,owns,sel,active,set,refresh,load,ready,face,preview,name,shop,
 mine:()=>mine,isAdmin:()=>!!mine.admin,local};
})();
