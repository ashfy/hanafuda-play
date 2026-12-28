/* Hanafuda Play — "Coba sebagai pemain baru" (Developer → #pemainbaru). Harus dimuat PALING AWAL di index.html & game.html.
   Selama mode ini nyala, localStorage diganti salinan kosong di sessionStorage (awalan "sim:"), jadi progres, setelan, dan
   login asli di HP tidak pernah dibaca atau ditulis. online.js menolak login & koneksi akun selama HPO_SIM.on, jadi cloud
   save juga tidak tersentuh; statistik dan pixel tidak dikirim. Menutup tab/app = mode ini selesai sendiri. */
(function(){
const F='hpo-sim',P='sim:';let S=null,on=false;
try{S=sessionStorage;on=!!S.getItem(F)}catch(e){}
const REAL=window.localStorage,keys=()=>Object.keys(S).filter(k=>k.startsWith(P)).map(k=>k.slice(P.length));
if(on){const box={getItem:k=>S.getItem(P+k),setItem:(k,v)=>S.setItem(P+k,String(v)),removeItem:k=>S.removeItem(P+k),clear:()=>keys().forEach(k=>S.removeItem(P+k)),key:i=>keys()[i]??null,get length(){return keys().length}};
 try{Object.defineProperty(window,'localStorage',{value:box,configurable:true})}catch(e){}
 /* browser yang tidak mengizinkan penggantian: batalkan, jangan pernah jalan di atas data asli */
 if(window.localStorage!==box){on=false;S.removeItem(F)}}

const D3=[3,3,3,3],st=(n,last,k)=>{const m={},cards=[];for(let i=0;i<n;i++){m[i]=D3;for(let j=0;j<4;j++)cards.push(i*4+j)}if(last)m[n]=[3,3,3,0];if(!cards.length)cards.push(0);return{v:2,m,b:{},cards,k:[0,1,2,3,4,5,6].map(j=>j<(k||0)?3:0)}};
const SEEDS=[['baru','Dari nol','Pengunjung pertama kali: ajakan tutorial, hadiah pertama, semua masih terkunci'],
 ['tutorial','Tutorial sudah tamat','Punya kartu Bangau Pinus, Story belum dimulai'],
 ['sensei1','Sebelum Sensei Matsuo','Dojo 1 tinggal lawan sensei: hadiah 3 kartu, motif belakang, jalur dojo maju'],
 ['sensei12','Sebelum sensei terakhir','11 dojo tamat. Menang = tema Ukiyo-e terbuka'],
 ['istana','Istana Kaisar baru terbuka','12 dojo tamat, belum ada pengawal yang kalah'],
 ['kaisar','Sebelum lawan Kaisar','6 pengawal kalah. Menang = skin Bangau Kaisar'],
 ['iphone','Pop-up pasang iPhone','Panduan pasang ke layar utama, muncul di menu','iphone'],
 ['android','Pop-up pasang Android','Ajakan pasang ke layar utama, muncul di menu','android']];
const DATA={tutorial:()=>st(0),sensei1:()=>st(0,1),sensei12:()=>st(11,1),istana:()=>st(12),kaisar:()=>st(12,0,6)};
function go(q,h){try{history.scrollRestoration='manual'}catch(e){}history.replaceState(null,'',location.pathname+(q?'?pasang='+q:'')+(h?'#'+h:''));location.reload()}
function enter(id){const s=SEEDS.find(x=>x[0]===id)||SEEDS[0],put=(k,v)=>S.setItem(P+k,JSON.stringify(v));
 /* kunci tema gratis (dan Ukiyo-e kalau Story tamat) dipinjam dari simpanan asli, tanpa akses developer */
 let T=null;try{T=JSON.parse(on?S.getItem('hpo-sim-th'):REAL.getItem('hpo-themes'))}catch(e){}
 keys().forEach(k=>S.removeItem(P+k));
 if(T&&T.keys){S.setItem('hpo-sim-th',JSON.stringify({keys:{flora:T.keys.flora,washi:T.keys.washi},cat:T.cat,dyn:T.dyn}));
  const own=['flora'].concat(id==='istana'||id==='kaisar'?['washi']:[]).filter(t=>T.keys[t]);
  put('hpo-themes',{owned:own,arts:[],keys:Object.fromEntries(own.map(t=>[t,T.keys[t]])),admin:false,all:false,story:null,guest:true,reward:[],cat:T.cat||{},dyn:T.dyn||[]})}
 if(DATA[s[0]]){put('hpo-tut',1);put('kk-story',DATA[s[0]]())}
 S.setItem(F,s[0]);go(s[3],'')}
function exit(){S.removeItem(F);S.removeItem('hpo-sim-th');keys().forEach(k=>S.removeItem(P+k));go('','pemainbaru')}
window.HPO_SIM={on,seeds:SEEDS,enter,exit};

/* pop-up pasang biasanya baru dicek saat kembali ke menu; di mode coba langsung tampil */
if(on&&/[?&]pasang=/.test(location.search))addEventListener('load',()=>{if(window.HPO_PWA)HPO_PWA.menu()});
if(on&&window.parent===window)addEventListener('DOMContentLoaded',()=>{const c=document.createElement('style');
 c.textContent='#simbar{position:fixed;left:50%;transform:translateX(-50%);bottom:max(10px,env(safe-area-inset-bottom));z-index:5;display:flex;align-items:center;gap:8px;max-width:94vw;padding:6px 6px 6px 14px;border-radius:999px;background:#1c1410;color:#fbf5e8;box-shadow:0 0 0 2px #e9b84c,0 8px 24px #0007;font-size:14px;white-space:nowrap}#simbar b{overflow:hidden;text-overflow:ellipsis}#simbar button{min-height:44px;padding:0 14px;border-radius:999px;border:1.5px solid #fbf5e866;background:none;color:inherit;font-weight:700}#simbar button.x{background:#e9b84c;border-color:#e9b84c;color:#2a1a08}body{padding-bottom:76px}';
 document.head.appendChild(c);const d=document.createElement('div');d.id='simbar';d.setAttribute('translate','no');d.innerHTML='<b>🧪 Pemain baru</b><button data-s="r">Ulangi</button><button data-s="x" class="x">Keluar</button>';
 d.onclick=e=>{const b=e.target.closest('[data-s]');if(b)b.dataset.s==='x'?exit():enter(S.getItem(F))};document.body.appendChild(d)});
})();

/* Is this error from outside the game? (a script the visitor's browser or an extension puts in the page.)
   Used by the error log in index.html and game.html; when unsure the answer is false, so a game bug is never hidden.
   - "Script error." without details = a script from another site. Our own library is loaded with CORS (online.js), so its errors keep their details;
     HPO_LIBRAW = it had to be loaded without CORS, then we cannot tell.
   - an address of an extension or of another site.
   - the page itself, line 1-15: index.html and game.html have no script there (keep it so). */
window.HPO_ERRX=(m,file,line,x)=>{try{
 const ext=/^(chrome|moz|safari|safari-web|ms-browser)-extension:|^webkit-masked-url:|^user-script:/i,f=String(file||''),st=String(x&&x.stack||'');
 if(/^Script error\.?$/i.test(String(m||''))&&!x)return !window.HPO_LIBRAW;
 if(f?ext.test(f):ext.test((st.match(/[a-z-]+:\/\/[^\s)]+|user-script:\S*/i)||[''])[0]))return true;
 if(/^https?:/.test(f)){const u=new URL(f);if(u.origin!==location.origin)return !/^(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)$/.test(u.hostname);
  if(u.pathname===location.pathname&&line>0&&line<16)return true}
 return false}catch(e){return false}};
