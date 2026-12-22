/* Hanafuda Play Online — Meta Pixel + Conversions API in the browser.
   Settings live in Developer → Pixel & CAPI (#pixel). Nothing from Meta is loaded while both are off.
   Each event goes out twice with the same id (pixel here, CAPI through edge function capi), so Meta counts it once. */
(function(){
const SB='https://kqlqewzwdbbupbewpbye.supabase.co',KEY='sb_publishable_1uCyWBHW5Kt_0ui5abKbWQ_Pok6cx03';
const J=(s,k)=>{try{return JSON.parse(s.getItem(k))}catch(e){return null}},P=(s,k,v)=>{try{s.setItem(k,JSON.stringify(v))}catch(e){}};
const on=!/^(localhost|127\.|192\.168\.|$)/.test(location.hostname)&&!/[?&]notrack/.test(location.search)&&!(window.HPO_SIM&&HPO_SIM.on);
const tz=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){return''}};
const rid=()=>Date.now().toString(36)+'.'+Math.random().toString(36).slice(2,12);
const STD=['PageView','ViewContent','CompleteRegistration','InitiateCheckout','Purchase'];
/* click id from the ad link: read now, before the login code tidies the address */
let clid='';try{clid=new URLSearchParams(location.search).get('fbclid')||''}catch(e){}
const ck=n=>{const m=document.cookie.match('(?:^|; )'+n+'=([^;]*)');return m?decodeURIComponent(m[1]):''};
const setCk=(n,v)=>{document.cookie=n+'='+v+';path=/;max-age=7776000;SameSite=Lax;Secure'};

/* the visitor's IPv6 address: our server is usually reached over IPv4, so ask an IPv6-only service.
   No answer (network without IPv6) = '' and the server uses the IPv4 address it sees. */
let v6P=null;
function ip6(){return v6P||(v6P=(async()=>{const c=J(sessionStorage,'hpo-ip6');if(c&&Date.now()-c.t<1800000)return c.v;
 let v='';try{const a=new AbortController(),t=setTimeout(()=>a.abort(),2000);const r=await fetch('https://api6.ipify.org?format=json',{signal:a.signal,cache:'no-store',referrerPolicy:'no-referrer'});v=String((await r.json()).ip||'');clearTimeout(t)}catch(e){}
 if(!v.includes(':'))v='';P(sessionStorage,'hpo-ip6',{v,t:Date.now()});return v})())}

let C=null;
async function conf(){const s=J(localStorage,'hpo-px');if(s&&s.c&&Date.now()-s.t<600000)return s.c;
 const r=await fetch(SB+'/rest/v1/rpc/pixel_public',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:'{}'});if(!r.ok)throw new Error('cfg');
 const c=await r.json();P(localStorage,'hpo-px',{c,t:Date.now()});return c}
/* the pixel reports the full address: wait until login and payment codes are gone from it */
const dirty=()=>/[?&#](code|access_token|refresh_token|error|order_id)=/.test(location.href);
const tidy=async()=>{for(let i=0;i<40&&dirty();i++)await new Promise(r=>setTimeout(r,500));return !dirty()};
function fb(){if(window.fbq)return;const n=window.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
 window._fbq=n;n.push=n;n.loaded=true;n.version='2.0';n.queue=[];n.disablePushState=true;
 const s=document.createElement('script');s.async=true;s.src='https://connect.facebook.net/en_US/fbevents.js';document.head.appendChild(s);
 fbq('set','autoConfig',false,C.id);fbq('init',C.id)}

const ready=(async()=>{if(!on)return false;try{C=await conf()}catch(e){return false}
 if(!C||!C.id||!(C.px||C.capi)||(C.eu&&/^(Europe\/|Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe)|Asia\/Nicosia|Asia\/Famagusta)/.test(tz())))return false;
 if(!ck('_fbp'))setCk('_fbp','fb.1.'+Date.now()+'.'+Math.floor(1e9+Math.random()*9e9));
 if(clid&&!ck('_fbc').endsWith('.'+clid))setCk('_fbc','fb.1.'+Date.now()+'.'+clid);
 if(C.v6&&C.capi)await ip6();
 if(C.px&&await tidy())fb();
 return true})();

async function capi(n,id,x){try{const r=await fetch(SB+'/functions/v1/capi',{method:'POST',keepalive:true,headers:{apikey:KEY,'Content-Type':'application/json'},
  body:JSON.stringify({action:'ev',n,id,fbp:ck('_fbp'),fbc:ck('_fbc'),vid:J(localStorage,'hpo-vid')||'',ip6:C.v6?await ip6():'',...x})});return await r.json()}catch(e){return null}}
function pix(n,d,id){if(window.fbq)fbq(STD.includes(n)?'track':'trackCustom',n,d||{},{eventID:id})}
async function send(n,x={}){if(!await ready)return;const id=n+'.'+rid();
 if(n==='Purchase'){const k='hpo-px-o-'+x.order;if(J(localStorage,k))return;
  /* only the server knows if the order is really paid, and for how much */
  if(!C.capi)return;const r=await capi(n,id,x);if(r&&r.ok){P(localStorage,k,1);pix(n,{value:r.value,currency:r.currency},r.eid)}return}
 if(C.capi)capi(n,id,x);pix(n,x.item?{content_ids:[x.item],content_type:'product'}:{},id)}
const once=(n,x)=>{const k='hpo-px-'+n;try{if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,'1')}catch(e){}send(n,x)};

/* a new Google account (made in the last hour), counted once */
function reg(){try{const a=J(localStorage,'hpo-auth'),u=a&&(a.user||(a.currentSession&&a.currentSession.user));if(!u||u.is_anonymous||J(localStorage,'hpo-px-reg')===u.id)return;
 const g=(u.identities||[]).find(i=>i.provider==='google'),t=Date.parse((g&&g.created_at)||u.created_at);if(Date.now()-t<3600000){P(localStorage,'hpo-px-reg',u.id);send('CompleteRegistration')}}catch(e){}}

/* game events (index.html track()) → the few that matter for ads */
function ev(e){if(!on||!e)return;const n=e.name;
 if(n==='view'){if(e.view==='toko')once('ViewContent');reg()}
 else if(n==='tutorial_done')once('TutorialDone');
 else if(n==='match_start'||n==='online_start')once('StartMatch')}
if(window.parent===window)send('PageView');
window.HPO_PX={ev,send,ip6,forget:()=>{try{localStorage.removeItem('hpo-px')}catch(e){}}};
})();
