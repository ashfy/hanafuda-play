/* Hanafuda Play — Tarung Pet (KHUSUS DEVELOPER, #tarungpet). Ide Zaenal 30 Des 2026: side game pet bertarung real-time dengan kartu.
   Dua bagian: otak (HPO_TP.duel, tanpa layar, bisa diuji di node: tools/tarung-uji.mjs) dan tampilan (HPO_TP.open).
   Zaenal 30 Des ("Aku bingung harus lihat mana"): satu titik perhatian (FOK) tepat di atas kartu tangan, tanpa tombol    Aturan: angka kartu teks lain.
   Aturan: angka kartu = bulan. Selama serangan lawan masih disiapkan, kartu lebih tinggi mematahkannya; angka sama = dua-duanya batal;
   lebih rendah = kartumu sendiri yang patah. Kasu = 0: mematahkan apa pun kalau keluar belakangan, tapi dipatahkan apa pun.
   3 kartu disimpan = jurus (angkanya dijumlah), kartu pertama hangus sampai tarung selesai. Kartu habis = kocok ulang, diam & rawan. */
(function(){
const G=typeof window!=='undefined'?window:globalThis;if(G.HPO_TP)return;
/* ================= OTAK ================= */
const HK=[0,8,28],TN=[24,36,20],TP=[1,5,9],TB=[21,33,37],KS=[2,15,26,47],DECK=[...HK,...TN,...TP,...TB,...KS];
const typ=id=>HK.includes(id)?'B':TN.includes(id)?'A':KS.includes(id)?'C':'R',val=id=>typ(id)==='C'?0:(id>>2)+1,DMG={B:12,A:10,R:8,C:5},dmg=id=>DMG[typ(id)];
const YAKU={sanko:{n:'Sankō',k:'三光',c:HK,d:34},ino:{n:'Inoshikachō',k:'猪鹿蝶',c:TN,d:28},aka:{n:'Akatan',k:'赤短',c:TP,d:16,heal:18},ao:{n:'Aotan',k:'青短',c:TB,d:20,stun:1.8},kasu:{n:'Kasu',k:'カス',c:KS,d:16}};
const yakuOf=s=>s.length===3?Object.keys(YAKU).find(k=>s.every(c=>YAKU[k].c.includes(c)))||'':'';
const HP=130,WIND=1.15,WINDJ=1.9,REC=.28,STUN=1,HAND=5,LIMIT=180;
/* gaya pet: total kekuatannya harus seimbang (cek dengan tools/tarung-uji.mjs) */
const GAYA={yuki:{n:'Yuki',pet:'putih',rel:.85,hit:1},mikan:{n:'Mikan',pet:'oranye',rel:1,hit:1.03}};
const LV={mudah:{react:.45,dly:[.6,.95],gap:[1.1,2],save:.3},normal:{react:.78,dly:[.35,.75],gap:[.4,1.1],save:.6},sulit:{react:.9,dly:[.25,.6],gap:[.2,.7],save:.9}};
const shuf=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function duel(o){const r=o.rnd||Math.random,ev=o.on||(()=>{}),R=(a,b)=>a+r()*(b-a);
 const S=[0,1].map(i=>{const g=GAYA[o.pets[i]],d=shuf(DECK.slice(),r);return{i,g,hp:HP,hand:d.splice(0,HAND),deck:d,used:[],burn:[],stock:[],st:'idle',t:0,dur:0,rel:0,atk:null,buf:null,ai:o.ai&&o.ai[i]?{...LV[o.ai[i]],next:R(1.2,2),F:null,at:0}:null}});
 const D={S,t:0,over:null,play,save,back,jurus,reload,step,beats};
 const fill=s=>{while(s.hand.length<HAND&&s.deck.length)s.hand.push(s.deck.shift())};
 const set=(s,st,dur)=>{s.st=st;s.t=0;s.dur=dur};
 /* kartu bernilai v mengalahkan serangan F? 1 ya, 0 sama kuat, -1 kalah */
 function beats(v,F){if(v===F.val)return 0;if(v===0)return 1;return v>F.val?1:-1}
 const live=s=>s.atk&&s.st==='act'?s.atk:null;
 function launch(s,cards,y){const f=S[1-s.i],F=live(f),v=cards.reduce((a,c)=>a+val(c),0),J=cards.length===3;
  const A={by:s.i,cards,val:v,y:y||'',j:J,wind:J?WINDJ:WIND,t:0,dmg:J?(y?YAKU[y].d:Math.round(cards.reduce((a,c)=>a+dmg(c),0)*.85)):dmg(cards[0])};
  const b=F?beats(v,F):1;ev('card',{A,F,b});
  if(b<0){set(s,'stun',STUN*.8);ev('break',{by:f.i,A,own:true});return}
  if(F){f.atk=null;set(f,'stun',b?STUN:.45);if(!b){set(s,'stun',.45);ev('clash',{A,F});return}A.ctr=1;A.dmg=Math.round(A.dmg*1.4);/* serangan balasan */ev('break',{by:s.i,A:F})}
  s.atk=A;set(s,'act',A.wind)}
 function play(i,k){const s=S[i];if(D.over||s.hand[k]==null)return false;if(s.st!=='idle'){if(s.st==='act'||s.st==='rec'||s.st==='stun')s.buf={c:s.hand[k],t:D.t};return false}
  const c=s.hand.splice(k,1)[0];s.used.push(c);fill(s);launch(s,[c]);return true}
 function save(i,k){const s=S[i];if(D.over||s.st==='reload'||s.stock.length>2||s.hand[k]==null)return false;s.stock.push(s.hand.splice(k,1)[0]);fill(s);ev('save',{i});return true}
 function back(i,k){const s=S[i];if(D.over||s.stock[k]==null)return false;s.deck.push(s.stock.splice(k,1)[0]);fill(s);return true}
 function jurus(i){const s=S[i];if(D.over||s.stock.length<3)return false;if(s.st!=='idle'){if(s.st!=='reload')s.buf={j:1,t:D.t};return false}
  const c=s.stock,y=yakuOf(c);s.stock=[];s.burn.push(c[0]);s.used.push(c[1],c[2]);launch(s,c,y);return true}
 function reload(i){const s=S[i];if(D.over||s.st!=='idle'||!s.used.length)return false;s.rel++;set(s,'reload',Math.min(3.4,1.9+.5*(s.rel-1))*s.g.rel);ev('reload',{i});return true}
 function hit(s,A){const f=S[1-s.i],y=YAKU[A.y]||{},open=f.st==='reload';let d=Math.round(A.dmg*s.g.hit*(open?1.5:1));f.hp=Math.max(0,f.hp-d);if(y.heal)s.hp=Math.min(HP,s.hp+y.heal);
  if(y.stun){if(open)f.st='idle';set(f,'stun',y.stun);f.atk=null}ev('hit',{A,to:f.i,d,open,heal:y.heal||0});if(f.hp<=0)end(s.i)}
 function end(w){D.over={w};ev('over',{w})}
 function bot(s,dt){const a=s.ai,f=S[1-s.i],F=live(f);if(s.st!=='idle')return;
  if(!s.hand.length)return;/* step() yang mengocok */
  if(F&&F!==a.F){a.F=F;a.at=r()<a.react*(F.j?.8:1)?R(...a.dly):99}
  if(F&&F.t>=a.at){a.at=99;const k=s.hand.map((c,i)=>[val(c),i]).filter(x=>x[0]>0&&beats(x[0],F)>0).sort((p,q)=>p[0]-q[0])[0];if(k)return play(s.i,k[1]);const z=s.hand.findIndex(c=>!val(c));if(z>=0&&F.val)return play(s.i,z);if(s.stock.length===3&&beats(s.stock.reduce((q,c)=>q+val(c),0),F)>0)return jurus(s.i)}
  if(F)return;a.next-=dt;if(a.next>0)return;a.next=R(...a.gap);
  if(s.stock.length===3)return jurus(s.i);
  if(r()<a.save){const y=Object.keys(YAKU).find(k=>k!=='kasu'&&s.stock.every(c=>YAKU[k].c.includes(c))&&s.hand.filter(c=>YAKU[k].c.includes(c)).length>=(s.stock.length?1:2)&&!YAKU[k].c.some(c=>s.burn.includes(c)));
   if(y){save(s.i,s.hand.findIndex(c=>YAKU[y].c.includes(c)));a.next*=.45;return}if(s.stock.length&&s.hand.length+s.deck.length<3)back(s.i,0)}
  const keep=s.stock.length?Object.values(YAKU).find(y=>s.stock.every(c=>y.c.includes(c))):null,ok=s.hand.map((c,i)=>i).filter(i=>val(s.hand[i])&&!(keep&&keep.c.includes(s.hand[i])));
  play(s.i,ok.length?ok[r()*ok.length|0]:0)}
 function step(dt){if(D.over)return;D.t+=dt;
  for(const s of S){s.t+=dt;
   if(s.st==='act'){const A=s.atk;A.t=s.t;if(s.t>=A.wind){s.atk=null;set(s,'rec',REC);hit(s,A);if(D.over)return}}
   else if(s.st==='reload'){if(s.t>=s.dur){s.deck=shuf(s.deck.concat(s.used,s.hand),r);s.used=[];s.hand=[];fill(s);set(s,'idle',0);ev('ready',{i:s.i})}}
   else if(s.st!=='idle'&&s.t>=s.dur){set(s,'idle',0)}
   if(s.st==='idle'){const b=s.buf;s.buf=null;if(b&&D.t-b.t<.6){if(b.j)jurus(s.i);else{const k=s.hand.indexOf(b.c);if(k>=0)play(s.i,k)}}
    if(s.st==='idle'&&!s.hand.length)reload(s.i);if(s.ai)bot(s,dt)}}
  if(D.t>=LIMIT&&!D.over)end(S[0].hp===S[1].hp?-1:S[0].hp>S[1].hp?0:1)}
 return D}
const TPX=G.HPO_TP={duel,val,typ,dmg,yakuOf,YAKU,GAYA,LV,HP,LIMIT};
if(typeof document==='undefined')return;

/* ================= TAMPILAN ================= */
const CSS=`#tp{position:fixed;inset:0;z-index:70;background:#160a1c;color:#fbf0dc;font:15px/1.35 "Zen Kaku Gothic New",system-ui,sans-serif;display:flex;flex-direction:column;overflow:hidden;-webkit-user-select:none;user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#tp button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
#tp .st{position:relative;flex:1;min-height:0;overflow:hidden}#tp canvas.l{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#tp .hud{position:absolute;z-index:900;left:0;right:0;top:0;padding:calc(8px + env(safe-area-inset-top)) 10px 0;display:grid;grid-template-columns:1fr 44px 1fr;gap:8px;align-items:start;pointer-events:none}
#tp .tph b{display:flex;justify-content:space-between;font:800 16px/1.2 "Shippori Mincho B1",serif;text-shadow:0 1px 3px #000}#tp .tph b i{font:700 13px/19px system-ui;font-variant-numeric:tabular-nums}
#tp .tph.r b{flex-direction:row-reverse}#tp .tpb{position:relative;height:13px;margin-top:3px;border-radius:3px;background:#0009;box-shadow:0 0 0 1.5px #e9b84c;overflow:hidden}
#tp .tpb i{position:absolute;inset:0;transform-origin:left}#tp .tph.r .tpb i{transform-origin:right}#tp .tpb .g{background:#fff3d0;transition:transform .5s .35s}#tp .tpb .v{background:linear-gradient(#8fe0ff,#2f8fd0)}#tp .tph.r .tpb .v{background:linear-gradient(#ffc06a,#e0561d)}
#tp .tph small{display:block;font-size:12px;opacity:.9;margin-top:3px;text-shadow:0 1px 3px #000}#tp .tph.r small{text-align:right}
#tp .x{pointer-events:auto;width:44px;height:44px;border-radius:50%;border:1.5px solid #e9b84c;background:#2a0f16d9;font-size:15px;padding:0}
#tp .ti{position:absolute;z-index:850;left:0;right:0;top:15%;text-align:center;pointer-events:none;font-family:"Shippori Mincho B1",serif;font-weight:800;opacity:0}
#tp .ti b{display:block;font-size:clamp(52px,17vw,84px);line-height:1;color:#fff6dc;text-shadow:0 0 18px var(--c,#ffb93c),0 3px 0 #0008}#tp .ti span{font-size:20px;text-shadow:0 1px 4px #000}
#tp .pn{position:relative;z-index:10;background:linear-gradient(#5e1319,#360a10);border-top:2px solid #e9b84c;padding:8px 8px calc(10px + env(safe-area-inset-bottom))}#tp .pw{max-width:520px;margin:0 auto}
#tp .sl{position:absolute;z-index:860;left:10px;bottom:12px;display:flex}#tp .sl button{width:40px;height:62px;padding:0;margin-right:-14px;border-radius:5px;border:1.5px solid #e9b84c;background:#1c1014;overflow:hidden;display:none}#tp .sl button.f{display:block}#tp .sl img{width:100%;height:100%;object-fit:cover;display:block}
#tp .jr{position:absolute;z-index:860;right:10px;bottom:14px;min-width:84px;height:58px;border-radius:12px;border:1.5px solid #fff2c4;background:linear-gradient(#ffe08a,#e39a22);color:#3a1405!important;font-weight:700;line-height:1.15;padding:0 8px;display:none;animation:tpj .7s infinite alternate}#tp .jr.on{display:block}#tp .jr b{font:800 20px/1.1 "Shippori Mincho B1",serif}@keyframes tpj{to{box-shadow:0 0 18px #ffcf5c}}
#tp .co{position:absolute;z-index:870;left:50%;bottom:128px;transform:translateX(-50%);width:max-content;max-width:88%;padding:9px 14px;border-radius:12px;background:#fff6dc;color:#2a1206;font-weight:700;font-size:16px;text-align:center;pointer-events:none;box-shadow:0 4px 18px #000a}#tp .co:empty{display:none}
#tp .hd{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;position:relative}
#tp .cd{position:relative;transition:transform .12s,opacity .2s}
#tp .cd .pl{position:relative;display:block;width:100%;touch-action:none;padding:0;border:0;background:none;border-radius:7px;aspect-ratio:var(--ar,.62);max-height:26vh;overflow:hidden;box-shadow:0 2px 8px #0008}#tp .cd .pl:active{transform:translateY(-6px)}
#tp .cd img{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}
#tp .nb{position:absolute;left:3px;top:3px;min-width:36px;height:36px;border-radius:18px;padding:0 5px;background:#1c1014;color:#ffe7a8;border:1.5px solid #e9b84c;font:800 22px/33px system-ui;text-align:center}#tp .nb.z{background:#6d3fa8;color:#fff}
#tp .hd.vs .cd{opacity:.32}#tp .hd.vs .cd.ok{opacity:1;transform:translateY(-4px)}#tp .hd.vs .cd.ok .pl{box-shadow:0 0 0 3px #ffd34d,0 0 16px #ffbf2e}
#tp .hd.off .cd{opacity:.35}
#tp .rp{position:absolute;inset:0;z-index:3;display:none;place-items:center;font-weight:800;text-align:center;text-shadow:0 1px 4px #000}#tp .hd.rel .rp{display:grid}#tp .rp i{display:block;width:180px;height:8px;border-radius:4px;background:#0009;margin:8px auto 0;overflow:hidden}#tp .rp i u{display:block;height:100%;background:#ffd34d;transform-origin:left}
#tp .ov{position:absolute;inset:0;z-index:1000;background:#12060ccc;display:grid;place-items:center;padding:16px;overflow:auto}#tp .bx{width:min(100%,400px);background:#4a1016;border:2px solid #e9b84c;border-radius:16px;padding:18px}
#tp .bx h2{margin:0 0 10px;font-size:26px;line-height:1.2;text-align:center}#tp .bx ol{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:9px}#tp .bx li{display:grid;grid-template-columns:42px 1fr;gap:10px;align-items:center}#tp .bx li i{font:800 21px/42px "Shippori Mincho B1",serif;width:42px;height:42px;border-radius:9px;background:#2a0a10;border:1px solid #e9b84c;text-align:center;font-style:normal;color:#ffe7a8}
#tp .sg{display:flex;gap:6px;margin:0 0 12px}#tp .sg button{flex:1;min-height:44px;border-radius:10px;border:1.5px solid #e9b84c88;background:#2a0a10}#tp .sg button.on{background:#e9b84c;color:#2a1206;font-weight:700}
#tp .go{width:100%;min-height:52px;border-radius:12px;border:0;background:linear-gradient(#ffe08a,#e39a22);color:#3a1405!important;font-weight:800!important;font-size:18px!important}#tp .gh{width:100%;min-height:46px;margin-top:8px;border-radius:12px;border:1.5px solid #e9b84c;background:none}#tp .bx p{margin:0 0 12px;text-align:center}
@media(max-height:620px){#tp .cd .pl{max-height:19vh}}@media(orientation:landscape) and (max-height:520px){#tp{flex-direction:row}#tp .pn{width:min(46%,400px);border-top:0;border-left:2px solid #e9b84c;display:grid;align-content:center}#tp .cd .pl{max-height:34vh}}`;
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,R=(a,b)=>a+Math.random()*(b-a),ez=u=>u*u*(3-2*u);
const LVN={mudah:'Mudah',normal:'Normal',sulit:'Sulit'};
let cur=null;
/* satu titik perhatian: semua kartu yang dimainkan (milikmu & lawan) muncul di sini, di antara arena dan kartu tangan */
const FOK=122,LAMBAT={mudah:.45,normal:.62,sulit:1};
/* o: pet = HPO_PET, snd = HPO_SND, done() saat ditutup */
function open(o={}){if(cur)cur.close();if(!document.getElementById('tpcss')){const s=document.createElement('style');s.id='tpcss';s.textContent=CSS;document.head.appendChild(s)}
 const PETS=['yuki','mikan'],COL=[['#9fe4ff','#4aa8ea','#e9fbff'],['#ffb45a','#f0641e','#fff0c8']],snd=(n,a)=>{try{o.snd&&(a!==undefined?o.snd.playArg(n,a):o.snd.play(n))}catch(e){}};
 const el=document.createElement('div');el.id='tp';el.setAttribute('translate','no');el.setAttribute('role','dialog');el.setAttribute('aria-label','Tarung Pet');
 const hp=(i,c)=>`<div class="tph ${c}"><b><span>${GAYA[PETS[i]].n}</span><i data-h="${i}"></i></b><div class="tpb"><i class="g"></i><i class="v"></i></div><small data-d="${i}"></small></div>`;
 el.innerHTML=`<div class="st"><canvas class="l" style="z-index:0"></canvas><canvas class="l" style="z-index:1"></canvas><div class="pt"></div><canvas class="l" style="z-index:800"></canvas><div class="hud">${hp(0,'')}<button class="x" aria-label="Jeda">❚❚</button>${hp(1,'r')}</div><div class="ti"><b></b><span></span></div><div class="sl">${[0,1,2].map(i=>`<button data-b="${i}" aria-label="Kartu simpanan ${i+1}, ketuk untuk membatalkan"></button>`).join('')}</div><button class="jr" data-j></button><div class="co" role="status"></div></div>
 <div class="pn"><div class="pw"><div class="hd"></div></div></div>`;
 document.body.appendChild(el);const of=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';
 const $=s=>el.querySelector(s),st=$('.st'),[cB,cF,cX]=el.querySelectorAll('canvas'),B=cB.getContext('2d'),F=cF.getContext('2d'),X=cX.getContext('2d'),pt=$('.pt'),hd=$('.hd'),ti=$('.ti'),co=$('.co');
 let W=0,H=0,dpr=1,Rx=0,hy=0,gy=0,SZ=150,D=null,lv='normal',dead=false,paused=true,raf=0,last=0,T=0,stop=0,slow=1,slowT=0,shake=0,flash=0,dim=0,FX=[],P=[null,null],loadN=0,endT=0;
 try{lv=LV[localStorage.getItem('hpo-tp-lv')]?localStorage.getItem('hpo-tp-lv'):'normal'}catch(e){}
 const IM={};const img=id=>{if(!IM[id]){const i=IM[id]=new Image();i.src=`cards/${id}.webp`;i.onload=()=>{if(i.naturalHeight)hd.style.setProperty('--ar',i.naturalWidth/i.naturalHeight)}}return IM[id]};DECK.forEach(img);
 /* dunia: x kanan, z ke arah pemain, lingkaran jari-jari 1 */
 const pr=(x,y,z)=>{const s=3.4/(3.4-z);return[W/2+x*s*Rx,hy+gy*s-y*s*SZ,s]};
 const V=[0,1].map(i=>({x:i?.45:-.45,z:i?-.55:.6,a:i?-2.2:.95,tx:0,tz:0,nt:0,run:0,yaw:i?-.6:2.4,kx:0,kz:0,off:0,shown:HP,sk:0}));
 /* ---------- latar: malam bulan di atas panggung pernis ---------- */
 function size(){const r=st.getBoundingClientRect();W=r.width;H=r.height;if(!W||!H)return;dpr=Math.min(2,devicePixelRatio||1);[cB,cF,cX].forEach(c=>{c.width=W*dpr;c.height=H*dpr;c.getContext('2d').setTransform(dpr,0,0,dpr,0,0)});
  const A=H-FOK;Rx=Math.min(W*.4,A*.56);gy=Math.min(A*.5,Rx*1.62);hy=Math.max(A*.2,A*.95-gy*1.42);SZ=cl(Rx*1.05,96,250);bg()}
 const disc=(c,r,y=0)=>{c.beginPath();for(let i=0;i<=72;i++){const a=i/72*6.2832,p=pr(Math.cos(a)*r,y,Math.sin(a)*r);i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}c.closePath()};
 function bg(){const c=B,rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(77);let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1a1238');g.addColorStop(.32,'#5a1f4a');g.addColorStop(.5,'#a8383a');g.addColorStop(.62,'#3a1322');g.addColorStop(1,'#1a0a14');c.fillStyle=g;c.fillRect(0,0,W,H);
  const hz=pr(0,0,-1.55)[1];for(let i=0;i<46;i++){c.globalAlpha=.25+rnd()*.6;c.fillStyle='#fff2cf';c.beginPath();c.arc(rnd()*W,rnd()*hz*.6,.5+rnd(),0,7);c.fill()}c.globalAlpha=1;
  const mr=Math.min(W*.22,(H-FOK)*.2),mx=W*.5,my=hz-mr*.75;g=c.createRadialGradient(mx,my,mr*.8,mx,my,mr*2.2);g.addColorStop(0,'#ffdf9a77');g.addColorStop(1,'#ffdf9a00');c.fillStyle=g;c.fillRect(0,0,W,H);g=c.createLinearGradient(0,my-mr,0,my+mr);g.addColorStop(0,'#fff8e0');g.addColorStop(1,'#ffcf7a');c.fillStyle=g;c.beginPath();c.arc(mx,my,mr,0,7);c.fill();
  c.fillStyle='#f3b26a55';for(const k of[-.35,.1,.45]){c.beginPath();c.ellipse(mx+k*mr*1.4,my+k*mr*.8+mr*.2,mr*.9,mr*.09,0,0,7);c.fill()}
  /* bukit susuki berlapis */
  [['#4a1838',.1,.9],['#2c0f26',.045,1.7],['#180817',0,2.6]].forEach(([k,u,f],n)=>{c.fillStyle=k;c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=6)c.lineTo(x,hz-H*u-Math.sin(x/W*3.1*f+n*1.9)*H*.028);c.lineTo(W,H);c.fill();c.strokeStyle=k;for(let i=0;i<W/(n?7:16);i++){const x=rnd()*W,y=hz-H*u-Math.sin(x/W*3.1*f+n*1.9)*H*.028,h=H*(.02+.035*rnd())*(1+n*.35),l=(rnd()-.4)*h;c.lineWidth=1+n*.4;c.beginPath();c.moveTo(x,y+4);c.quadraticCurveTo(x+l*.2,y-h*.7,x+l,y-h);c.stroke()}});
  /* panggung */
  c.save();c.shadowColor='#000';c.shadowBlur=26;c.shadowOffsetY=16;c.fillStyle='#2a0810';disc(c,1.3,-.1);c.fill();c.restore();c.fillStyle='#6b1218';disc(c,1.3,-.05);c.fill();g=c.createLinearGradient(0,pr(0,0,-1.3)[1],0,pr(0,0,1.3)[1]);g.addColorStop(0,'#8f2226');g.addColorStop(.45,'#b3322f');g.addColorStop(1,'#7e171b');c.fillStyle=g;disc(c,1.3);c.fill();
  c.save();disc(c,1.3);c.clip();const m=pr(0,0,-.75);g=c.createRadialGradient(m[0],m[1],0,m[0],m[1],Rx*.9);g.addColorStop(0,'#ffdca055');g.addColorStop(1,'#ffdca000');c.fillStyle=g;c.fillRect(0,0,W,H);c.restore();
  c.strokeStyle='#e9b84c';[[1.3,3],[1.22,1],[.62,1.5]].forEach(([r,w])=>{c.lineWidth=w;disc(c,r);c.stroke()});
  /* bunga 12 kelopak di tengah, titik 12 bulan di tepi */
  c.fillStyle='#e9b84c40';for(let i=0;i<12;i++){const a=i/12*6.2832;c.beginPath();for(let k=0;k<=20;k++){const u=k/20*6.2832,l=.33+.24*Math.cos(u),w=.075*Math.sin(u),p=pr(Math.cos(a)*l-Math.sin(a)*w,0,Math.sin(a)*l+Math.cos(a)*w);k?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}c.fill();const q=pr(Math.cos(a)*1.04,0,Math.sin(a)*1.04);c.beginPath();c.ellipse(q[0],q[1],5*q[2],2.4*q[2],0,0,7);c.fill()}
  c.fillStyle='#e9b84c';const z=pr(0,0,0);c.beginPath();c.ellipse(z[0],z[1],7,3.2,0,0,7);c.fill();
  g=c.createLinearGradient(0,H-FOK-26,0,H-FOK+14);g.addColorStop(0,'#1a081000');g.addColorStop(1,'#1a0810');c.fillStyle=g;c.fillRect(0,H-FOK-26,W,FOK+26)}
 /* ---------- partikel ---------- */
 const add=(k,p)=>{if(FX.length<260)FX.push({k,t:0,l:.6,vx:0,vy:0,g:0,s:4,r:R(0,6),...p})};
 const burst=(x,y,n,c,v=170)=>{for(let i=0;i<n;i++){const a=R(0,6.28),q=R(.3,1)*v;add(i%3?'petal':'spark',{x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q*.8-40,g:230,l:R(.4,.85),s:R(3,7),c:c[i%c.length]})}};
 const ring=(x,y,c,s=90,l=.4)=>add('ring',{x,y,c,s,l}),word=(x,y,v,c,s=24,l=.95)=>add('word',{x:cl(x,60,W-60),y:Math.max(76,y),v,c,s,l,vy:-34});
 const mid=(i,h=.42)=>pr(V[i].x,h,V[i].z);
 function drawFx(dt){for(const p of FX){p.t+=dt;const u=p.t/p.l;if(u>=1)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;X.save();X.globalAlpha=Math.min(1,(1-u)*2.2);
   if(p.k==='petal'){X.translate(p.x,p.y);X.rotate(p.r+p.t*6);X.scale(1,.55+.4*Math.sin(p.t*9+p.r));X.fillStyle=p.c;X.beginPath();X.moveTo(0,-p.s);X.quadraticCurveTo(p.s,-p.s*.2,p.s*.25,p.s);X.lineTo(0,p.s*.7);X.lineTo(-p.s*.25,p.s);X.quadraticCurveTo(-p.s,-p.s*.2,0,-p.s);X.fill()}
   else if(p.k==='spark'){X.strokeStyle=p.c;X.lineWidth=2;X.lineCap='round';X.beginPath();X.moveTo(p.x,p.y);X.lineTo(p.x-p.vx*.05,p.y-p.vy*.05);X.stroke()}
   else if(p.k==='ring'){X.strokeStyle=p.c;X.lineWidth=7*(1-u);X.beginPath();X.arc(p.x,p.y,p.s*(1-Math.pow(1-u,3)),0,7);X.stroke()}
   else if(p.k==='word'){const z=u<.12?mix(1.7,1,u/.12):1;X.translate(p.x,p.y);X.scale(z,z);X.font=`800 ${p.s}px "Shippori Mincho B1",serif`;X.textAlign='center';X.lineWidth=5;X.lineJoin='round';X.strokeStyle='#1c0a10';X.strokeText(p.v,0,0);X.fillStyle=p.c;X.fillText(p.v,0,0)}
   else if(p.k==='half'){X.translate(p.x,p.y);X.rotate(p.d*(.12+p.t*3.2));const w=p.s,h=w/.62;X.beginPath();if(p.d<0){X.moveTo(-w/2,-h/2);X.lineTo(w*.2,-h/2);X.lineTo(-w*.05,0);X.lineTo(w*.1,h/2);X.lineTo(-w/2,h/2)}else{X.moveTo(w/2,-h/2);X.lineTo(w*.2,-h/2);X.lineTo(-w*.05,0);X.lineTo(w*.1,h/2);X.lineTo(w/2,h/2)}X.clip();X.drawImage(img(p.id),-w/2,-h/2,w,h)}
   X.restore()}FX=FX.filter(p=>p.t<p.l)}
 const card=(id,x,y,w,rot=0,glow='')=>{const im=img(id),h=w/.62;X.save();X.translate(x,y);X.rotate(rot);if(glow){X.shadowColor=glow;X.shadowBlur=18}X.fillStyle='#1c1014';X.fillRect(-w/2-1.5,-h/2-1.5,w+3,h+3);X.shadowBlur=0;if(im.complete&&im.naturalWidth)X.drawImage(im,-w/2,-h/2,w,h);X.restore()};
 /* kartu serangan melayang di atas pet: angka besar + cincin waktu sampai kena */
 const head=()=>[W/2,H-FOK/2];
 function drawSlot(){const[x,y]=head();X.save();X.globalAlpha=.4;X.strokeStyle='#e9b84c';X.lineWidth=1.5;X.setLineDash([6,5]);X.strokeRect(x-30,y-48,60,96);X.restore()}
 function drawAtk(s){const A=s.atk;if(!A)return;const i=s.i,u=A.t/A.wind,[x,y]=head(i),c=COL[i],pop=u<.1?mix(.4,1,u/.1):1,w=(A.j?50:60)*pop;
  if(A.j)A.cards.forEach((id,k)=>card(id,x+48+(k-1)*28*pop,y+Math.abs(k-1)*3,w,(k-1)*.12,c[1]));else card(A.cards[0],x+34,y,w,0,c[1]);
  /* angka besar + cincin waktu: satu-satunya hal yang perlu dibaca */
  const bx=x-(A.j?46:40),r=33;X.save();X.beginPath();X.arc(bx,y,r,0,7);X.fillStyle=i?'#b03a10':'#17619c';X.fill();X.lineWidth=8;X.strokeStyle='#0009';X.stroke();X.strokeStyle=i?'#ffd34d':'#bfeaff';X.beginPath();X.arc(bx,y,r,-1.5708,-1.5708+6.2832*(1-u));X.stroke();X.font=`800 ${A.val>9?34:40}px system-ui`;X.textAlign='center';X.textBaseline='middle';X.fillStyle='#fff';X.fillText(A.val,bx,y+2);X.restore();
  const a=mid(i,.4),b=mid(1-i,.4),t=typ(A.cards[0]);
  if(A.j)return drawJ(A,u,i,a,b,c);
  if(t==='A')return;/* hewan = terjangan badan */
  const v=(u-.62)/.38;if(v<=0)return;
  if(t==='B')return beam(b,v,c);
  if(t==='R'){X.save();X.lineCap='round';for(let k=0;k<2;k++){X.strokeStyle=k?c[2]:TP.includes(A.cards[0])?'#e8393a':'#3f6fe0';X.lineWidth=k?2:10;X.beginPath();for(let q=0;q<=14;q++){const e=cl(v*1.25-q*.035),x=mix(a[0],b[0],e),y=mix(a[1],b[1],e)-Math.sin(e*3.14)*34+Math.sin(q*.8+T*16)*7;q?X.lineTo(x,y):X.moveTo(x,y)}X.stroke()}X.restore();return}
  for(let k=0;k<5;k++){const e=cl(v*1.2-k*.05),x=mix(a[0],b[0],e)+Math.sin(k*2+v*8)*10,y=mix(a[1],b[1],e)-Math.sin(e*3.14)*24;X.save();X.translate(x,y);X.rotate(T*12+k);X.fillStyle=k%2?'#f6b7d0':c[0];X.beginPath();X.ellipse(0,0,8,4.5,0,0,7);X.fill();X.restore()}}
 const beam=(b,v,c,k=1)=>{const w=(v<.75?mix(3,26,v/.75):mix(26,58,(v-.75)/.25))*k,g=X.createLinearGradient(b[0]-w,0,b[0]+w,0);g.addColorStop(0,c[1]+'00');g.addColorStop(.3,c[0]+'99');g.addColorStop(.5,'#fffdf0');g.addColorStop(.7,c[0]+'99');g.addColorStop(1,c[1]+'00');X.save();X.globalCompositeOperation='lighter';X.globalAlpha=cl(v*2);X.fillStyle=g;const fy=b[1]+SZ*.36*b[2];X.fillRect(b[0]-w,0,w*2,fy);X.beginPath();X.save();X.translate(b[0],fy);X.scale(1,.32);X.arc(0,0,w,0,3.1416);X.restore();X.fill();X.restore()};
 function drawJ(A,u,i,a,b,c){const y=A.y,v=cl((u-.55)/.45);
  if(u<.6&&Math.random()<.7){const q=R(0,6.28);add('spark',{x:a[0]+Math.cos(q)*SZ*.6,y:a[1]+Math.sin(q)*SZ*.45,vx:-Math.cos(q)*150,vy:-Math.sin(q)*110,l:.35,c:c[Math.random()*3|0]})}
  if(y==='sanko'){const m=[b[0],Math.max(96,b[1]-SZ*1.1)],r=SZ*.34*ez(cl(u*1.6));const g=X.createRadialGradient(m[0],m[1],r*.2,m[0],m[1],r*1.9);g.addColorStop(0,'#fffbe6');g.addColorStop(.5,'#ffe59aee');g.addColorStop(.55,'#ffd76a77');g.addColorStop(1,'#ffd76a00');X.fillStyle=g;X.beginPath();X.arc(m[0],m[1],r*1.9+1,0,7);X.fill();if(v>.15)beam(b,(v-.15)/.85,['#ffe9a0','#ffb52e'],1.5);return}
  if(y==='aka'||y==='ao'){const k0=y==='aka'?'#e8323a':'#3b62e6',k1=y==='aka'?'#ffb0a0':'#bcd2ff';X.save();X.lineCap='round';for(let n=0;n<3;n++)for(let k=0;k<2;k++){X.strokeStyle=k?k1:k0;X.lineWidth=k?2:9;X.beginPath();for(let q=0;q<=22;q++){const e=cl(v*1.5-q*.02);let x,yy;if(v<=0){const z=T*4+n*2.09+q*.13;x=a[0]+Math.cos(z)*SZ*.42;yy=a[1]+Math.sin(z)*SZ*.16+(n-1)*16}else if(e<1){x=mix(a[0],b[0],e);yy=mix(a[1],b[1],e)+Math.sin(e*7+n*2.1+T*6)*26-Math.sin(e*3.14)*30}else{const z=T*7+n*2.09+q*.16;x=b[0]+Math.cos(z)*SZ*.3*b[2];yy=b[1]+Math.sin(z)*SZ*.1+(n-1)*18*b[2]}q?X.lineTo(x,yy):X.moveTo(x,yy)}X.stroke()}X.restore();return}
  if(y==='kasu'){for(let n=0;n<26;n++){const e=cl(v*1.5-n*.018),z=T*5+n*1.3,rr=mix(SZ*.45,SZ*.28,e);X.save();X.translate(mix(a[0],b[0],e)+Math.cos(z)*rr,mix(a[1],b[1],e)+Math.sin(z*1.1)*rr*.6);X.rotate(z*2);X.fillStyle=['#f6b7d0','#fff0f4','#c9a2f0'][n%3];X.beginPath();X.ellipse(0,0,8,4.5,0,0,7);X.fill();X.restore()}return}
  /* Inoshikachō & rangkaian biasa: tiga kartu berputar lalu menerjang bergantian */
  A.cards.forEach((id,k)=>{const e=cl((u-.55-k*.12)/.2),z=T*4+k*2.094,x0=a[0]+Math.cos(z)*SZ*.5,y0=a[1]+Math.sin(z)*SZ*.2;if(e>=1){if(!A['h'+k]){A['h'+k]=1;burst(b[0],b[1],9,c);ring(b[0],b[1],'#fff2c0',60,.3);shake=Math.max(shake,5);snd('place')}return}const q=e*e;for(let n=y&&e>0?2:0;n>=0;n--){X.globalAlpha=n?.3:1;const f=Math.max(0,q-n*.09);card(id,mix(x0,b[0],f),mix(y0,b[1],f)-Math.sin(f*3.14)*40,y?46:36,e*9,n?'':c[1])}X.globalAlpha=1})}
 /* cahaya di lantai, di bawah pet */
 function drawFloor(){F.clearRect(0,0,W,H);if(dim>.01){F.fillStyle=`rgba(12,4,16,${dim*.62})`;F.fillRect(0,0,W,H-FOK)}if(!D)return;
  D.S.forEach((s,i)=>{const p=pr(V[i].x,0,V[i].z),c=COL[i],on=s.st==='act'||s.st==='reload',r=SZ*(s.atk&&s.atk.j?.62:.44)*p[2];const g=F.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,c[1]+(on?'aa':'40'));g.addColorStop(1,c[1]+'00');F.save();F.translate(p[0],p[1]);F.scale(1,.46);F.fillStyle=g;F.beginPath();F.arc(0,0,r,0,7);F.fill();F.strokeStyle=c[0];F.lineWidth=2.5;F.globalAlpha=on?1:.55;F.beginPath();F.arc(0,0,r*.72,0,7);F.stroke();
   if(on){F.setLineDash([r*.18,r*.12]);F.rotate(T*(s.st==='reload'?6:2.5));F.beginPath();F.arc(0,0,r*.9,0,7);F.stroke()}F.restore()})}
 /* ---------- gerak pet: mengitari lawan sendiri; menerjang saat kartu hewan ---------- */
 function move(dt){if(!D)return;V.forEach((v,i)=>{const s=D.S[i],w=V[1-i],A=s.atk;v.nt-=dt;if(v.nt<=0){v.nt=R(.9,2.1);/* sisi berlawanan, supaya lawan tidak tertutup badan pet-mu */const sd=i?-Math.sign(w.tx||-1):Math.random()<.3?-Math.sign(v.tx||1):Math.sign(v.tx||-1);v.tx=sd*R(.28,.62);v.tz=i?-R(.3,.72):R(.3,.72)}
   let sp=.62,gx=v.tx,gz=v.tz;const ox=v.x,oz=v.z;
   if(s.st==='act'&&A&&!A.j&&typ(A.cards[0])==='A'){const u=A.t/A.wind;if(u<.6)sp=0;else{const e=(u-.6)/.4;if(!v.d)v.d=[v.x,v.z];const q=e*e;v.x=mix(v.d[0],mix(v.d[0],w.x,.8),q);v.z=mix(v.d[1],mix(v.d[1],w.z,.8),q);sp=0}}else{v.d=null;if(s.st==='act')sp=A&&A.t/A.wind<.5?.3:0;if(s.st==='stun'||s.st==='reload'||D.over||paused)sp=0;if(s.st==='rec')sp=1.5}
   if(sp){const dx=gx-v.x,dz=gz-v.z,l=Math.hypot(dx,dz);if(l>.03){const q=Math.min(l,sp*dt*(l>.8?1.8:1));v.x+=dx/l*q;v.z+=dz/l*q}}
   v.x+=v.kx*dt;v.z+=v.kz*dt;const f=Math.exp(-dt*7);v.kx*=f;v.kz*=f;const q=Math.hypot(v.x,v.z);if(q>1.05){v.x*=1.05/q;v.z*=1.05/q}
   const mx=(v.x-ox)/Math.max(dt,.001),mz=(v.z-oz)/Math.max(dt,.001),m=Math.hypot(mx,mz),walk=m>.12&&Math.hypot(v.kx,v.kz)<.3;v.run+=((walk?cl(m/.5,.5,2.2):0)-v.run)*Math.min(1,dt*10);
   let fx=w.x-v.x,fz=w.z-v.z;if(walk&&s.st==='idle'){fx=mx*1.2+fx*.35;fz=mz*1.2+fz*.35}if(D.over){fx=0;fz=1}v.yaw=Math.atan2(fx,fz);v.sk=s.st==='stun'?Math.sin(T*46)*2.4:0})}
 const knock=(i,k)=>{const v=V[i],w=V[1-i],dx=v.x-w.x,dz=v.z-w.z,l=Math.hypot(dx,dz)||1;v.kx=dx/l*k;v.kz=dz/l*k};
 const drive=i=>()=>{const v=V[i],s=D&&D.S[i],p=pr(v.x,0,v.z);return{x:p[0]+v.sk,y:p[1],s:p[2],z:200+Math.round(v.z*90),yaw:v.yaw,run:v.run,act:!D?'sit':D.over&&D.over.w===1-i?'sad':s.st==='reload'?'sit':'stand',crouch:s&&s.st==='act'&&s.atk&&s.atk.t<.4?1:0,face:D&&!D.over&&s.st==='act'?'brave':D&&!D.over&&s.st==='stun'?'wide':''}};
 const pet=(i,f)=>{const p=P[i];if(p)try{f(p)}catch(e){}};
 /* ---------- kejadian dari otak ---------- */
 function title(k,n,c){ti.style.setProperty('--c',c);ti.firstChild.textContent=k;ti.lastChild.textContent=n;ti.getAnimations().forEach(a=>a.cancel());ti.animate([{opacity:0,transform:'scale(1.8)'},{opacity:1,transform:'none',offset:.14},{opacity:1,transform:'scale(1.04)',offset:.75},{opacity:0,transform:'scale(1.1)'}],{duration:1250,easing:'ease-out'})}
 const crack=(id,p,w)=>[-1,1].forEach(d=>add('half',{x:p[0],y:p[1],id,d,s:w,vx:d*R(70,130),vy:-R(90,150),g:520,l:.9}));
 function on(n,e){if(n==='card'){const A=e.A;if(!A.by){main++;if(!KN&&e.F&&e.b>0)tahu(1)}snd('place');pet(A.by,p=>p.hop(.5,300));if(A.j){snd('charge');const y=YAKU[A.y];title(y?y.k:'三枚',(y?y.n:'Tiga kartu')+' · '+A.val,COL[A.by][1])}else if(!A.by)o.snd&&o.snd.vib&&o.snd.vib(12)}
  else if(n==='break'){const l=e.A.by,p=head(l);e.A.cards.forEach((c,k)=>crack(c,[p[0]+34+(k-(e.A.cards.length-1)/2)*26,p[1]],56));ring(p[0],p[1],'#fff3c4',110,.45);burst(p[0],p[1],16,COL[l]);word(p[0],p[1]-70,l?'PATAH!':'KARTUMU PATAH',l?'#ffe28a':'#ff9a8a',l?34:24);snd('burst');snd('pachi');stop=.13;shake=4;knock(l,1.5);pet(l,q=>q.hop(.8,340));if(!l&&o.snd&&o.snd.vib)o.snd.vib([30,30,30])}
  else if(n==='clash'){[e.A,e.F].forEach(A=>{const p=head(A.by);A.cards.forEach(c=>crack(c,p,40));ring(p[0],p[1],'#fff',80)});const a=head();word(a[0],a[1]-70,'SAMA KUAT!','#fff',26);snd('pachi');stop=.1;shake=6;knock(0,.9);knock(1,.9)}
  else if(n==='hit'){const p=mid(e.to,.42),big=e.A.j;burst(p[0],p[1],big?34:15,COL[e.A.by],big?260:170);ring(p[0],p[1],COL[e.A.by][2],big?150:85);word(p[0],p[1]-SZ*.42*p[2],'−'+e.d,e.to?'#ffe28a':'#ff8f80',big?44:32);if(e.A.ctr&&!e.open)word(p[0],p[1]-SZ*.42*p[2]-34,'Balasan! ×1,4','#fff',18);if(e.open)word(p[0],p[1]-SZ*.42*p[2]-34,'Lengah! ×1,5','#fff',18);if(e.heal){const q=mid(e.A.by,.42);word(q[0],q[1]-SZ*.4,'+'+e.heal,'#9dffb0',30);burst(q[0],q[1],10,['#9dffb0','#fff'],90)}
   snd(big?'boom':'don');stop=big?.16:.07;shake=big?16:7;if(big)flash=.5;knock(e.to,big?2.4:1.5);pet(e.to,q=>q.hop(big?1.5:.8,big?520:360));if(!e.to&&o.snd&&o.snd.vib)o.snd.vib(big?80:35)}
  else if(n==='reload'){snd('deal');if(e.i){const p=mid(1,.8);word(p[0],p[1],'Lengah!','#ffe28a',22)}}
  else if(n==='ready'){snd('open');const p=mid(e.i,.4);ring(p[0],p[1],COL[e.i][0],70)}
  else if(n==='over'){slow=.35;slowT=1;endT=2.3;snd(e.w===0?'win':'lose');if(e.w>=0)pet(e.w,p=>p.react('win'))}
  dirty=true}
 /* ---------- panel bawah ---------- */
 let dirty=true,sig='';
 function ui(){if(!D)return;const s=D.S[0],f=D.S[1],A=f.st==='act'?f.atk:null;
  D.S.forEach((q,i)=>{const b=el.querySelector(`[data-h="${i}"]`);const h=`${q.hp}`;if(b.textContent!==h){b.textContent=h;const r=b.closest(".tph");r.querySelectorAll(".tpb i").forEach(x=>x.style.transform=`scaleX(${q.hp/HP})`)}const t=q.st==='reload'?'Mengocok…':'',d=el.querySelector(`[data-d="${i}"]`);if(d.textContent!==t)d.textContent=t});
  if(s.st==='reload'){const u=$('.rp u');if(u)u.style.transform=`scaleX(${cl(s.t/s.dur)})`}
  const y=yakuOf(s.stock),sum=s.stock.reduce((a,c)=>a+val(c),0),k=[s.hand,s.stock,s.st==='reload',A?A.val:'-',s.used.length,s.st==='idle'].join('|');if(k===sig&&!dirty)return;sig=k;dirty=false;
  el.querySelectorAll('[data-b]').forEach((b,i)=>{const c=s.stock[i];b.className=c==null?'':'f';b.innerHTML=c==null?'':`<img src="cards/${c}.webp" alt="" draggable="false">`});
  const j=$('[data-j]');j.classList.toggle('on',s.stock.length===3);j.innerHTML=s.stock.length===3?`<b>${y?YAKU[y].k:'三枚'}</b><br>Jurus ${sum}`:'';
  const ok=A?s.hand.map(c=>D.beats(val(c),A)>0):[];
  hd.className='hd'+(s.st==='reload'?' off rel':A?' vs':'');
  /* tiap kartu hanya digambar ulang kalau isinya berubah, supaya ketukan tidak hilang di tengah jalan */
  if(!hd.children.length)hd.innerHTML=[0,1,2,3,4].map(i=>`<div class="cd"><button class="pl" data-p="${i}"></button></div>`).join('')+'<div class="rp"><span>Mengocok ulang, pet-mu lengah!<i><u></u></i></span></div>';
  for(let i=0;i<5;i++){const q=hd.children[i],c=s.hand[i],h=c==null?'':String(c);q.style.visibility=h?'':'hidden';q.classList.toggle('ok',!!ok[i]);if(q.dataset.c!==h){q.dataset.c=h;if(h)q.lastChild.innerHTML=`<img src="cards/${c}.webp" alt="Kartu bulan ${(c>>2)+1}, angka ${val(c)}" draggable="false"><span class="nb${val(c)?'':' z'}">${val(c)}</span>`}}}
 /* ---------- putaran utama ---------- */
 function loop(t){if(dead)return;raf=requestAnimationFrame(loop);if(document.hidden){last=0;return}let dt=last?Math.min(.05,(t-last)/1000):.016;last=t;const rs=st.getBoundingClientRect();if(Math.abs(rs.width-W)>1||Math.abs(rs.height-H)>1)size();
  if(slowT>0){slowT-=dt;if(slowT<=0)slow=1}let g=dt*slow;
  /* selama Mikan menyerang dan kamu belum menjawab, waktu melambat supaya sempat melihat */
  const T1=D&&!D.over&&!paused?D.S[1].atk:null;if(T1&&D.S[0].st!=='stun'&&D.S[0].st!=='reload')g*=LAMBAT[lv];if(kenal(T1))g=0;if(stop>0){stop-=dt;g=0}T+=g;
  if(D&&!paused){for(let k=g;k>0;k-=.017)D.step(Math.min(.017,k));if(D.over&&endT>0){endT-=dt;if(endT<=0)result()}}
  if(!paused||!D||D.over)move(g);const J=D&&!D.over&&D.S.some(s=>s.atk&&s.atk.j);dim+=((J?1:D&&!D.over&&D.S[1].atk?.6:0)-dim)*Math.min(1,dt*9);
  X.clearRect(0,0,W,H);drawFloor();
  if(Math.random()<dt*.7)add('petal',{x:R(-20,W),y:-8,vx:R(8,26),vy:R(22,46),l:R(6,9),s:R(3,5),c:'#f6b7d0'});
  if(D&&!D.over&&!D.S.some(s=>s.atk)&&!FX.some(p=>p.k==='half'))drawSlot();if(D&&!D.over)D.S.forEach(drawAtk);drawFx(g);if(flash>0){X.fillStyle=`rgba(255,246,214,${flash})`;X.fillRect(0,0,W,H);flash-=dt*2.2}
  if(shake>.3){st.style.transform=`translate(${R(-1,1)*shake}px,${R(-1,1)*shake*.7}px)`;shake*=Math.exp(-dt*11)}else if(shake){shake=0;st.style.transform=''}
  ui()}
 /* tarung pertama: berhenti sekali di serangan pertama yang bisa dipatahkan, lalu sekali memberi tahu cara menyimpan */
 let KN=0,main=0,coT=0;try{KN=+localStorage.getItem('hpo-tp-kenal')||0}catch(e){}
 const tahu=n=>{KN=n;try{localStorage.setItem('hpo-tp-kenal',n)}catch(e){}},bilang=t=>{if(co.textContent!==t)co.textContent=t};
 function kenal(A){if(!D||D.over||paused){bilang('');return false}
  if(!KN){if(A&&A.t>.25&&D.S[0].st==='idle'&&D.S[0].hand.some(c=>D.beats(val(c),A)>0)){bilang(`Mikan menyerang: ${A.val}. Ketuk angka yang lebih tinggi`);return true}bilang(main?'':'Ketuk satu kartu untuk menyerang');return false}
  if(KN===1&&main>5&&!A){if(!coT)coT=T+6;bilang('Geser kartu ke atas = simpan. 3 kartu = jurus');if(T>coT||D.S[0].stock.length){tahu(2);bilang('')}return false}
  bilang('');return false}
 /* ---------- pet ---------- */
 async function pets(){const n=++loadN;P.forEach(p=>p&&p.destroy());P=[null,null];pt.innerHTML='';o.pet.retry();for(const i of[0,1]){const p=await o.pet.open3(pt,{color:GAYA[PETS[i]].pet,cam:'atas',size:Math.round(SZ),dpr:2,force:1,drive:drive(i),fail:()=>{P[i]=null}});if(dead||n!==loadN){if(p)p.destroy();return false}if(!p)return false;P[i]=p}return true}
 /* ---------- layar mulai, jeda, hasil ---------- */
 const ov=h=>{const old=$('.ov');if(old)old.remove();if(!h)return;const d=document.createElement('div');d.className='ov';d.innerHTML=`<div class="bx">${h}</div>`;el.appendChild(d)};
 const seg=()=>`<div class="sg">${Object.keys(LV).map(k=>`<button data-l="${k}" class="${k===lv?'on':''}">${LVN[k]}</button>`).join('')}</div>`;
 const intro=()=>{paused=true;ov(`<h2>Yuki lawan Mikan</h2><ol><li><i>8</i><span><b>Ketuk kartu = serang.</b></span></li><li><i>＞</i><span>Mikan menyerang? Balas dengan <b>angka lebih tinggi</b>. 0 bisa mematahkan apa pun.</span></li><li><i>↑</i><span><b>Geser kartu ke atas = simpan.</b> 3 kartu jadi jurus.</span></li></ol><p>Lihat ke satu tempat saja: angka besar tepat di atas kartumu.</p>${seg()}<button class="go" data-go>Mulai</button><button class="gh" data-q>Keluar</button>`)};
 function start(){main=0;coT=0;D=duel({pets:PETS,ai:[null,lv],on});FX=[];stop=0;slow=1;slowT=0;endT=0;sig='';dirty=true;V.forEach((v,i)=>Object.assign(v,{x:i?.45:-.45,z:i?-.55:.6,nt:0,kx:0,kz:0,d:null}));el.querySelectorAll('[data-h]').forEach(b=>b.textContent='');P.forEach(p=>p&&p.calm());ov('');paused=false;title('勝負','Mulai!','#ffb93c');snd('koi');if(o.snd)o.snd.bgm(true)}
 function result(){const w=D.over.w,m=Math.floor(D.t/60),s=String(Math.round(D.t%60)).padStart(2,'0');paused=true;ov(`<h2>${w===0?'Yuki menang!':w===1?'Mikan menang':'Seri'}</h2><p>${m}:${s} · sisa HP ${D.S[0].hp} lawan ${D.S[1].hp}</p>${seg()}<button class="go" data-go>Main lagi</button><button class="gh" data-q>Keluar</button>`)}
 const pause=()=>{if(paused||!D||D.over)return;paused=true;ov(`<h2>Jeda</h2><button class="go" data-c>Lanjut</button><button class="gh" data-a>Lihat aturan & ulang</button><button class="gh" data-q>Keluar</button>`)};
 function close(){if(dead)return;dead=true;cur=null;cancelAnimationFrame(raf);P.forEach(p=>p&&p.destroy());removeEventListener('hashchange',close);document.removeEventListener('visibilitychange',vis);document.removeEventListener('keydown',key);document.documentElement.style.overflow=of;el.remove();if(o.snd)o.snd.bgm(false);if(o.done)o.done()}
 const vis=()=>{if(document.hidden)pause()},key=e=>{if(e.key==='Escape')return paused?0:pause();if(paused||!D)return;const k=+e.key-1;if(k>=0&&k<5){e.shiftKey?D.save(0,k):D.play(0,k)}else if(e.key===' '){e.preventDefault();D.jurus(0)}};
 /* ketuk = main (saat jari diangkat), geser ke atas = simpan. Kartu mengikuti jari supaya terasa */
 let dr=null;const lepas=()=>{if(dr){dr.b.style.transform='';dr=null}};
 el.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||b.disabled||paused||!D)return;const d=b.dataset;if(d.p!=null){lepas();dr={b,k:+d.p,c:D.S[0].hand[+d.p],y:e.clientY,x:e.clientX,id:e.pointerId};try{b.setPointerCapture(e.pointerId)}catch(x){}}else if(d.b!=null){if(D.back(0,+d.b))snd('tap')}else if(d.j!=null)D.jurus(0);else return;e.preventDefault()});
 el.addEventListener('pointermove',e=>{if(!dr||e.pointerId!==dr.id)return;const y=e.clientY-dr.y;dr.b.style.transform=y<-6?`translateY(${Math.max(-70,y)}px)`:'';if(y<-46){const k=D.S[0].hand.indexOf(dr.c);if(k>=0&&D.save(0,k))snd('tap');dr.done=1;lepas()}});
 el.addEventListener('pointerup',e=>{if(!dr||e.pointerId!==dr.id)return;const c=dr.c,far=Math.abs(e.clientX-dr.x)>40||e.clientY-dr.y>40||e.clientY-dr.y<-24;lepas();if(paused||far)return;const k=D.S[0].hand.indexOf(c);if(k>=0)D.play(0,k)});
 el.addEventListener('pointercancel',lepas);
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;/* keyboard (Enter) tidak memicu pointerdown */if(e.detail===0&&!paused&&D){if(d.p!=null)D.play(0,+d.p);else if(d.j!=null)D.jurus(0)}
  if(b.classList.contains('x'))pause();else if(d.l){lv=d.l;try{localStorage.setItem('hpo-tp-lv',lv)}catch(x){}el.querySelectorAll('[data-l]').forEach(x=>x.classList.toggle('on',x===b))}else if('go'in d)start();else if('c'in d){ov('');paused=false}else if('a'in d)intro();else if('q'in d)close()});
 addEventListener('hashchange',close);document.addEventListener('visibilitychange',vis);document.addEventListener('keydown',key);
 size();raf=requestAnimationFrame(loop);ov('<p>Memuat pet…</p>');pets().then(k=>{if(dead)return;k?intro():ov('<p>3D gagal tampil di HP ini.</p><button class="gh" data-q>Keluar</button>')});
 return cur={close,el,get D(){return D},V,start}}
TPX.open=open;
})();
