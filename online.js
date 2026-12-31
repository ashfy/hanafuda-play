/* Hanafuda Play Online — shared Supabase client (guest sign-in, Google login, cloud save, room calls).
   The publishable key is meant to be public; the server checks every move and RLS guards each save. */
(function(){
const SB_URL='https://kqlqewzwdbbupbewpbye.supabase.co',SB_KEY='sb_publishable_1uCyWBHW5Kt_0ui5abKbWQ_Pok6cx03';
const BASE=location.origin+location.pathname.replace(/[^/]*$/,'');
let lib=null,cl=null,clP=null;
function load(){return lib||(lib=new Promise((res,rej)=>{if(window.supabase)return res(window.supabase);/* with CORS first, so an error inside the library keeps its details (HPO_ERRX in sim.js); if that fails, the plain way */
 const go=cors=>{const s=document.createElement('script');if(cors)s.crossOrigin='anonymous';s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';s.onload=()=>{if(!cors)window.HPO_LIBRAW=1;res(window.supabase)};
  s.onerror=()=>{s.remove();if(cors)return go(false);lib=null;rej(new Error('Gagal memuat koneksi online. Periksa internetmu.'))};document.head.appendChild(s)};go(true)}))}
/* ?tab=1 on the page keeps the guest login per browser tab (for testing two players in one browser) */
try{if(/[?&]tab=1/.test(location.search))sessionStorage.setItem('hpo-tab','1')}catch(e){}
const tabOnly=()=>{try{return sessionStorage.getItem('hpo-tab')==='1'}catch(e){return false}};
const store=()=>tabOnly()?sessionStorage:localStorage;
const isTop=window.parent===window;

/* Developer → Coba sebagai pemain baru: no account, no cloud save, nothing sent */
const SIM=()=>!!(window.HPO_SIM&&HPO_SIM.on);
async function base(){if(SIM())throw new Error('Mode coba pemain baru: login dan online dimatikan.');if(cl)return cl;if(clP)return clP;
 clP=(async()=>{const L=await load();
  cl=L.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:isTop,flowType:'pkce',storageKey:'hpo-auth',storage:store()}});
  await cl.auth.getSession();return cl})();
 try{return await clP}finally{clP=null}}
async function client(){const c=await base();const{data}=await c.auth.getSession();
 if(!data.session){const r=await c.auth.signInAnonymously();if(r.error){const m=/anonymous/i.test(r.error.message)?'Login tamu belum diaktifkan di server.':r.error.message;throw new Error(m)}}
 return c}
async function call(body){const c=await client();const{data,error}=await c.functions.invoke('room',{body});
 if(error){let m=error.message;try{const j=await error.context.json();m=j.error||m}catch(e){}throw new Error(m)}
 if(data&&data.error)throw new Error(data.error);return data}

async function shop(body){const c=await client();const{data,error}=await c.functions.invoke('shop',{body});
 if(error){let m=error.message;try{const j=await error.context.json();m=j.error||m}catch(e){}throw new Error(m)}
 if(data&&data.error)throw new Error(data.error);return data}

/* ---------- Google account ---------- */
const J=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}};
const JS=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
/* is there a stored Google (non-guest) session? read without loading the library */
function storedUser(){if(SIM())return null;try{const s=JSON.parse(store().getItem('hpo-auth'));const u=s&&(s.user||(s.currentSession&&s.currentSession.user));return u&&!u.is_anonymous?u:null}catch(e){return null}}
let USER=storedUser(),listeners=[];
const emit=()=>listeners.forEach(f=>{try{f(USER,SYNC)}catch(e){}});
const SYNC={state:USER?'idle':'off',at:J('hpo-sync-at',0),err:''};
function setSync(st,err){SYNC.state=st;SYNC.err=err||'';if(st==='ok'){SYNC.at=Date.now();JS('hpo-sync-at',SYNC.at)}emit()}
function profileOf(u){if(!u)return null;const m=u.user_metadata||{};return{id:u.id,name:m.full_name||m.name||'',first:(m.given_name||m.full_name||m.name||'').split(' ')[0],email:u.email||m.email||'',gphoto:m.avatar_url||m.picture||'',avatar:avMine(u.id,m.avatar_url||m.picture||'')}}
/* the picture this player chose (#profil → Ubah foto profil), remembered on the device so it shows at once; the server's answer to me_upsert keeps it right */
const avMine=(id,g)=>{const o=J('hpo-av',null);return o&&o.id===id?o.a||'':g};
function setAv(id,a){const o=J('hpo-av',null);if(o&&o.id===id&&(o.a||'')===(a||''))return;JS('hpo-av',{id,a:a||''});emit()}
/* uploaded photos this player reported stay hidden on this device */
const avShow=u=>u&&J('hpo-avhide',[]).includes(u)?null:u||null;
const avHide=u=>{if(u)JS('hpo-avhide',[...J('hpo-avhide',[]).filter(x=>x!==u),u].slice(-60))};
const avIsUp=u=>/\/object\/public\/avatars\//.test(u||'');

async function loginGoogle(ret){
 try{sessionStorage.setItem('hpo-ret',ret||location.hash||'#profil')}catch(e){}
 const c=await base();const{data}=await c.auth.getSession();const u=data.session&&data.session.user;
 const opts={redirectTo:BASE,queryParams:{prompt:'select_account'}};
 /* a guest keeps the same account (and its online rooms) by linking Google to it */
 if(u&&u.is_anonymous){const r=await c.auth.linkIdentity({provider:'google',options:opts});if(!r.error)return;
  if(!/already|exists|linked/i.test(r.error.message))throw new Error(r.error.message)}
 const r=await c.auth.signInWithOAuth({provider:'google',options:opts});if(r.error)throw new Error(r.error.message)}
async function logout(){await push(true).catch(()=>{});const c=await base();await c.auth.signOut({scope:'local'});USER=null;setSync('off');emit()}

/* ---------- cloud save: merge so nothing is lost ---------- */
const KEYS=['kk-prog','kk-story','kk-stats','kk-yaku','hpo-daily','hpo-tut','hpo-name','hpo-set','hpo-back','hpo-theme','hpo-h2h','hpo-hf-story','hpo-hf-buka','hpo-rst'];
const snap=()=>{const o={};KEYS.forEach(k=>{const v=J(k,null);if(v!=null)o[k]=v});return o};
const maxMap=(a,b)=>{const o={...(a||{})};for(const k in(b||{}))o[k]=Math.max(+o[k]||0,+b[k]||0);return o};
/* hpo-rst = {key: time of its last reset or restore} (Developer → Reset progres): the side with the older time is dropped
   instead of merged, so another phone cannot bring the old progress back */
function merge(L,C){const ra=L['hpo-rst']||{},rb=C['hpo-rst']||{};L={...L};C={...C};
 for(const k of new Set([...Object.keys(ra),...Object.keys(rb)])){const x=ra[k]||0,y=rb[k]||0;if(x<y)delete L[k];else if(y<x)delete C[k]}
 const o={...C,...L};if(L['hpo-rst']||C['hpo-rst'])o['hpo-rst']=maxMap(ra,rb);
 if(L['kk-prog']||C['kk-prog']){const a=L['kk-prog']||{},b=C['kk-prog']||{};o['kk-prog']={...b,...a,u:Math.max(a.u||0,b.u||0),st:maxMap(b.st,a.st)}}
 if(L['kk-story']||C['kk-story']){const a=L['kk-story']||{},b=C['kk-story']||{},mm=(x,y)=>{const r={};for(const k of new Set([...Object.keys(x||{}),...Object.keys(y||{})]))r[k]=[0,1,2,3].map(j=>Math.max(((x||{})[k]||[])[j]||0,((y||{})[k]||[])[j]||0));return r};
  o['kk-story']={v:2,m:mm(a.m,b.m),b:mm(a.b,b.b),cards:[...new Set([...(a.cards||[]),...(b.cards||[])])],k:[0,1,2,3,4,5,6].map(j=>Math.max((a.k||[])[j]||0,(b.k||[])[j]||0)),...(a.kr||b.kr?{kr:Math.min(a.kr||b.kr,b.kr||a.kr)}:{})}}
 if(L['kk-stats']||C['kk-stats'])o['kk-stats']=maxMap(C['kk-stats'],L['kk-stats']);
 if(L['kk-yaku']||C['kk-yaku'])o['kk-yaku']=maxMap(C['kk-yaku'],L['kk-yaku']);
 if(L['hpo-daily']||C['hpo-daily']){const a=L['hpo-daily']||{},b=C['hpo-daily']||{};const pick=(a.last||'')>(b.last||'')||((a.last||'')===(b.last||'')&&(a.score||0)>=(b.score||0))?a:b;o['hpo-daily']={...pick,best:Math.max(a.best||0,b.best||0)}}
 if(L['hpo-hf-story']||C['hpo-hf-story'])o['hpo-hf-story']=maxMap(C['hpo-hf-story'],L['hpo-hf-story']);
 if(L['hpo-hf-buka']||C['hpo-hf-buka'])o['hpo-hf-buka']=[...new Set([...(C['hpo-hf-buka']||[]),...(L['hpo-hf-buka']||[])])];
 if(L['hpo-tut']||C['hpo-tut'])o['hpo-tut']=1;
 if(L['hpo-h2h']||C['hpo-h2h']){const a=L['hpo-h2h']||{},b=C['hpo-h2h']||{},r={};for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const x=a[k]||{},y=b[k]||{},nw=(x.t||0)>=(y.t||0)?x:y;r[k]={...nw,w:Math.max(x.w||0,y.w||0),l:Math.max(x.l||0,y.l||0),d:Math.max(x.d||0,y.d||0)}}o['hpo-h2h']=r}
 o['hpo-name']=L['hpo-name']||C['hpo-name'];if(!o['hpo-name'])delete o['hpo-name'];
 return o}
let lastSent='',pulledFor='';
async function pull(){if(!USER)return;pulledFor=USER.id;setSync('busy');
 try{const c=await base();const{data,error}=await c.from('saves').select('data').eq('user_id',USER.id).maybeSingle();if(error)throw error;
  const C=(data&&data.data)||{},L=snap();const M=merge(L,C);
  if(!M['hpo-name']){const p=profileOf(USER);if(p.first)M['hpo-name']=p.first.slice(0,20)}
  KEYS.forEach(k=>JS(k,M[k]??null));
  await send(M);setSync('ok');return M}
 catch(e){setSync('err',e.message||String(e))}}
async function send(M){const body=JSON.stringify(M);if(body===lastSent)return;const c=await base();
 const{error}=await c.from('saves').upsert({user_id:USER.id,data:M,updated_at:new Date().toISOString()});if(error)throw error;lastSent=body}
/* push local as-is; force=true overwrites the cloud (used after "Hapus data") */
async function push(force){if(!USER)return;const M=snap();const body=JSON.stringify(M);if(!force&&body===lastSent)return;
 try{if(force)lastSent='';await send(M);setSync('ok')}catch(e){setSync('err',e.message||String(e))}}

/* replace some saved keys for good (vals: the new values, none = empty), on this device and in the cloud */
async function reset(keys,vals){const r=J('hpo-rst',null)||{};keys.forEach(k=>{JS(k,(vals||{})[k]??null);r[k]=Math.max(Date.now(),(r[k]||0)+1)});JS('hpo-rst',r);
 await push(true);if(SYNC.state==='err')throw new Error('Cloud save: '+SYNC.err)}

async function boot(){
 const q=new URLSearchParams(location.search),hasCode=q.has('code'),errc=q.get('error_code')||q.get('error');
 if(!isTop||!(hasCode||errc||USER))return;
 try{const c=await base();
  c.auth.onAuthStateChange((ev,s)=>{const u=s&&s.user;const nu=u&&!u.is_anonymous?u:null;const changed=(nu&&nu.id)!==(USER&&USER.id);USER=nu;if(!USER)setSync('off');else if(changed||pulledFor!==USER.id){lastSent='';pull()}emit()});
  const{data}=await c.auth.getSession();const u=data.session&&data.session.user;USER=u&&!u.is_anonymous?u:null;
  if(errc){/* this Google account already belongs to another save: sign into that one and merge */
   if(/identity_already_exists|already/i.test(errc+(q.get('error_description')||''))){clean();await c.auth.signInWithOAuth({provider:'google',options:{redirectTo:BASE}});return}
   SYNC.err=decodeURIComponent(q.get('error_description')||errc).replace(/\+/g,' ');SYNC.state='err'}
  clean();if(USER&&pulledFor!==USER.id)await pull();emit()}
 catch(e){setSync('err',e.message||String(e))}}
function clean(){let h='';try{h=sessionStorage.getItem('hpo-ret')||'';sessionStorage.removeItem('hpo-ret')}catch(e){}
 if(location.search){history.replaceState(null,'',BASE+(h||location.hash||''));if(h)dispatchEvent(new HashChangeEvent('hashchange'))}}

/* sambungan kedua tanpa login, untuk tes 2 orang di satu HP (tarungtes.js) */
const kedua=async()=>(await load()).createClient(SB_URL,SB_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'hpo-kedua'}});
window.HPO_ON={kedua,setAv,avShow,avHide,avIsUp,client,call,shop,loginGoogle,logout,pull,push,reset,
 user:()=>profileOf(USER),sync:()=>SYNC,on:f=>{listeners.push(f);return()=>{listeners=listeners.filter(x=>x!==f)}}};
/* the Supabase library is only fetched after the page is shown, unless we are returning from a Google sign-in */
const bootSoon=()=>{const q=location.search;if(/[?&](code|error|error_code)=/.test(q))return boot();(window.requestIdleCallback||(f=>setTimeout(f,600)))(()=>boot(),{timeout:1500})};
if(isTop){if(document.readyState==='loading')addEventListener('DOMContentLoaded',bootSoon);else bootSoon();
 /* keep the cloud copy fresh */
 setInterval(()=>{if(USER&&navigator.onLine)push()},30000);
 addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&USER)push()});
 addEventListener('online',()=>{if(USER)push()})}
})();
