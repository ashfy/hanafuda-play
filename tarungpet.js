/* Hanafuda Play — Tarung Pet (KHUSUS DEVELOPER, #tarungpet). Ide Zaenal 30–31 Des 2026: pet bertarung di arena dari samping,
   digerakkan joystick + 4 tombol ala Mobile Legends (Serang besar di pojok; Lompat, Ganti kartu, Jurus melingkar), dengan adu angka kartu.
   Tujuan Zaenal: menikmati pet bertarung, BUKAN membaca kartu. Jangan tambah hal yang harus dibaca.
   Dua bagian: otak (HPO_TP.duel, tanpa layar, diuji tools/tarung-uji.mjs) dan tampilan (HPO_TP.open).
   Aturan: tombol Serang = kartu berikutnya. Hewan menerjang, pita menebas jauh, cahaya jatuh dari langit, Kasu ledakan dekat.
   Dua serangan bertemu: angka (bulan) lebih tinggi menang, yang kalah goyah; sama = dua-duanya terpental. Kasu (0) menang kalau
   dimulai belakangan. 3 kartu terakhir yang kena = jurus; tiga sejenis = yaku. */
(function(){
const G=typeof window!=='undefined'?window:globalThis;if(G.HPO_TP)return;
/* ================= OTAK ================= */
const HK=[0,8,28],TN=[24,36,20],TP=[1,5,9],TB=[21,33,37],KS=[2,15,26,47],DECK=[...HK,...TN,...TP,...TB,...KS];
const typ=id=>HK.includes(id)?'B':TN.includes(id)?'A':KS.includes(id)?'C':'R',val=id=>typ(id)==='C'?0:(id>>2)+1;
/* w siap-siap, a aktif, r pulih (detik); d sakit; kx/ky dorongan */
const SPEC={A:{w:.2,a:.3,r:.2,d:10,kx:9,ky:6},R:{w:.2,a:.08,r:.26,d:8,kx:6,ky:4.5},B:{w:.44,a:.22,r:.26,d:14,kx:4,ky:10.5},C:{w:.1,a:.16,r:.18,d:6,kx:7,ky:5}};
const YAKU={sanko:{n:'Sankō',k:'三光',c:HK},ino:{n:'Inoshikachō',k:'猪鹿蝶',c:TN},aka:{n:'Akatan',k:'赤短',c:TP},ao:{n:'Aotan',k:'青短',c:TB},kasu:{n:'Kasu',k:'カス',c:KS}};
const yakuOf=s=>s.length===3?Object.keys(YAKU).find(k=>s.every(c=>YAKU[k].c.includes(c)))||'':'';
const HP=180,LIMIT=120,EDGE=5.9,GRAV=30,RUN=6.4,JUMP=12.4,RELOAD=1.7,BW=.55,BH=1.7;
/* pijakan satu arah: bisa dilompati dari bawah, turun dengan joystick ke bawah */
const PLAT=[[-5.3,-2.2,2.3],[2.2,5.3,2.3],[-1.6,1.6,4.4]];
const GAYA={yuki:{n:'Yuki',pet:'putih'},mikan:{n:'Mikan',pet:'oranye'}};
const LV={mudah:{react:.15,think:[.3,.55],atk:.3,smart:.15},normal:{react:.55,think:[.13,.27],atk:.6,smart:.55},sulit:{react:.8,think:[.08,.17],atk:.75,smart:.9}};
const shuf=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a},clp=(x,a,b)=>Math.max(a,Math.min(b,x));
function duel(o){const r=o.rnd||Math.random,ev=o.on||(()=>{}),R=(a,b)=>a+r()*(b-a);
 const S=[0,1].map(i=>({i,g:GAYA[o.pets[i]],hp:HP,x:i?2.8:-2.8,y:0,vx:0,vy:0,dir:i?-1:1,gr:true,jn:0,st:'idle',t:0,dur:0,inv:0,invA:null,cd:0,drop:0,rel:0,atk:null,deck:shuf(DECK.slice(),r),used:[],stock:[],in:{x:0,down:false},buf:{},ai:o.ai&&o.ai[i]?{...LV[o.ai[i]],next:R(.5,1),seen:null,mx:0}:null}));
 const D={S,t:0,over:null,frz:0,shots:[],jump:i=>S[i].buf.jump=D.t,attack:i=>S[i].buf.atk=D.t,jurus:i=>S[i].buf.jur=D.t,roll:(i,d)=>{S[i].buf.roll=D.t;S[i].rd=d},next,step,wins};
 const set=(s,st,dur)=>{s.st=st;s.t=0;s.dur=dur||0};
 /* serangan a menang atas b? 1 ya, 0 sama, -1 kalah */
 function wins(a,b){if(a.val===b.val)return 0;if(!a.val)return a.t0>b.t0?1:-1;if(!b.val)return b.t0>a.t0?-1:1;return a.val>b.val?1:-1}
 const live=s=>s.st==='atk'&&s.atk&&s.t<s.atk.w+s.atk.a?s.atk:null;
 function next(i){const s=S[i];if(D.over||s.deck.length<2)return false;s.deck.push(s.deck.shift());ev('next',{i});return true}
 function launch(s){const f=S[1-s.i],id=s.deck.shift(),k=typ(id),p=SPEC[k],A={by:s.i,id,k,val:val(id),t0:D.t,w:p.w,a:p.a,r:p.r,d:p.d,kx:p.kx,ky:p.ky,dir:s.dir};s.used.push(id);
  if(Math.abs(s.in.x)>.3)s.dir=A.dir=Math.sign(s.in.x);
  if(k==='B'){const d=(f.x-s.x)*s.dir;A.tx=clp(s.x+s.dir*clp(d>0?d:3,1.2,6),-EDGE,EDGE)}
  s.atk=A;set(s,'atk',p.w+p.a+p.r);if(!s.deck.length)s.rel=RELOAD;ev('atk',{A})}
 const shot=(A,k,p)=>{const q={A,by:A.by,k,x:0,y:0,vx:0,vy:0,r:.6,t:0,delay:0,life:.5,d:A.d,kx:A.kx,ky:A.ky,...p};D.shots.push(q);return q};
 function fire(s,A){const x=s.x,y=s.y+.85;ev('fire',{A});
  if(A.k==='A')shot(A,'das',{own:s,r:.95,life:A.a});
  else if(A.k==='R')shot(A,'pit',{x:x+A.dir*.8,y,vx:A.dir*13.5,r:.6,life:.55});
  else if(A.k==='B')shot(A,'pil',{x:A.tx,r:.95,life:A.a,tall:1});
  else shot(A,'bur',{own:s,r:1.95,life:A.a})}
 function jurusGo(s){const c=s.stock,y=yakuOf(c),A={by:s.i,j:true,cards:c,y,val:c.reduce((a,b)=>a+val(b),0),t0:D.t,w:.12,a:.7,r:.2,d:7,kx:6,ky:6,dir:s.dir,k:'J'};s.stock=[];s.atk=A;set(s,'atk',1.02);s.inv=Math.max(s.inv,.5);D.frz=.95;ev('jurus',{A})}
 function fireJ(s,A){const f=S[1-s.i],x=s.x,y=s.y+1,n=[0,1,2];ev('fire',{A});
  if(A.y==='sanko')n.forEach(i=>shot(A,'pil',{x:f.x,r:1.05,delay:.34+i*.36,life:.22,tall:1,aim:1,d:11,kx:2,ky:i<2?3:12}));
  else if(A.y==='aka'){shot(A,'bur',{own:s,r:3.3,life:.45,d:22,kx:11,ky:8});s.hp=Math.min(HP,s.hp+16);ev('heal',{i:s.i,n:16})}
  else if(A.y==='kasu')shot(A,'bur',{own:s,r:3.7,life:.5,d:20,kx:13,ky:8});
  else n.forEach(i=>shot(A,A.y==='ao'?'pit':'crd',{x,y:y+.4,vx:(i-1)*5,vy:7-Math.abs(i-1)*2,r:.7,delay:.02+i*.16,life:1.5,home:A.y?13:10,d:A.y==='ino'?11:A.y==='ao'?7:6,kx:i<2?2:9,ky:i<2?2.5:9,ice:A.y==='ao'&&i===2?1.4:0}))}
 function broke(l,A,w){/* serangan l dipatahkan */l.atk=null;D.shots=D.shots.filter(q=>q.A!==A);l.vx=-l.dir*4;set(l,'stun',.75);l.inv=0;ev('break',{A,by:w})}
 function clash(a,b){const A=S[a.by],B=S[b.by],w=wins(a,b);if(!w){[[A,a],[B,b]].forEach(([s,q])=>{D.shots=D.shots.filter(z=>z.A!==q);if(s.atk===q){s.atk=null;s.vx=-s.dir*7;s.vy=4;set(s,'stun',.32)}});ev('clash',{A:a,B:b});return 0}
  const L=w>0?B:A,l=w>0?b:a,W=w>0?a:b;W.ctr=1;if(L.atk===l)broke(L,l,W.by);else{D.shots=D.shots.filter(q=>q.A!==l);ev('break',{A:l,by:W.by,far:1})}return w}
 function hurt(f,q){const A=q.A,s=S[q.by],d=Math.round(q.d*(A.ctr?1.25:1)),side=q.k==='das'||q.vx?Math.sign(q.vx||A.dir):Math.sign(f.x-(q.own?q.own.x:q.x))||A.dir;f.hp=Math.max(0,f.hp-d);f.atk=null;f.vx=side*q.kx;f.vy=q.ky;f.gr=false;const T=q.ice||.26+q.ky*.018;set(f,'stun',T);f.ice=q.ice?D.t+T:0;f.inv=T+.35;f.invA=A;
  if(!A.j&&!A.got){A.got=1;s.stock.push(A.id);if(s.stock.length>3)s.stock.shift()}ev('hit',{q,A,to:f.i,d});if(f.hp<=0)end(s.i)}
 function end(w){D.over={w};D.shots=[];ev('over',{w})}
 const can=s=>s.st==='idle',buf=(s,k)=>{if(s.buf[k]!=null&&D.t-s.buf[k]<.16){s.buf[k]=null;return true}return false};
 function act(s){if(s.rel>0||!s.deck.length)s.buf.atk=null;if(!can(s))return;
  if(s.buf.roll!=null&&s.cd<=0&&buf(s,'roll')){s.dir=s.rd;set(s,'roll',.34);s.inv=.3;s.invA=null;s.cd=.75;s.vx=s.rd*12;ev('roll',{i:s.i});return}
  if(s.stock.length===3&&buf(s,'jur'))return jurusGo(s);
  if(buf(s,'atk'))return launch(s);
  if((s.gr||s.jn<2)&&buf(s,'jump')){s.vy=s.gr?JUMP:JUMP*.88;s.jn=s.gr?1:2;s.gr=false;ev('jump',{i:s.i,n:s.jn})}}
 function phys(s,dt){const ix=can(s)?s.in.x:0,A=s.atk;
  if(can(s)){if(Math.abs(ix)>.15)s.dir=Math.sign(ix);const v=ix*RUN,k=(s.gr?16:8)*dt;s.vx+=(v-s.vx)*Math.min(1,k)}
  else if(s.st==='atk'){if(A.k==='A'&&s.t>=A.w&&s.t<A.w+A.a){s.vx=A.dir*14.5*(A.hitd?.25:1);s.vy=0}else s.vx*=Math.exp(-dt*(s.gr?9:3))}
  else if(s.st==='roll')s.vx=s.dir*12*(1-s.t/s.dur*.55);else s.vx*=Math.exp(-dt*(s.gr?6:1.2));
  if(!(s.st==='atk'&&(A.k==='A'&&s.t>=A.w&&s.t<A.w+A.a||A.j)))s.vy-=GRAV*dt;else if(A.j){s.vy=0}
  if(s.gr&&s.in.down&&s.y>0&&can(s)){s.drop=.22;s.gr=false}s.drop-=dt;
  const y0=s.y;s.x=clp(s.x+s.vx*dt,-EDGE,EDGE);s.y+=s.vy*dt;const g0=s.gr;s.gr=false;
  if(s.vy<=0){if(s.drop<=0)for(const p of PLAT)if(y0>=p[2]-.02&&s.y<=p[2]&&s.x>p[0]-.25&&s.x<p[1]+.25){s.y=p[2];s.gr=true}if(s.y<=0){s.y=0;s.gr=true}if(s.gr){if(!g0&&s.vy<-3)ev('land',{i:s.i,v:-s.vy});s.vy=0;s.jn=0}}
  if(!s.gr&&!s.jn)s.jn=1}
 const touch=(q,f)=>{const cx=f.x,cy=f.y+BH/2,x=q.own?q.own.x:q.x,y=q.own?q.own.y+.85:q.y;if(q.tall)return Math.abs(cx-x)<q.r+BW*.6;const dx=Math.max(0,Math.abs(cx-x)-BW*.6),dy=Math.max(0,Math.abs(cy-y)-BH*.36);return dx*dx+dy*dy<q.r*q.r};
 function shots(dt){for(const q of D.shots.slice()){if(D.over||!D.shots.includes(q))continue;q.t+=dt;const f=S[1-q.by],on=q.t>=q.delay;
   if(q.aim&&q.t<q.delay-.26)q.x+=(f.x-q.x)*Math.min(1,dt*9);if(!on)continue;
   if(q.home){const dx=f.x-q.x,dy=f.y+.85-q.y,l=Math.hypot(dx,dy)||1,k=1-Math.exp(-dt*7);q.vx+=(dx/l*q.home-q.vx)*k;q.vy+=(dy/l*q.home-q.vy)*k}
   q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.t>q.delay+q.life||q.hit){D.shots=D.shots.filter(z=>z!==q);continue}
   /* serangan bertemu serangan di udara */
   if(q.vx&&!q.A.j){const z=D.shots.find(z=>z.by!==q.by&&!z.own&&!z.tall&&z.t>=z.delay&&Math.hypot(z.x-q.x,z.y-q.y)<z.r+q.r);if(z&&clash(q.A,z.A)<=0)continue}
   if(f.inv>0&&f.invA!==q.A||!touch(q,f))continue;
   const F=live(f);if(F&&!q.A.hitF){if(clash(q.A,F)<=0)continue;q.A.hitF=1}
   q.hit=1;if(q.k==='das')q.A.hitd=1;hurt(f,q);if(D.over)return}}
 /* bot: memilih jarak menurut kartu, menghindar atau mematahkan, naik pijakan mengejar lawan */
 function bot(s,dt){const a=s.ai,f=S[1-s.i],dx=f.x-s.x,ad=Math.abs(dx),dy=f.y-s.y,F=live(f),c=s.deck[0],k=c==null?'':typ(c);s.in.x=a.mx;s.in.down=false;if(!can(s))return;
  const threat=F||D.shots.find(q=>q.by===f.i&&Math.abs(q.x-s.x)<5);
  if(threat&&threat!==a.seen){a.seen=threat;if(r()<a.react){const A=threat.A||threat;if(c!=null&&!s.rel&&ad<3&&wins({val:val(c),t0:D.t},A)>0&&r()<a.smart){s.dir=Math.sign(dx)||1;a.mx=s.in.x=0;D.attack(s.i);return}if(s.cd<=0&&r()<.6){D.roll(s.i,r()<.5?-Math.sign(dx)||1:Math.sign(dx)||1);return}D.jump(s.i)}}
  a.next-=dt;if(a.next>0)return;a.next=R(...a.think);
  const want={A:3.2,R:5,B:4.2,C:1.4}[k]||5,inR=k==='A'?ad<4.4&&Math.abs(dy)<1.3:k==='R'?ad<6.5&&Math.abs(dy)<1.1:k==='B'?ad<6:ad<2.1&&Math.abs(dy)<1.7;
  if(s.stock.length===3&&ad<(['aka','kasu'].includes(yakuOf(s.stock))?3:7)&&r()<.35+a.smart*.4){D.jurus(s.i);return}
  if(!s.rel&&c!=null&&inR&&f.inv<.1&&r()<a.atk){s.dir=Math.sign(dx)||1;a.mx=s.in.x=0;D.attack(s.i);return}
  if(!s.rel&&!inR&&r()<a.smart*.25)next(s.i);
  const gap=ad-want*(s.rel>0?1.6:.75);a.mx=Math.abs(gap)<.5?0:clp(Math.sign(dx)*Math.sign(gap),-1,1)*(r()<.9?1:-1);if(Math.abs(s.x)>EDGE-.6&&Math.sign(a.mx)===Math.sign(s.x))a.mx=-a.mx;s.in.x=a.mx;
  if(dy>1.2&&ad<4.5&&r()<.6||r()<.07)D.jump(s.i);if(!s.gr&&s.vy<2&&dy>.8&&r()<.7)D.jump(s.i);if(dy<-1.2&&s.y>0&&r()<.5)s.in.down=true}
 function step(dt){if(D.over){for(const s of S){s.in.x=0;s.in.down=false;if(s.st!=='stun'||s.i===D.over.w)set(s,'end');phys(s,dt)}return}
  if(D.frz>0){D.frz-=dt;return}D.t+=dt;/* urutan bergantian supaya tidak ada yang diuntungkan */
  for(const s of(D.n=(D.n||0)+1)%2?S:[S[1],S[0]]){s.t+=dt;s.inv-=dt;s.cd-=dt;if(s.rel>0){s.rel-=dt;if(s.rel<=0){s.rel=0;s.deck=shuf(s.used,r);s.used=[];ev('ready',{i:s.i})}}
   if(s.st==='atk'){const A=s.atk;if(!A.f&&s.t>=A.w){A.f=1;A.j?fireJ(s,A):fire(s,A)}}
   if(s.st!=='idle'&&s.t>=s.dur){s.atk=null;set(s,'idle')}
   if(s.ai)bot(s,dt);act(s);phys(s,dt)}
  /* badan tidak saling menembus */{const[a,b]=S,dx=b.x-a.x;if(Math.abs(a.y-b.y)<1.2&&Math.abs(dx)<1.15&&a.st!=='roll'&&b.st!=='roll'){const q=(1.15-Math.abs(dx))*.5*Math.min(1,dt*14)*(dx<0?-1:1);a.x=clp(a.x-q,-EDGE,EDGE);b.x=clp(b.x+q,-EDGE,EDGE)}}
  shots(dt);if(D.t>=LIMIT&&!D.over)end(S[0].hp===S[1].hp?-1:S[0].hp>S[1].hp?0:1)}
 return D}
const TPX=G.HPO_TP={duel,val,typ,yakuOf,YAKU,GAYA,LV,HP,LIMIT,PLAT,EDGE};
if(typeof document==='undefined')return;

/* ================= TAMPILAN ================= */
const CSS=`#tp{position:fixed;inset:0;z-index:70;background:#160a1c;color:#fbf0dc;font:15px/1.35 "Zen Kaku Gothic New",system-ui,sans-serif;display:flex;flex-direction:column;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:none;-webkit-tap-highlight-color:transparent}
#tp button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
#tp .st{position:relative;flex:1;min-height:0;overflow:hidden}#tp canvas.l{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}#tp .pt{position:absolute;inset:0;pointer-events:none}
#tp .hud{position:absolute;z-index:900;left:0;right:0;top:0;padding:calc(8px + env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) 0 max(10px,env(safe-area-inset-left));display:grid;grid-template-columns:1fr 44px 1fr;gap:8px;align-items:start;pointer-events:none}
#tp .tph b{display:flex;justify-content:space-between;font:800 17px/1.2 "Shippori Mincho B1",serif;text-shadow:0 1px 3px #000}#tp .tph.r b{flex-direction:row-reverse}
#tp .tpb{position:relative;height:14px;margin-top:3px;border-radius:3px;background:#0009;box-shadow:0 0 0 1.5px #e9b84c;overflow:hidden}#tp .tpb i{position:absolute;inset:0;width:auto;height:auto;transform-origin:left}#tp .tph.r .tpb i{transform-origin:right}#tp .tpb .g{background:#fff3d0;transition:transform .5s .35s}#tp .tpb .v{background:linear-gradient(#8fe0ff,#2f8fd0)}#tp .tph.r .tpb .v{background:linear-gradient(#ffc06a,#e0561d)}
#tp .x{pointer-events:auto;width:44px;height:44px;border-radius:50%;border:1.5px solid #e9b84c;background:#2a0f16d9;font-size:15px;padding:0}
#tp .ti{position:absolute;z-index:850;left:0;right:0;top:max(62px,9%);text-align:center;pointer-events:none;font-family:"Shippori Mincho B1",serif;font-weight:800;opacity:0}#tp .ti b{display:block;font-size:clamp(52px,17vw,88px);line-height:1;color:#fff6dc;text-shadow:0 0 18px var(--c,#ffb93c),0 3px 0 #0008}#tp .ti span{font-size:20px;text-shadow:0 1px 4px #000}
#tp .pn{position:relative;z-index:10;height:calc(238px + env(safe-area-inset-bottom));background:linear-gradient(#4a1016,#240810);border-top:2px solid #e9b84c;touch-action:none}
#tp .js{position:absolute;left:0;top:0;bottom:0;width:48%;touch-action:none}#tp .jb{position:absolute;left:calc(22px + env(safe-area-inset-left));bottom:calc(34px + env(safe-area-inset-bottom));width:136px;height:136px;border-radius:50%;background:#0005;border:2px solid #e9b84c88;pointer-events:none}#tp .jb::before{content:"◀　　　　▶";position:absolute;inset:0;display:grid;place-items:center;color:#e9b84c88;font-size:13px;white-space:nowrap}#tp .jk{position:absolute;left:50%;top:50%;width:62px;height:62px;margin:-31px;border-radius:50%;background:radial-gradient(circle at 40% 32%,#fff0c4,#e9b84c 55%,#a86f1c);box-shadow:0 4px 10px #0008}
/* seperti Mobile Legends: Serang besar di pojok, tiga tombol melingkarinya */
#tp .bt{position:absolute;right:env(safe-area-inset-right);bottom:env(safe-area-inset-bottom);width:210px;height:236px;pointer-events:none}#tp .bt button{position:absolute;border-radius:50%;padding:0;border:2.5px solid #e9b84c;background:#2a0f16;pointer-events:auto;touch-action:none;overflow:hidden;box-shadow:0 4px 10px #0008;font-weight:800;font-size:12px;line-height:1.1}#tp .bt button.dn{transform:scale(.92);filter:brightness(1.35)}
#tp .b1{width:98px;height:98px;right:12px;bottom:16px;border-width:3.5px!important}#tp .b2{width:64px;height:64px;right:128px;bottom:14px}#tp .b3{width:64px;height:64px;right:108px;bottom:92px}#tp .b4{width:70px;height:70px;right:26px;bottom:134px}
#tp .b1 img{position:absolute;left:50%;top:50%;width:104%;transform:translate(-50%,-50%);pointer-events:none}#tp .b1 span{position:absolute;inset:0;display:grid;place-items:center;font:800 44px/1 system-ui;color:#fff;-webkit-text-stroke:7px #1c0a10;paint-order:stroke fill}#tp .b1.up{border-color:#fff3a8;box-shadow:0 0 0 4px #ffd34d,0 0 26px #ffbf2e}#tp .b1.no{filter:grayscale(1) brightness(.6)}
#tp .b1 u{position:absolute;inset:0;border-radius:50%;background:conic-gradient(#ffd34d var(--p,0%),#0009 0)}#tp .b2 svg,#tp .b3 svg{width:30px;height:30px;display:block;margin:0 auto 1px}
#tp .b4 em{display:flex;gap:4px;justify-content:center;font-style:normal;margin-bottom:3px}#tp .b4 em i{width:11px;height:11px;border-radius:50%;border:1.5px solid #e9b84c;background:#0006}#tp .b4 em i.f{background:#ffd34d}#tp .b4.on{background:radial-gradient(#fff0b0,#f0a020);color:#3a1405;border-color:#fff;animation:tpj .5s infinite alternate}#tp .b4.on b{font:800 19px/1 "Shippori Mincho B1",serif}@keyframes tpj{to{box-shadow:0 0 26px #ffcf5c}}
#tp .ov{position:absolute;inset:0;z-index:1000;background:#12060ccc;display:grid;place-items:center;padding:16px;overflow:auto;touch-action:pan-y}#tp .bx{width:min(100%,400px);background:#4a1016;border:2px solid #e9b84c;border-radius:16px;padding:18px}
#tp .bx h2{margin:0 0 12px;font-size:26px;line-height:1.2;text-align:center}#tp .bx ul{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:9px}#tp .bx li{display:grid;grid-template-columns:92px 1fr;gap:12px;align-items:center}#tp .bx li b{color:#ffe7a8;text-align:right}
#tp .sg{display:flex;gap:6px;margin:0 0 12px}#tp .sg button{flex:1;min-height:44px;border-radius:10px;border:1.5px solid #e9b84c88;background:#2a0a10}#tp .sg button.on{background:#e9b84c;color:#2a1206;font-weight:700}
#tp .go{width:100%;min-height:52px;border-radius:12px;border:0;background:linear-gradient(#ffe08a,#e39a22);color:#3a1405!important;font-weight:800!important;font-size:18px!important}#tp .gh{width:100%;min-height:46px;margin-top:8px;border-radius:12px;border:1.5px solid #e9b84c;background:none}#tp .bx p{margin:0 0 12px;text-align:center}
@media(min-aspect-ratio:1/1){#tp .pn{position:absolute;left:0;right:0;bottom:0;background:none;border:0;pointer-events:none}#tp .js{pointer-events:auto}#tp .ti{top:12%}}`;
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,R=(a,b)=>a+Math.random()*(b-a);
const LVN={mudah:'Mudah',normal:'Normal',sulit:'Sulit'};let cur=null;
/* o: pet = HPO_PET, snd = HPO_SND, done() saat ditutup */
function open(o={}){if(cur)cur.close();if(!document.getElementById('tpcss')){const s=document.createElement('style');s.id='tpcss';s.textContent=CSS;document.head.appendChild(s)}
 const PETS=['yuki','mikan'],COL=[['#9fe4ff','#4aa8ea','#e9fbff'],['#ffb45a','#f0641e','#fff0c8']],snd=(n,a)=>{try{o.snd&&(a!==undefined?o.snd.playArg(n,a):o.snd.play(n))}catch(e){}},vib=p=>{try{o.snd&&o.snd.vib&&o.snd.vib(p)}catch(e){}};
 const el=document.createElement('div');el.id='tp';el.setAttribute('translate','no');el.setAttribute('role','dialog');el.setAttribute('aria-label','Tarung Pet');
 const hp=(i,c)=>`<div class="tph ${c}"><b><span>${GAYA[PETS[i]].n}</span></b><div class="tpb"><i class="g"></i><i class="v"></i></div></div>`;
 el.innerHTML=`<div class="st"><canvas class="l" style="z-index:0"></canvas><div class="pt" style="z-index:2"></div><canvas class="l" style="z-index:3"></canvas><div class="hud">${hp(0,'')}<button class="x" aria-label="Jeda">❚❚</button>${hp(1,'r')}</div><div class="ti"><b></b><span></span></div></div>
 <div class="pn"><div class="js"><div class="jb"><div class="jk"></div></div></div><div class="bt"><button class="b1" data-k="atk" aria-label="Serang"><img alt="" draggable="false"><u hidden></u><span></span></button><button class="b2" data-k="jump"><svg viewBox="0 0 24 24" fill="none" stroke="#ffe7a8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l7-7 7 7M5 20l7-7 7 7"/></svg>Lompat</button><button class="b3" data-k="next"><svg viewBox="0 0 24 24" fill="none" stroke="#ffe7a8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h14l-4-4M20 15H6l4 4"/></svg>Ganti</button><button class="b4" data-k="jur"></button></div></div>`;
 document.body.appendChild(el);const of=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';
 const $=s=>el.querySelector(s),st=$('.st'),[cB,cX]=el.querySelectorAll('canvas'),B=cB.getContext('2d'),X=cX.getContext('2d'),pt=$('.pt'),ti=$('.ti'),b1=$('.b1'),b4=$('.b4'),jb=$('.jb'),jk=$('.jk');
 let W=0,H=0,dpr=1,K=40,cx=0,GY=0,SZ=130,sky=null,stage=null,SK=1,D=null,lv='normal',dead=false,paused=true,raf=0,last=0,T=0,stop=0,slow=1,slowT=0,shake=0,flash=0,dim=0,FX=[],P=[null,null],loadN=0,endT=0,acc=0;
 try{lv=LV[localStorage.getItem('hpo-tp-lv')]?localStorage.getItem('hpo-tp-lv'):'normal'}catch(e){}
 const IM={},img=id=>{if(!IM[id]){const i=IM[id]=new Image();i.src=`cards/${id}.webp`}return IM[id]};DECK.forEach(img);
 const V=[0,1].map(()=>({yaw:0,rot:0,sq:1,sqv:0,run:0,trail:[]}));
 const sc=(x,y)=>[W/2+(x-cx)*K,GY-y*K];
 /* ---------- latar: langit (tetap), bukit (paralaks), panggung kuil (dunia) ---------- */
 const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*dpr));c.height=Math.max(1,Math.round(h*dpr));const g=c.getContext('2d');g.scale(dpr,dpr);return[c,g]};
 const HW=22,SW=19,SH=11,SB=3.2;let hills=null;
 function size(){const r=st.getBoundingClientRect();W=r.width;H=r.height;if(!W||!H)return;dpr=Math.min(2,devicePixelRatio||1);[cB,cX].forEach(c=>{c.width=W*dpr;c.height=H*dpr;c.getContext('2d').setTransform(dpr,0,0,dpr,0,0)});GY=W>H?H*.7:H*.74;build()}
 const kmax=()=>Math.min(W/7.4,H/8),kmin=()=>Math.min(W/11.4,H/8);
 function build(){const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(77);let c,g;
  [sky,c]=mk(W,H);g=c.createLinearGradient(0,0,0,GY);g.addColorStop(0,'#170f36');g.addColorStop(.45,'#5a1f4a');g.addColorStop(.8,'#b8443c');g.addColorStop(1,'#f0935a');c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<60;i++){c.globalAlpha=.25+rnd()*.6;c.fillStyle='#fff2cf';c.beginPath();c.arc(rnd()*W,rnd()*GY*.55,.5+rnd(),0,7);c.fill()}c.globalAlpha=1;
  const mr=Math.min(W*.27,GY*.3),mx=W*.5,my=GY*.5;g=c.createRadialGradient(mx,my,mr*.8,mx,my,mr*2.1);g.addColorStop(0,'#ffdf9a77');g.addColorStop(1,'#ffdf9a00');c.fillStyle=g;c.fillRect(0,0,W,H);g=c.createLinearGradient(0,my-mr,0,my+mr);g.addColorStop(0,'#fff8e0');g.addColorStop(1,'#ffcf7a');c.fillStyle=g;c.beginPath();c.arc(mx,my,mr,0,7);c.fill();c.fillStyle='#e58a5a66';for(const[k,l]of[[-.5,1.5],[.05,1.9],[.55,1.3]]){c.beginPath();c.ellipse(mx+k*mr,my+k*mr*.9,mr*l*.6,mr*.055,0,0,7);c.fill()}
  /* bukit susuki, digambar lebih lebar dari layar */
  const u=GY/10,hw=W*1.5;[hills,c]=mk(hw,H);[['#5b1f45',1.9,1.1],['#351130',1.1,2],['#1c0919',.55,3]].forEach(([k,h,f],n)=>{const y=x=>GY-h*u-Math.sin(x/hw*3.1*f+n*1.9)*u*.55;c.fillStyle=k;c.beginPath();c.moveTo(0,H);for(let x=0;x<=hw;x+=6)c.lineTo(x,y(x));c.lineTo(hw,H);c.fill();c.strokeStyle=k;for(let i=0;i<hw/(n?9:20);i++){const x=rnd()*hw,h=u*(.4+.6*rnd())*(1+n*.25),l=(rnd()-.35)*h*.7,yy=y(x);c.lineWidth=1.1+n*.4;c.beginPath();c.moveTo(x,yy+4);c.quadraticCurveTo(x+l*.2,yy-h*.7,x+l,yy-h);c.stroke();if(n){c.lineWidth=3;c.beginPath();c.moveTo(x+l*.75,yy-h*.86);c.lineTo(x+l,yy-h);c.stroke()}}});
  /* panggung dalam satuan dunia, SK piksel per satuan */
  SK=kmax();[stage,c]=mk(SW*SK,SH*SK);c.scale(SK,SK);c.translate(SW/2,SH-SB);const rr=(x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r)};
  /* gerbang torii di belakang */
  const red=c.createLinearGradient(0,-6,0,0);red.addColorStop(0,'#a3262b');red.addColorStop(1,'#5c1219');c.fillStyle=red;for(const s of[-1,1]){c.beginPath();c.moveTo(s*2.35-.2,-6.3);c.lineTo(s*2.35+.2,-6.3);c.lineTo(s*2.6+.26,0);c.lineTo(s*2.6-.26,0);c.fill()}c.fillRect(-3.1,-5.5,6.2,.34);c.fillRect(-.16,-6.3,.32,.9);c.beginPath();c.moveTo(-4,-7.25);c.quadraticCurveTo(0,-6.6,4,-7.25);c.lineTo(3.75,-6.45);c.quadraticCurveTo(0,-6.05,-3.75,-6.45);c.fill();c.fillStyle='#1d0a14';c.beginPath();c.moveTo(-4.15,-7.45);c.quadraticCurveTo(0,-6.78,4.15,-7.45);c.lineTo(4,-7.18);c.quadraticCurveTo(0,-6.55,-4,-7.18);c.fill();
  /* lentera */
  for(const s of[-6.2,6.2]){c.fillStyle='#2a0f16';c.fillRect(s-.07,-3.2,.14,3.2);const q=c.createRadialGradient(s,-3.1,.1,s,-3.1,1.7);q.addColorStop(0,'#ffc86a99');q.addColorStop(1,'#ffc86a00');c.fillStyle=q;c.fillRect(s-1.8,-4.9,3.6,3.6);c.fillStyle='#ffdf9c';c.beginPath();c.ellipse(s,-3.1,.36,.5,0,0,7);c.fill();c.fillStyle='#b3262b';c.fillRect(s-.24,-3.66,.48,.13);c.fillRect(s-.24,-2.68,.48,.13)}
  /* lantai pernis: bidang atas agak terlihat, tepi emas, tiang */
  let q=c.createLinearGradient(0,-.32,0,.34);q.addColorStop(0,'#7e1c20');q.addColorStop(1,'#cf4038');c.fillStyle=q;c.beginPath();c.moveTo(-6.7,-.32);c.lineTo(6.7,-.32);c.lineTo(7.1,.34);c.lineTo(-7.1,.34);c.fill();c.strokeStyle='#5c1219';c.lineWidth=.03;for(let x=-6;x<=6;x+=1){c.beginPath();c.moveTo(x*1.02,-.32);c.lineTo(x*1.08,.34);c.stroke()}c.fillStyle='#e9b84c';c.fillRect(-7.1,.34,14.2,.1);c.fillStyle='#5c1219';c.fillRect(-7.1,.44,14.2,.5);c.fillStyle='#e9b84c';for(let x=-6.4;x<=6.5;x+=1.6){for(let k=0;k<5;k++){const a=k/5*6.283-1.57;c.beginPath();c.ellipse(x+Math.cos(a)*.11,.69+Math.sin(a)*.11,.085,.06,a,0,7);c.fill()}}c.fillStyle='#e9b84c';c.fillRect(-7.1,.94,14.2,.05);c.fillStyle='#2a0b12';c.fillRect(-SW/2,.99,SW,SB);c.fillStyle='#47121a';for(let x=-6.4;x<=6.5;x+=2.56)c.fillRect(x-.22,.99,.44,SB);
  /* pijakan: papan kayu bergantung awan emas */
  for(const[a,b,y]of PLAT){const w=b-a,m=(a+b)/2;c.fillStyle='#0004';c.beginPath();c.ellipse(m,-y+.75,w*.42,.12,0,0,7);c.fill();q=c.createLinearGradient(0,-y+.1,0,-y+.75);q.addColorStop(0,'#f0c766');q.addColorStop(1,'#b87a24');c.fillStyle=q;c.beginPath();for(const[dx,rx,ry]of[[-.36,.7,.24],[-.12,.8,.34],[.14,.85,.3],[.37,.65,.22]]){c.moveTo(m+dx*w+rx,-y+.34);c.ellipse(m+dx*w,-y+.34,rx,ry,0,0,7)}c.fill();q=c.createLinearGradient(0,-y-.16,0,-y+.14);q.addColorStop(0,'#8f2226');q.addColorStop(1,'#d14a3e');c.fillStyle=q;c.beginPath();c.moveTo(a+.12,-y-.16);c.lineTo(b-.12,-y-.16);c.lineTo(b,-y+.14);c.lineTo(a,-y+.14);c.fill();c.fillStyle='#e9b84c';c.fillRect(a,-y+.14,w,.07);c.fillStyle='#5c1219';c.fillRect(a,-y+.21,w,.12)}}
 function drawBg(){B.clearRect(0,0,W,H);B.drawImage(sky,0,0,W,H);const hw=W*1.5;B.drawImage(hills,-W*.25-cx*K*.22,0,hw,H);const z=K/SK,p=sc(-SW/2,SH-SB);B.drawImage(stage,p[0],p[1],SW*K,SH*K);const yb=GY+SB*K;if(yb<H){B.fillStyle='#2a0b12';B.fillRect(0,yb-1,W,H-yb+2)}
  if(dim>.01){B.fillStyle=`rgba(10,3,16,${dim*.66})`;B.fillRect(0,0,W,H)}if(!D)return;
  /* bayangan di lantai/pijakan di bawah pet */
  D.S.forEach(s=>{let y=0;for(const q of PLAT)if(s.x>q[0]-.2&&s.x<q[1]+.2&&s.y>=q[2]-.05)y=Math.max(y,q[2]);const p=sc(s.x,y),k=1-cl((s.y-y)/6)*.6;B.fillStyle=`rgba(20,2,8,${.42*k})`;B.beginPath();B.ellipse(p[0],p[1]+K*.02,K*.72*k,K*.13*k,0,0,7);B.fill();
   if(s.atk&&s.atk.k==='B'&&!s.atk.f)tele(s.atk.tx,.95,s.t/s.atk.w,COL[s.i])});
  for(const q of D.shots)if(q.k==='pil'&&q.t<q.delay&&q.t>q.delay-.34)tele(q.x,q.r,1-(q.delay-q.t)/.34,COL[q.by])}
 /* tanda di lantai sebelum cahaya jatuh, supaya bisa dihindari */
 const tele=(x,r,u,c)=>{const p=sc(x,0);B.save();B.globalAlpha=.35+.6*u;B.fillStyle=c[1];B.beginPath();B.ellipse(p[0],p[1],r*K*u,r*K*.2*u,0,0,7);B.fill();B.strokeStyle=c[2];B.lineWidth=2;B.beginPath();B.ellipse(p[0],p[1],r*K,r*K*.2,0,0,7);B.stroke();B.globalAlpha=.16*u;B.fillStyle=c[0];B.fillRect(p[0]-r*K*.5,0,r*K,p[1]);B.restore()};
 /* ---------- partikel (satuan dunia) ---------- */
 const add=(k,p)=>{if(FX.length<240)FX.push({k,t:0,l:.6,vx:0,vy:0,g:0,s:.1,r:R(0,6),...p})};
 const burst=(x,y,n,c,v=5)=>{for(let i=0;i<n;i++){const a=R(0,6.28),q=R(.3,1)*v;add(i%3?'petal':'spark',{x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q+1.4,g:-9,l:R(.35,.8),s:R(.08,.19),c:c[i%c.length]})}};
 const ring=(x,y,c,s=1.8,l=.35)=>add('ring',{x,y,c,s,l}),word=(x,y,v,c,s=26,l=.8)=>add('word',{x,y,v,c,s,l,vy:1.1}),dust=(x,y,n)=>{for(let i=0;i<n;i++)add('puff',{x:x+R(-.4,.4),y:y+.08,vx:R(-2.4,2.4),vy:R(.3,1.3),l:R(.25,.5),s:R(.1,.24),c:'#ffe3cf'})};
 const petal=(x,y,s,a,c,q=1)=>{X.save();X.translate(x,y);X.rotate(a);X.scale(1,q);X.fillStyle=c;X.beginPath();X.moveTo(0,-s);X.quadraticCurveTo(s,-s*.2,s*.25,s);X.lineTo(0,s*.7);X.lineTo(-s*.25,s);X.quadraticCurveTo(-s,-s*.2,0,-s);X.fill();X.restore()};
 function drawFx(dt){for(const p of FX){p.t+=dt;const u=p.t/p.l;if(u>=1)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;const[x,y]=sc(p.x,p.y),s=p.s*K;X.globalAlpha=Math.min(1,(1-u)*2.2);
   if(p.k==='petal')petal(x,y,s,p.r+p.t*7,p.c,.55+.4*Math.sin(p.t*9+p.r));
   else if(p.k==='spark'){X.strokeStyle=p.c;X.lineWidth=2.5;X.lineCap='round';X.beginPath();X.moveTo(x,y);X.lineTo(x-p.vx*K*.05,y+p.vy*K*.05);X.stroke()}
   else if(p.k==='ring'){X.strokeStyle=p.c;X.lineWidth=8*(1-u);X.beginPath();X.arc(x,y,s*(1-Math.pow(1-u,3)),0,7);X.stroke()}
   else if(p.k==='puff'){X.globalAlpha*=.6;X.fillStyle=p.c;X.beginPath();X.arc(x,y,s*(1+u),0,7);X.fill()}
   else if(p.k==='word'){const z=u<.12?mix(1.8,1,u/.12):1;X.save();X.translate(cl(x,54,W-54),Math.max(90,y));X.scale(z,z);X.font=`800 ${p.s}px "Shippori Mincho B1",serif`;X.textAlign='center';X.lineWidth=6;X.lineJoin='round';X.strokeStyle='#1c0a10';X.strokeText(p.v,0,0);X.fillStyle=p.c;X.fillText(p.v,0,0);X.restore()}
   else if(p.k==='half'){X.save();X.translate(x,y);X.rotate(p.d*(.1+p.t*4));const w=s,h=w/.62;X.beginPath();const S=p.d;X.moveTo(S*w/2,-h/2);X.lineTo(w*.2,-h/2);X.lineTo(-w*.05,0);X.lineTo(w*.1,h/2);X.lineTo(S*w/2,h/2);X.clip();X.drawImage(img(p.id),-w/2,-h/2,w,h);X.restore()}
   X.globalAlpha=1}FX=FX.filter(p=>p.t<p.l)}
 const card=(id,x,y,w,rot,glow)=>{const im=img(id),h=w/.62;X.save();X.translate(x,y);X.rotate(rot);X.shadowColor=glow;X.shadowBlur=14;X.fillStyle='#1c1014';X.fillRect(-w/2-1.5,-h/2-1.5,w+3,h+3);X.shadowBlur=0;if(im.complete&&im.naturalWidth)X.drawImage(im,-w/2,-h/2,w,h);X.restore()};
 const beam=(x,r,u,c)=>{const p=sc(x,0),w=r*K*1.15*(u<.25?u*4:1-Math.max(0,u-.7)*2.2),g=X.createLinearGradient(p[0]-w,0,p[0]+w,0);g.addColorStop(0,c[1]+'00');g.addColorStop(.28,c[0]+'bb');g.addColorStop(.5,'#fffef4');g.addColorStop(.72,c[0]+'bb');g.addColorStop(1,c[1]+'00');X.save();X.globalCompositeOperation='lighter';X.fillStyle=g;X.fillRect(p[0]-w,0,w*2,p[1]);X.beginPath();X.ellipse(p[0],p[1],w,w*.2,0,0,3.1416);X.fill();X.restore()};
 function drawShots(){for(const q of D.shots){const c=COL[q.by],A=q.A;if(q.t<q.delay&&q.k!=='crd'&&q.k!=='pit')continue;const x=q.own?q.own.x:q.x,y=q.own?q.own.y+.85:q.y,[px,py]=sc(x,y),u=cl((q.t-q.delay)/q.life);
   if(q.k==='das'){const d=A.dir;X.save();X.globalCompositeOperation='lighter';for(let i=0;i<4;i++){const l=K*(1.5+i*.65),g=X.createLinearGradient(px-d*l,0,px+d*K*.9,0);g.addColorStop(0,c[1]+'00');g.addColorStop(1,(i%2?c[2]:c[1])+'99');X.fillStyle=g;X.beginPath();X.moveTo(px+d*K*(1.05-i*.1),py);X.quadraticCurveTo(px,py-K*(.95-i*.17),px-d*l,py+(i-1.5)*K*.24);X.quadraticCurveTo(px,py+K*(.95-i*.17),px+d*K*(1.05-i*.1),py);X.fill()}X.restore();if(Math.random()<.8)add('petal',{x:x-d*.6,y:y+R(-.5,.5),vx:-d*R(1,3),l:.35,s:.12,c:c[0]})}
   else if(q.k==='pit'){const blue=A.j?A.y==='ao':TB.includes(A.id),k0=blue?'#3f6fe0':'#e8393a',k1=blue?'#cfe0ff':'#ffd9c4',l=Math.hypot(q.vx,q.vy)||1,dx=q.vx/l,dy=-q.vy/l;X.lineCap='round';for(let k=0;k<2;k++){X.strokeStyle=k?k1:k0;X.lineWidth=K*(k?.07:.36);X.beginPath();for(let i=0;i<=12;i++){const s=i*K*.17,w=Math.sin(i*.8-T*26)*K*.17*Math.min(1,i/3);const X0=px-dx*s-dy*w,Y0=py-dy*s+dx*w;i?X.lineTo(X0,Y0):X.moveTo(X0,Y0)}X.stroke()}}
   else if(q.k==='pil')beam(q.x,q.r,u,A.y==='sanko'?['#ffe9a0','#ffb52e','#fff']:c);
   else if(q.k==='bur'){const n=A.j?34:14,cc=A.y==='aka'?['#e8393a','#ffb0a0','#fff']:['#f6b7d0','#fff0f4',c[0]],e=1-Math.pow(1-u,2.4);for(let i=0;i<n;i++){const a=i*2.4+u*5,r=q.r*e*(.45+.55*((i*7)%10)/10)*K;petal(px+Math.cos(a)*r,py+Math.sin(a)*r*.85,K*(.16+.1*(i%3))*(1.2-u*.7),a*2,cc[i%3])}X.strokeStyle=cc[1];X.globalAlpha=1-u;X.lineWidth=6;X.beginPath();X.arc(px,py,q.r*K*e,0,7);X.stroke();X.globalAlpha=1}
   else if(q.k==='crd'){const i=A.n=(A.n||0)+1;card(A.cards[Math.round(q.delay/.16)%3],px,py,K*.85,q.t*16,c[1]);if(Math.random()<.5)add('spark',{x,y,vx:-q.vx*.2,vy:-q.vy*.2,l:.3,c:c[i%3]})}}}
 /* angka di atas penyerang: cukup terlihat sekilas sambil melihat pet */
 function badge(s){const A=s.atk;if(!A||A.j&&D.frz<=0&&A.f&&s.t>.5)return;if(!A.j&&s.t>A.w+A.a)return;const[x,y]=sc(s.x,s.y+2.35),c=COL[s.i],r=A.j?23:19;if(A.j)A.cards.forEach((id,k)=>card(id,x+(k-1)*K*.62,y-K*.98,K*.6,(k-1)*.14,c[1]));X.beginPath();X.arc(x,y,r,0,7);X.fillStyle=s.i?'#b03a10':'#17619c';X.fill();X.lineWidth=3;X.strokeStyle='#fff3c4';X.stroke();X.font=`800 ${r*1.15}px system-ui`;X.textAlign='center';X.textBaseline='middle';X.fillStyle='#fff';X.fillText(A.val,x,y+1);X.textBaseline='alphabetic'}
 function dizzy(s){if(s.st!=='stun'||s.dur<.6)return;const[x,y]=sc(s.x,s.y+1.9),ice=s.ice>D.t;for(let i=0;i<4;i++){const a=T*6+i*1.571;X.fillStyle=ice?'#bfe0ff':'#ffd95a';X.beginPath();const px=x+Math.cos(a)*K*.62,py=y+Math.sin(a)*K*.17;for(let k=0;k<10;k++){const r=(k%2?.42:1)*K*.15,b=k*.628-1.57;X.lineTo(px+Math.cos(b)*r,py+Math.sin(b)*r)}X.fill()}if(ice){const p=sc(s.x,s.y+.85);X.strokeStyle='#5b86f0';X.lineWidth=K*.16;for(let k=-1;k<2;k++){X.beginPath();X.ellipse(p[0],p[1]+k*K*.38,K*.72,K*.17,.15*k,0,7);X.stroke()}}}
 /* ---------- pose pet dari keadaan otak ---------- */
 function pose(dt){if(!D)return;D.S.forEach((s,i)=>{const v=V[i],f=D.S[1-i],A=s.atk,win=D.over&&D.over.w===i;v.sqv+=(1-v.sq)*420*dt;v.sqv*=Math.exp(-dt*16);v.sq+=v.sqv*dt;v.run=s.gr&&s.st==='idle'?cl(Math.abs(s.vx)/6,0,1.25)*1.5:0;if(v.run<.15)v.run=0;v.yaw=win?0:s.dir*(v.run||s.st!=='idle'?1.22:.98);
   let r=0;if(s.st==='roll')r=s.dir*s.t/s.dur*6.283;else if(A&&A.k==='A'&&s.t>=A.w&&s.t<A.w+A.a)r=s.dir*.16;else if(A&&!A.j&&s.t<A.w)r=-s.dir*.14*s.t/A.w;else if(s.st==='stun'&&!s.gr&&s.dur<.7)r=-Math.sign(s.vx||1)*Math.min(1,s.t*4)*.55*Math.sign(s.vx*s.dir||1)*s.dir*-1;else if(s.st==='stun')r=Math.sin(T*22)*.07;v.rot=r})}
 const drive=i=>()=>{const s=D&&D.S[i],v=V[i],x=s?s.x:i?2.6:-2.6,y=s?s.y:0,p=sc(x,y),z=K/SK,h=SZ*z*.3,a=v.rot,over=D&&D.over;return{x:p[0]-h*Math.sin(a),y:p[1]+K*.06-h+h*Math.cos(a),s:z,z:i?200:210,yaw:s?v.yaw:i?-.9:.9,rot:a,sq:v.sq,run:v.run,air:s?!s.gr:false,act:!D?'sit':over&&over.w===1-i&&s.gr?'sad':'stand',crouch:s&&s.atk&&s.t<s.atk.w?1:0,face:s&&s.atk?'brave':s&&s.st==='stun'?'wide':over&&over.w===i?'happy':''}};
 const pop=(i,k)=>{V[i].sqv+=k};
 /* ---------- kejadian ---------- */
 function title(k,n,c){ti.style.setProperty('--c',c);ti.firstChild.textContent=k;ti.lastChild.textContent=n;ti.getAnimations().forEach(a=>a.cancel());ti.animate([{opacity:0,transform:'scale(1.8)'},{opacity:1,transform:'none',offset:.14},{opacity:1,transform:'scale(1.04)',offset:.78},{opacity:0,transform:'scale(1.1)'}],{duration:1150,easing:'ease-out'})}
 function on(n,e){const s=D&&D.S[e.i];
  if(n==='jump'){pop(e.i,3.2);dust(s.x,s.y,e.n>1?3:5);snd('place');if(e.n>1)ring(s.x,s.y,COL[e.i][0],.9,.25)}
  else if(n==='land'){pop(e.i,-Math.min(5,e.v*.3));dust(s.x,s.y,5)}
  else if(n==='roll'){dust(s.x,s.y,5);snd('pachiSoft')}
  else if(n==='next'){if(!e.i)snd('tap')}
  else if(n==='atk'){if(e.A.k==='B')snd('charge')}
  else if(n==='fire'){const A=e.A;if(A.k==='A')snd('shuriken');else if(A.k==='B'){snd('burst');shake=Math.max(shake,5)}else if(A.k==='R')snd('shuriken');else if(A.k==='C')snd('pachiSoft');else snd('burst')}
  else if(n==='jurus'){const A=e.A,y=YAKU[A.y];title(y?y.k:'三枚',y?y.n:'Jurus',COL[A.by][1]);snd('charge')}
  else if(n==='heal'){const q=D.S[e.i];word(q.x,q.y+2,'+'+e.n,'#9dffb0',30);burst(q.x,q.y+.9,10,['#9dffb0','#fff'],3)}
  else if(n==='break'){const l=D.S[e.A.by],x=l.x,y=l.y+2.2;(e.A.cards||[e.A.id]).forEach(id=>[-1,1].forEach(d=>add('half',{x,y,id,d,s:1.1,vx:d*R(1.6,3),vy:R(2.4,4),g:-14,l:.8})));ring(x,y,'#fff3c4',2.2,.4);if(!e.far)word(x,y+.6,'PATAH!',e.A.by?'#ffe28a':'#ff9a8a',30);burst(x,y,12,COL[e.A.by],5);snd('pachi');stop=.12;shake=7;if(!e.A.by)vib([30,30,30])}
  else if(n==='clash'){const a=D.S[0],b=D.S[1],x=(a.x+b.x)/2,y=(a.y+b.y)/2+1;ring(x,y,'#fff',2.4,.35);burst(x,y,16,['#fff','#ffe28a'],6);snd('pachi');stop=.1;shake=6}
  else if(n==='hit'){const f=D.S[e.to],c=COL[e.A.by],big=e.A.j||e.d>=14,x=f.x,y=f.y+.9;burst(x,y,big?22:12,c,big?7:5);ring(x,y,c[2],big?2.4:1.5);word(x,y+1.1,String(e.d),e.to?'#ffe28a':'#ff8f80',big?38:28);pop(e.to,-4);snd(big?'boom':'don');stop=Math.max(stop,big?.11:.06);shake=Math.max(shake,big?11:6);if(!e.to)vib(big?60:25)}
  else if(n==='ready'){if(!e.i)snd('open')}
  else if(n==='over'){slow=.3;slowT=.9;endT=2.6;flash=.5;snd(e.w===0?'win':'lose');title('決着',e.w<0?'Seri':GAYA[PETS[e.w]].n+' menang!',e.w>=0?COL[e.w][1]:'#ffb93c')}}
 /* ---------- tombol ---------- */
 let sg1='',sg4='';
 function ui(){if(!D)return;const s=D.S[0],f=D.S[1],c=s.deck[0],A=f.st==='atk'&&f.atk&&f.t<f.atk.w+f.atk.a?f.atk:null;
  el.querySelectorAll('.tph').forEach((q,i)=>{const h=D.S[i].hp;if(q.dataset.h!=h){q.dataset.h=h;q.querySelectorAll('.tpb i').forEach(x=>x.style.transform=`scaleX(${h/HP})`)}});
  const k=s.rel>0||c==null?'x':String(c);if(k!==sg1){sg1=k;const im=b1.firstChild,sp=b1.lastChild,u=b1.children[1];im.hidden=u.hidden=false;if(k==='x'){im.hidden=true;sp.textContent='↻'}else{u.hidden=true;im.src=`cards/${c}.webp`;sp.textContent=val(c)}}if(k==='x')b1.children[1].style.setProperty('--p',(1-s.rel/1.7)*100+'%');
  b1.classList.toggle('up',!!A&&k!=='x'&&D.wins({val:val(c),t0:D.t},A)>0);
  const j=s.stock.join();if(j!==sg4){sg4=j;const y=yakuOf(s.stock),r=s.stock.length===3;b4.classList.toggle('on',r);b4.innerHTML=r?`<b>${y?YAKU[y].k:'三枚'}</b><br>Jurus`:`<em>${[0,1,2].map(i=>`<i class="${i<s.stock.length?'f':''}"></i>`).join('')}</em>Jurus`}}
 /* joystick: sentuh di mana saja di sisi kiri; sentak dua kali ke samping = berguling */
 const keys={};let jp=null,flick={d:0,t:0},jd=0;
 function stick(x,y){const m=48,l=Math.hypot(x,y),q=l>m?m/l:1;jk.style.transform=`translate(${x*q}px,${y*q}px)`;const nx=cl(x*q/m,-1,1),d=Math.abs(nx)>.55?Math.sign(nx):0;if(d&&d!==jd){const t=performance.now();if(D&&!paused&&flick.d===d&&t-flick.t<330){D.roll(0,d);flick.t=0}else flick={d,t}}jd=Math.abs(nx)<.3?0:d||jd;if(D){const i=D.S[0].in;i.x=Math.abs(nx)<.18?0:Math.sign(nx)*Math.min(1,Math.abs(nx)*1.5);i.down=y*q/m>.72}}
 const js=$('.js'),up=e=>{if(!jp||e.pointerId!==jp.id)return;jp=null;jb.style.translate='';stick(0,0)};
 js.addEventListener('pointerdown',e=>{if(jp)return;e.preventDefault();try{js.setPointerCapture(e.pointerId)}catch(x){}const r=jb.getBoundingClientRect(),X0=r.left+r.width/2,Y0=r.top+r.height/2,far=Math.hypot(e.clientX-X0,e.clientY-Y0)>58,ox=far?e.clientX:X0,oy=far?e.clientY:Y0;jp={id:e.pointerId,x:ox,y:oy};if(far)jb.style.translate=`${ox-X0}px ${oy-Y0}px`;stick(e.clientX-ox,e.clientY-oy)});
 js.addEventListener('pointermove',e=>{if(jp&&e.pointerId===jp.id)stick(e.clientX-jp.x,e.clientY-jp.y)});js.addEventListener('pointerup',up);js.addEventListener('pointercancel',up);
 const press=k=>{if(!D||paused||D.over)return;k==='atk'?D.attack(0):k==='jump'?D.jump(0):k==='jur'?D.jurus(0):D.next(0)};
 el.querySelectorAll('[data-k]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('dn');press(b.dataset.k)});for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>b.classList.remove('dn'))});
 el.addEventListener('contextmenu',e=>e.preventDefault());
 /* iPhone: cegah gulir & perbesar lewat ketuk ganda selama bertarung */
 const tm=e=>{if(!e.target.closest('.ov'))e.preventDefault()};el.addEventListener('touchmove',tm,{passive:false});$('.pn').addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
 const kd=e=>{const dn=e.type==='keydown',k=e.key.toLowerCase();if(k==='escape'){if(dn)pause();return}if(paused||!D||e.target.closest&&e.target.closest('.ov'))return;const L=['arrowleft','a'],Rr=['arrowright','d'],m={arrowup:'jump',w:'jump',' ':'jump',j:'atk',k:'next',l:'jur'}[k];if([...L,...Rr,'arrowdown','s'].includes(k)||m)e.preventDefault();if(dn&&e.repeat)return;keys[k]=dn;if(m){if(dn)press(m);return}const x=(Rr.some(q=>keys[q])?1:0)-(L.some(q=>keys[q])?1:0);if(jp)return;if(dn&&x&&(L.includes(k)||Rr.includes(k))){const t=performance.now();if(flick.d===x&&t-flick.t<280){D.roll(0,x);flick.t=0}else flick={d:x,t}}D.S[0].in.x=x;D.S[0].in.down=!!(keys.arrowdown||keys.s)};
 /* ---------- putaran utama ---------- */
 function loop(t){if(dead)return;raf=requestAnimationFrame(loop);if(document.hidden){last=0;return}const dt=last?Math.min(.05,(t-last)/1000):.016;last=t;const rs=st.getBoundingClientRect();if(!shake&&(Math.abs(rs.width-W)>1||Math.abs(rs.height-H)>1))size();
  if(slowT>0){slowT-=dt;if(slowT<=0)slow=1}let g=dt*slow;if(stop>0){stop-=dt;g=0}if(!paused||!D)T+=g;
  if(D&&!paused){acc+=g;while(acc>=1/60){acc-=1/60;D.step(1/60)}if(D.over&&endT>0){endT-=dt;if(endT<=0)result()}}
  const a=D?D.S[0]:{x:-2.6,y:0},b=D?D.S[1]:{x:2.6,y:0},J=D&&D.frz>0?D.S.find(s=>s.atk&&s.atk.j):null,w=D&&D.over&&D.over.w>=0?D.S[D.over.w]:null,foc=J||w,ks=foc?kmax()*1.12:cl(W/(Math.abs(a.x-b.x)+4.4),kmin(),kmax()),hw=W/2/ks,tx=cl(foc?foc.x:(a.x+b.x)/2,-Math.max(0,7.3-hw),Math.max(0,7.3-hw)),kk=1-Math.exp(-dt*(foc?9:4.5));K+=(ks-K)*kk;cx+=(tx-cx)*kk;
  if(!paused)pose(g);dim+=((J||D&&!D.over&&D.S.some(s=>s.atk&&s.atk.j)?1:0)-dim)*Math.min(1,dt*9);
  drawBg();X.clearRect(0,0,W,H);if(Math.random()<dt*1.6)add('petal',{x:R(-9,9),y:9,vx:R(.3,.9),vy:R(-1.3,-.7),l:9,s:R(.07,.12),c:'#f6b7d0'});
  if(D){if(!D.over){drawShots();D.S.forEach(badge)}D.S.forEach(dizzy);if(J&&Math.random()<.8){const q=R(0,6.28);add('spark',{x:J.x+Math.cos(q)*2,y:J.y+.9+Math.sin(q)*2,vx:-Math.cos(q)*5,vy:-Math.sin(q)*5,l:.3,c:COL[J.i][Math.random()*3|0]})}}
  drawFx(g||(D&&!paused&&D.frz>0?dt:0));if(flash>0){X.fillStyle=`rgba(255,246,214,${flash})`;X.fillRect(0,0,W,H);flash-=dt*2.2}
  if(shake>.3){st.style.transform=`translate(${R(-1,1)*shake}px,${R(-1,1)*shake*.7}px)`;shake*=Math.exp(-dt*12)}else if(shake){shake=0;st.style.transform=''}ui()}
 async function pets(){const n=++loadN;SK=kmax();SZ=Math.min(300,Math.round(SK*2.9));o.pet.retry();for(const i of[0,1]){const p=await o.pet.open3(pt,{color:GAYA[PETS[i]].pet,cam:'samping',size:SZ,dpr:2,force:1,drive:drive(i),fail:()=>{P[i]=null}});if(dead||n!==loadN){if(p)p.destroy();return false}if(!p)return false;P[i]=p}return true}
 /* ---------- layar mulai, jeda, hasil ---------- */
 const ov=h=>{const old=$('.ov');if(old)old.remove();if(!h)return;const d=document.createElement('div');d.className='ov';d.innerHTML=`<div class="bx">${h}</div>`;el.appendChild(d)};
 const seg=()=>`<div class="sg">${Object.keys(LV).map(k=>`<button data-l="${k}" class="${k===lv?'on':''}">${LVN[k]}</button>`).join('')}</div>`;
 const intro=()=>{paused=true;ov(`<h2>Yuki lawan Mikan</h2><ul><li><b>Joystick</b><span>Lari. Sentak 2 kali = berguling, kebal sebentar.</span></li><li><b>Serang</b><span>Memakai kartu di tombol. Beda kartu, beda serangan.</span></li><li><b>Ganti</b><span>Lewati ke kartu berikutnya.</span></li><li><b>Lompat</b><span>Tekan 2 kali = lompat lebih tinggi.</span></li><li><b>Jurus</b><span>Terisi setelah 3 kartumu kena.</span></li></ul><p>Serangan bertabrakan? <b>Angka lebih tinggi menang.</b></p>${seg()}<button class="go" data-go>Mulai</button><button class="gh" data-q>Keluar</button>`)};
 function start(){D=duel({pets:PETS,ai:[null,lv],on});FX=[];stop=0;slow=1;slowT=0;endT=0;acc=0;sg1=sg4='?';el.querySelectorAll('.tph').forEach(q=>q.dataset.h='');P.forEach(p=>p&&p.calm());ov('');paused=false;title('勝負','Mulai!','#ffb93c');snd('koi');if(o.snd)o.snd.bgm(true)}
 function result(){const w=D.over.w;paused=true;ov(`<h2>${w===0?'Yuki menang!':w===1?'Mikan menang':'Seri'}</h2>${seg()}<button class="go" data-go>Main lagi</button><button class="gh" data-q>Keluar</button>`)}
 function pause(){if(paused||!D||D.over)return;paused=true;ov(`<h2>Jeda</h2><button class="go" data-c>Lanjut</button><button class="gh" data-a>Lihat tombol & ulang</button><button class="gh" data-q>Keluar</button>`)}
 function close(){if(dead)return;dead=true;cur=null;cancelAnimationFrame(raf);P.forEach(p=>p&&p.destroy());removeEventListener('hashchange',close);document.removeEventListener('visibilitychange',vis);document.removeEventListener('keydown',kd);document.removeEventListener('keyup',kd);document.documentElement.style.overflow=of;el.remove();if(o.snd)o.snd.bgm(false);if(o.done)o.done()}
 const vis=()=>{if(document.hidden)pause()};
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.k&&e.detail===0)press(d.k);else if(b.classList.contains('x'))pause();else if(d.l){lv=d.l;try{localStorage.setItem('hpo-tp-lv',lv)}catch(x){}el.querySelectorAll('[data-l]').forEach(x=>x.classList.toggle('on',x===b))}else if('go'in d)start();else if('c'in d){ov('');paused=false}else if('a'in d)intro();else if('q'in d)close()});
 addEventListener('hashchange',close);document.addEventListener('visibilitychange',vis);document.addEventListener('keydown',kd);document.addEventListener('keyup',kd);
 size();K=kmin();raf=requestAnimationFrame(loop);ov('<p>Memuat pet…</p>');pets().then(k=>{if(dead)return;k?intro():ov('<p>3D gagal tampil di HP ini.</p><button class="gh" data-q>Keluar</button>')});
 return cur={close,el,get D(){return D},V,start,get paused(){return paused}}}
TPX.open=open;
})();
