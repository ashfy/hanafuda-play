/* Hanafuda Play — ajakan pasang ke layar utama (HP saja).
   Muncul di menu setelah 3 duel selesai. "Nanti" = muncul lagi setelah 7 hari, maksimal 3 kali tampil.
   Tidak muncul kalau game sudah dibuka dari layar utama, atau pemain bilang sudah memasang.
   Android: dialog pasang bawaan browser (beforeinstallprompt). iPhone: panduan, karena Apple tidak memberi dialog otomatis.
   Browser bawaan TikTok/IG dll.: disuruh buka di Safari/Chrome dulu (login Google juga ditolak di sana).
   Simpanan Safari TIDAK ikut ke aplikasi layar utama iPhone, jadi tamu diajak login Google dulu.
   Uji: ?pasang=iphone | iphone-login | android | firefox | app-iphone | app-android */
(function(){
const KEY='hpo-pwa',NEED=3,GAP=7*864e5,MAX=3,ua=navigator.userAgent;
const TEST=(new URLSearchParams(location.search).get('pasang')||'').toLowerCase();
const IOS=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),AND=/Android/i.test(ua);
const INAPP=/FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|Bytedance|trill_|Line\/|Twitter|Snapchat|Pinterest|GSA\/|; wv\)/i.test(ua)||(IOS&&!/Safari\//.test(ua));
const pwa=()=>matchMedia('(display-mode: standalone)').matches||!!navigator.standalone;
const get=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}};
const set=o=>{try{localStorage.setItem(KEY,JSON.stringify({...get(),...o}))}catch(e){}};
const L=(a,b)=>window.HPO_I18N&&HPO_I18N.get()==='en'?b:a;
const log=(name,d)=>{try{window.KK_TRACK&&KK_TRACK({name,t:Date.now(),...d})}catch(e){}};
const user=()=>window.HPO_ON&&HPO_ON.user();
/* duel yang sudah selesai; pemain lama dihitung dari statistiknya */
const played=()=>{let n=0;try{const s=JSON.parse(localStorage.getItem('kk-stats'))||{};n=(+s.w||0)+(+s.l||0)+(+s.d||0)}catch(e){}return Math.max(n,get().duel||0)};

let bip=null,el=null,tm=0;
if(AND)addEventListener('beforeinstallprompt',e=>{e.preventDefault();bip=e;menu()});
addEventListener('appinstalled',()=>{set({done:1});close()});

const kind=()=>{if(TEST)return({iphone:'ios','iphone-login':'login',android:'and',firefox:'ff','app-iphone':'app','app-android':'app'})[TEST]||'';
 if(INAPP)return IOS||AND?'app':'';
 if(IOS)return user()?'ios':'login';
 /* Chrome tanpa beforeinstallprompt = sudah terpasang atau belum siap: jangan ganggu */
 if(AND)return bip?'and':/Firefox/.test(ua)?'ff':'';
 return''};
const free=()=>{const h=location.hash.slice(1)||'menu',b=document.getElementById('boot');return h==='menu'&&document.visibilityState==='visible'&&!(b&&b.isConnected&&!b.hidden&&getComputedStyle(b).visibility!=='hidden'&&getComputedStyle(b).display!=='none'&&getComputedStyle(b).opacity!=='0')&&![...document.querySelectorAll('[role=dialog],#rwd')].some(d=>d.getClientRects().length)};

function menu(){clearTimeout(tm);if(el)return;tm=setTimeout(()=>tryShow(0),1200)}
function tryShow(k){if(el)return;
 if(!free()){if(k<8&&(location.hash.slice(1)||'menu')==='menu')tm=setTimeout(()=>tryShow(k+1),1000);return}
 if(TEST){const t=kind();if(t)open(t);return}
 if(pwa())return;const s=get();if(s.done)return;
 /* kembali dari login Google: langsung lanjut ke panduan, tidak dihitung tampil lagi */
 if(s.login&&Date.now()-s.login<6e5){if(user()){set({login:0});const t=kind();if(t)open(t)}return}
 if(played()<NEED||(s.n||0)>=MAX||Date.now()-(s.at||0)<GAP)return;
 const t=kind();if(!t)return;
 set({n:(s.n||0)+1,at:Date.now()});log('pwa_show',{kind:t,n:(s.n||0)+1});open(t)}

const CSS=`#pwad{position:fixed;inset:0;z-index:9;background:#000b;display:grid;place-items:end center;padding:16px;padding-bottom:max(16px,env(safe-area-inset-bottom))}
@media(min-width:600px){#pwad{place-items:center}}
#pwad .pw{box-sizing:border-box;width:100%;max-width:420px;max-height:calc(100dvh - 32px);overflow-y:auto;overscroll-behavior:contain;background:#fbf5e8;color:#1c1410;border-radius:18px;padding:20px;box-shadow:0 20px 50px #0008}
@media(prefers-reduced-motion:no-preference){#pwad .pw{animation:pwu .28s ease-out}}@keyframes pwu{from{transform:translateY(30px);opacity:0}}
#pwad .ph{display:flex;gap:14px;align-items:center}#pwad .ph img{width:60px;height:60px;border-radius:14px;flex:none;box-shadow:0 2px 8px #0004}
#pwad h2{margin:0;font-size:21px;line-height:1.25}#pwad p{margin:12px 0 0;font-size:15px;line-height:1.5}
#pwad ol{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:10px}
#pwad li{display:grid;grid-template-columns:26px 1fr;gap:4px 10px;align-items:start;font-size:15px;line-height:1.45}
#pwad li>i{font-style:normal;font-weight:800;width:26px;height:26px;border-radius:50%;background:#b3262b;color:#fff;display:grid;place-items:center;font-size:14px}
#pwad li small{display:block;font-size:13.5px;color:#5b4a40}
#pwad .pic{grid-column:2;display:flex;align-items:center;gap:10px;min-height:44px;padding:6px 14px;border-radius:12px;background:#fff;border:1px solid #1c141022;font:600 15px/1.3 system-ui,sans-serif;color:#111}
#pwad .pic svg{width:24px;height:24px;flex:none}#pwad .pic .r{margin-left:auto}#pwad .pic .blue{color:#0a6ae0}#pwad .pic img{width:32px;height:32px;border-radius:8px}
#pwad .warn{background:#fff2cc;border-radius:12px;padding:10px 12px;font-size:14px}
#pwad .bt{display:grid;gap:8px;margin-top:16px}
#pwad .bt button,#pwad .bt a{box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:10px;min-height:50px;padding:8px 14px;border-radius:12px;border:2px solid #1c1410;background:none;color:#1c1410;font:inherit;font-weight:700;text-decoration:none;cursor:pointer}
#pwad .bt .pri{background:#b3262b;border-color:#b3262b;color:#fff}#pwad .bt .gg{background:#fff;border-color:#dadce0}#pwad .bt .gg svg{width:20px;height:20px}
#pwad .bt .txt{border-color:transparent;min-height:44px}#pwad button:disabled{opacity:.6}
#pwad .il{height:172px;margin:-20px -20px 16px;overflow:hidden;position:relative;background:radial-gradient(circle at 50% 60%,#b3262b,#5a1216)}
#pwad .il+h2{text-align:center}#pwad .il~p:not(.warn):not(.err){text-align:center}
#pwad .il>div{position:absolute;left:50%;top:10px;box-sizing:border-box;width:252px;height:320px;margin-left:-126px;border-radius:30px;border:6px solid #1c1410;background:linear-gradient(160deg,#3b4a6b,#24304c);padding:28px 12px 0;box-shadow:0 12px 30px #0007;display:grid;grid-template-columns:repeat(4,1fr);gap:6px 10px;justify-items:center;align-content:start}
#pwad .il>div::before{content:"";position:absolute;top:9px;left:50%;width:58px;height:13px;margin-left:-29px;border-radius:8px;background:#1c1410}
#pwad .il span{display:grid;justify-items:center;align-content:start;gap:4px;width:44px}#pwad .il b{width:40px;height:40px;border-radius:10px;background:#ffffff38}#pwad .il u{width:26px;height:5px;border-radius:3px;background:#ffffff38}
#pwad .il .h{position:relative;z-index:1}#pwad .il img{width:44px;height:44px;border-radius:11px;box-shadow:0 0 0 3px #ffd66b,0 0 22px 6px #ffd66bb0;transform:scale(1.18)}#pwad .il em{font:700 10.5px/1.2 system-ui,sans-serif;color:#fff;margin-top:5px}
@media(prefers-reduced-motion:no-preference){#pwad .il img{animation:pwi .5s .25s cubic-bezier(.3,1.6,.5,1) backwards}}@keyframes pwi{from{transform:scale(.2);opacity:0}}
@media(max-height:620px){#pwad .il{display:none}}
#pwad :focus-visible{outline:3px solid #b07a10;outline-offset:2px}#pwad h2:focus{outline:none}
#pwad .err{color:#b3261e;font-size:14px}#pwad .err:empty{display:none}`;
const SHARE='<svg viewBox="0 0 24 24" fill="none" stroke="#0a6ae0" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8.5 6.2 12 2.8l3.5 3.4M8 10H6v11h12V10h-2"/></svg>',
 PLUS='<svg class="r" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
 G='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-8-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z"/></svg>';
/* gambar atas: HP mini, ikon Hanafuda menyala di antara ikon lain (hanya layar pertama, bukan panduan) */
const HERO='<div class="il" aria-hidden="true"><div>'+Array.from({length:12},(_,i)=>i===5?'<span class="h"><img src="hana-192.png" alt=""><em>Hanafuda</em></span>':'<span><b></b><u></u></span>').join('')+'</div></div>';
const li=(n,t,pic)=>`<li><i>${n}</i><div>${t}</div>${pic?`<div class="pic" aria-hidden="true">${pic}</div>`:''}</li>`;
const later=()=>`<button class="txt" data-p="later">${L('Nanti saja','Not now')}</button>`;
const TITLE=()=>L('Pasang Hanafuda Play di layar utama','Add Hanafuda Play to your home screen');

function view(k){
 const why=`<p>${L('Buka game langsung dari ikon, layar penuh. Gratis.','Open the game straight from its icon, full screen. Free.')}</p>`;
 if(k==='and')return[TITLE(),why,`<button class="pri" data-p="go">${L('Pasang','Install')}</button>${later()}`];
 if(k==='ff')return[TITLE(),`${why}<ol>${li(1,L('Ketuk menu <b>⋮</b> di browser.','Tap the browser menu <b>⋮</b>.'))}${li(2,L('Pilih <b>Pasang</b> atau <b>Tambahkan ke layar utama</b>.','Choose <b>Install</b> or <b>Add to Home screen</b>.'))}</ol>`,`<button class="pri" data-p="done">${L('Sudah kupasang','I added it')}</button>${later()}`];
 if(k==='login')return[TITLE(),`${why}<p class="warn"><b>${L('Masuk dengan Google dulu.','Sign in with Google first.')}</b> ${L('Di iPhone, progres tamu tidak ikut pindah ke ikon di layar utama. Dengan akun Google, progresmu aman.','On iPhone, guest progress does not move to the home screen app. With a Google account your progress is safe.')}</p>`,
  `<button class="gg" data-p="in">${G}<span>${L('Masuk dengan Google','Sign in with Google')}</span></button><button data-p="skip">${L('Lanjut tanpa login','Continue without signing in')}</button>${later()}`];
 if(k==='app'){const ios=TEST?TEST==='app-iphone':IOS,br=ios?'Safari':'Chrome';
  return[L(`Buka di ${br} dulu`,`Open in ${br} first`),`<p>${L(`Browser di dalam aplikasi ini tidak bisa memasang game ke layar utama. Buka hanafudaplay.com di ${br}.`,`This in-app browser can't add the game to your home screen. Open hanafudaplay.com in ${br}.`)}</p>
  <ol>${li(1,L('Ketuk <b>•••</b> atau ikon bagikan di pojok layar.','Tap <b>•••</b> or the share icon in the corner.'))}${li(2,L(`Pilih <b>Buka di browser</b> atau <b>Buka di ${br}</b>.`,`Choose <b>Open in browser</b> or <b>Open in ${br}</b>.`))}</ol>
  <p>${L(`Tidak ada pilihannya? Salin link, lalu tempel di ${br}.`,`No such option? Copy the link and paste it in ${br}.`)}</p>${user()?'':`<p class="warn">${L(`Progres tamu di sini tidak ikut pindah. Di ${br}, masuk dengan Google supaya progres berikutnya aman.`,`Guest progress here does not move over. In ${br}, sign in with Google to keep your progress from then on.`)}</p>`}`,
  `${ios?'':`<a class="pri" data-p="chrome" href="intent://hanafudaplay.com/#Intent;scheme=https;package=com.android.chrome;end">${L('Buka di Chrome','Open in Chrome')}</a>`}<button class="${ios?'pri':''}" data-p="copy">${L('Salin link','Copy link')}</button>${later()}`]}
 return[TITLE(),`<ol>
 ${li(1,`${L('Ketuk tombol <b>Bagikan</b>.','Tap the <b>Share</b> button.')}<small>${L('Tidak kelihatan? Ketuk <b>•••</b> di samping alamat situs dulu.','Can\'t see it? Tap <b>•••</b> next to the address bar first.')}</small>`,`${SHARE}<span>${L('Bagikan','Share')}</span>`)}
 ${li(2,L('Geser ke bawah, pilih <b>Tambah ke Layar Utama</b>.','Scroll down and choose <b>Add to Home Screen</b>.'),`<span>${L('Tambah ke Layar Utama','Add to Home Screen')}</span>${PLUS}`)}
 ${li(3,L('Ketuk <b>Tambah</b> di pojok kanan atas.','Tap <b>Add</b> in the top right corner.'),`<img src="apple-touch-icon.png" alt=""><span>Hanafuda</span><span class="r blue">${L('Tambah','Add')}</span>`)}
 ${li(4,user()||TEST==='iphone'?L('Buka dari ikon baru, lalu <b>masuk Google sekali lagi</b>. Progresmu muncul kembali.','Open it from the new icon and <b>sign in with Google once more</b>. Your progress comes back.'):L('Buka dari ikon baru. Progres mulai dari awal karena kamu main sebagai tamu.','Open it from the new icon. Progress starts fresh because you play as a guest.'))}
 </ol>`,`<button class="pri" data-p="done">${L('Sudah kupasang','I added it')}</button>${later()}`]}

function close(){if(!el)return;el.remove();el=null;removeEventListener('keydown',key);removeEventListener('hashchange',close)}
function key(e){if(!el)return;if(e.key==='Escape'){dismiss();return}
 if(e.key==='Tab'){const f=[...el.querySelectorAll('button:not(:disabled),a')],a=document.activeElement;if(e.shiftKey?(a===f[0]||!f.includes(a)):a===f[f.length-1]){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}}}
function dismiss(){log('pwa_later',{n:get().n||0});close()}
function open(k){const again=!!el;if(el)el.remove();else{addEventListener('keydown',key);addEventListener('hashchange',close)}
 if(!document.getElementById('pwcss')){const s=document.createElement('style');s.id='pwcss';s.textContent=CSS;document.head.appendChild(s)}
 const[t,body,bt]=view(k);el=document.createElement('div');el.id='pwad';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','pwt');el.setAttribute('translate','no');
 el.innerHTML=`<div class="pw">${k==='ios'||k==='app'?`<div class="ph"><img src="hana-192.png" alt=""><h2 id="pwt" tabindex="-1">${t}</h2></div>`:`${HERO}<h2 id="pwt" tabindex="-1">${t}</h2>`}${body}<p class="err" role="status"></p><div class="bt">${bt}</div></div>`;
 if(again)el.firstElementChild.style.animation='none';el.onclick=click;document.body.appendChild(el);el.querySelector('h2').focus({preventScroll:true})}
async function click(e){if(e.target===el)return dismiss();const b=e.target.closest('[data-p]');if(!b)return;const a=b.dataset.p,err=el.querySelector('.err');
 if(a==='later')dismiss();
 else if(a==='skip')open('ios');
 else if(a==='done'){set({done:1});log('pwa_done',{});close()}
 else if(a==='go'){const p=bip;bip=null;if(!p)return close();close();try{await p.prompt();const r=await p.userChoice;log('pwa_choice',{r:r.outcome});if(r.outcome==='accepted')set({done:1})}catch(x){}}
 else if(a==='in'){b.disabled=true;set({login:Date.now()});log('google_login',{from:'pasang'});
  try{await HPO_ON.loginGoogle('#menu')}catch(x){set({login:0});b.disabled=false;err.textContent=x.message||String(x)}}
 else if(a==='copy'){const u='https://hanafudaplay.com/';let ok=false;try{await navigator.clipboard.writeText(u);ok=true}catch(x){const i=document.createElement('textarea');i.value=u;i.readOnly=true;i.style.cssText='position:fixed;top:0;opacity:0';el.appendChild(i);i.select();try{ok=document.execCommand('copy')}catch(y){}i.remove()}
  log('pwa_copy',{ok:ok?1:0});b.textContent=ok?L('✓ Link disalin','✓ Link copied'):u}
 else if(a==='chrome')log('pwa_chrome',{})}

window.HPO_PWA={menu,ev(e){if(e&&(e.name==='match_end'||e.name==='online_end'))set({duel:(get().duel||0)+1})}};
/* login Google selesai setelah halaman menu tampil */
addEventListener('DOMContentLoaded',()=>{if(window.HPO_ON&&HPO_ON.on)HPO_ON.on(()=>{if(get().login&&user())menu()})});
})();
