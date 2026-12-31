/* Hanafuda Play — Tarung Pet (KHUSUS DEVELOPER, #tarungpet). Ide Zaenal 30–31 Des 2026: pet bertarung di arena dari samping,
   digerakkan joystick + 4 tombol ala Mobile Legends (Serang besar di pojok; Lompat, Ganti kartu, Jurus melingkar), dengan adu angka kartu.
   Tujuan Zaenal: menikmati pet bertarung, BUKAN membaca kartu. Jangan tambah hal yang harus dibaca.
   Dua bagian: otak (HPO_TP.duel, tanpa layar, diuji tools/tarung-uji.mjs) dan tampilan (HPO_TP.open).
   Susunan kartu ala Kingdom Hearts CoM (contoh gambar dari Zaenal 31 Des): dek bertumpuk di kiri (paling depan = dipakai Serang),
   kartuku yang dimainkan di tengah, kartu lawan di kanan; yang kalah angka terbelah. Kartu polos tanpa bingkai (Zaenal: "simple aja").
   Tiap pet punya gerakan sendiri (GAYA.sp = angka, ANIM = gerak badan): 3 gerakan per jenis kartu, gerakan ke-3 beruntun = penutup.
   Hewan menerjang, pita menebas jauh, hikari: Yuki memanggil cahaya / Mikan loncat menghantam, Kasu ledakan dekat.
   Dua serangan bertemu: angka (bulan) lebih tinggi menang, yang kalah goyah; sama = dua-duanya terpental. Kasu (0) menang kalau
   dimulai belakangan. MODE 2 (rebut, Zaenal 31 Des 08.42: mode 1 masih susah): serang & tembak bebas tanpa dek/angka, kartu muncul di arena,
   disentuh = diambil, 3 kartu yaku = jurus, kena serang = kartu bisa jatuh. Tombol Jurus mode 1 = simpan kartu depan; sudah 3 = keluarkan jurus; tiga sejenis = yaku. */
(function(){
const G=typeof window!=='undefined'?window:globalThis;if(G.HPO_TP)return;
/* ================= OTAK ================= */
const HK=[0,8,28],TN=[24,36,20],TP=[1,5,9],TB=[21,33,37],KS=[2,15,26,47],
/* urutan TETAP ala KDH (Zaenal: "Kalo diacak tuh membingungkan"): selalu ada kartu 0 tiap 4 kartu, dan pasangan kombo paling jauh 4 kartu lagi (dek memperlihatkan 5) */
 DECK=[1,24,5,2,36,9,20,15,0,21,8,26,33,28,37,47],urut=(ids,i)=>{const d=i?[...DECK.slice(8),...DECK.slice(0,8)]:DECK;return d.filter(x=>ids.includes(x))};
const typ=id=>HK.includes(id)?'B':TN.includes(id)?'A':KS.includes(id)?'C':'R',val=id=>typ(id)==='C'?0:(id>>2)+1;
/* w siap-siap, a aktif, r pulih (detik); d sakit; kx/ky dorongan */
const SPEC={A:{w:.2,a:.3,r:.2,d:10,kx:9,ky:6},R:{w:.2,a:.08,r:.26,d:8,kx:6,ky:4.5},B:{w:.44,a:.22,r:.26,d:14,kx:4,ky:10.5},C:{w:.1,a:.16,r:.18,d:6,kx:7,ky:5}};
const YAKU={sanko:{n:'Sankō',k:'三光',c:HK},ino:{n:'Inoshikachō',k:'猪鹿蝶',c:TN},aka:{n:'Akatan',k:'赤短',c:TP},ao:{n:'Aotan',k:'青短',c:TB},kasu:{n:'Kasu',k:'カス',c:KS}};
const yakuOf=s=>s.length===3?Object.keys(YAKU).find(k=>s.every(c=>YAKU[k].c.includes(c)))||'':'';
const HP=180,LIMIT=120,EDGE=5.9,GRAV=30,RUN=6.4,JUMP=12.4,RELOAD=1.7,BW=.55,BH=1.7;
/* pijakan satu arah: bisa dilompati dari bawah, turun dengan joystick ke bawah */
const PLAT=[[-5.3,-2.2,2.3],[2.2,5.3,2.3],[-1.6,1.6,4.4]];
/* sp: beda angka tiap pet. Yuki lincah & jauh; Mikan: bola api lebih lama, pita bumerang, cahaya = loncat lalu menghantam */
const GAYA={yuki:{n:'Yuki',pet:'putih',sp:{}},mikan:{n:'Mikan',pet:'oranye',sp:{A:{a:.36,v:13},R:{d:9,back:34},B:{w:.5,a:.18,slam:1},C:{d:7}},rg:4.6},
/* pet mode 2. lari/lompat/berat (kali dorongan)/jatuh (kecepatan jatuh paling cepat) = sifat; rg = jarak tembak bot, um = jarak serangan udara, jr = jurus khas (n nama, d jarak) */
 donguri:{n:'Donguri',pet:'tanuki',lari:.9,berat:.72,rg:6,um:3.4,jr:{n:'Genderang Perut',d:3},sp:{A:{a:.34,v:12.5},R:{w:.24},B:{w:.5,a:.2,slam:1,max:3.4,r0:1.75,ky:9},C:{d:7}}},
 mochi:{n:'Mochi',pet:'kucing',lari:1.09,berat:1.1,rg:6.6,jr:{n:'Seribu Cakar',d:8},sp:{A:{a:.26,v:16.5},R:{w:.16},B:{w:.34,a:.16,slam:1,r0:1.15,ky:7},C:{d:6}}},
 hisui:{n:'Hisui',pet:'parrot',lari:.96,lompat:3,jatuh:8.5,rg:5.6,jr:{n:'Angin Topan',d:8},sp:{A:{a:.3,v:14.5},R:{w:.2},B:{w:.3,a:.16,r:.26,ky:8},C:{d:5,kx:11}}}};
const grp=id=>Object.keys(YAKU).find(k=>YAKU[k].c.includes(id));
const LV={mudah:{react:.15,think:[.3,.55],atk:.3,smart:.15},normal:{react:.64,think:[.11,.23],atk:.7,smart:.6},sulit:{react:.8,think:[.08,.16],atk:.78,smart:.9}};
const clp=(x,a,b)=>Math.max(a,Math.min(b,x));
/* mode 2 */
const LV2={mudah:{react:.22,think:[.22,.42],atk:.4,smart:.25},normal:{react:.5,think:[.13,.27],atk:.6,smart:.55},sulit:LV.sulit};
const PK={w:.08,a:.14,r:.15,d:4,kx:2.4,ky:2},M2={max:5,arena:5,hidup:11,jeda:1.25,tembak:1.1,jurus:1.5};
function duel(o){const r=o.rnd||Math.random,m2=o.mode===2,ev=o.on||(()=>{}),R=(a,b)=>a+r()*(b-a);
 const S=[0,1].map(i=>({i,g:GAYA[o.pets[i]],hp:HP,x:i?2.8:-2.8,y:0,vx:0,vy:0,dir:i?-1:1,gr:true,jn:0,st:'idle',t:0,dur:0,inv:0,invA:null,cd:0,drop:0,rel:0,atk:null,deck:urut(DECK,i),used:[],stock:[],cv:0,ce:-9,sc:0,tc:0,hand:[],kocok:0,rl:RELOAD,in:{x:0,down:false},buf:{},ai:o.ai&&o.ai[i]?{...(m2?LV2:LV)[o.ai[i]],next:R(.5,1),seen:null,mx:0}:null}));
 const D={S,m2,items:[],baru:.8,t:0,over:null,frz:0,shots:[],jump:i=>S[i].buf.jump=D.t,attack:i=>S[i].buf.atk=D.t,jurus:i=>S[i].buf.jur=D.t,tembak:i=>S[i].buf.tem=D.t,roll:(i,d)=>{S[i].buf.roll=D.t;S[i].rd=d},next,step,wins};
 const set=(s,st,dur)=>{s.st=st;s.t=0;s.dur=dur||0};
 /* serangan a menang atas b? 1 ya, 0 sama, -1 kalah */
 function wins(a,b){if(a.val===b.val)return 0;if(!a.val)return a.t0>b.t0?1:-1;if(!b.val)return b.t0>a.t0?-1:1;return a.val>b.val?1:-1}
 const live=s=>s.st==='atk'&&s.atk&&s.t<s.atk.w+s.atk.a?s.atk:null;
 function next(i,d=1){const s=S[i];if(D.over||s.deck.length<2)return false;d<0?s.deck.unshift(s.deck.pop()):s.deck.push(s.deck.shift());ev('next',{i,d});return true}
 function store(s){const id=s.deck.shift();s.stock.push(id);s.sc=.16;kosong(s);ev('store',{i:s.i,id})}
 function launch(s){const f=S[1-s.i],id=s.deck.shift(),k=typ(id),p={...SPEC[k],...s.g.sp[k]},v=D.t-s.ce<.42?(s.cv+1)%3:0,A={v,slam:p.slam,vd:p.v||14.5,back:p.back,by:s.i,id,k,val:val(id),t0:D.t,w:p.w,a:p.a,r:p.r,d:p.d,kx:p.kx,ky:p.ky,dir:s.dir};s.cv=v;if(v===2){A.d*=1.25;A.kx+=3;A.ky+=2}s.used.push(id);
  if(Math.abs(s.in.x)>.3)s.dir=A.dir=Math.sign(s.in.x);
  if(k==='B'){const d=(f.x-s.x)*s.dir;A.tx=clp(s.x+s.dir*clp(d>0?d:3,1.2,6),-EDGE,EDGE);if(A.slam){A.x0=s.x;A.y0=s.y;A.ty=0;for(const q of PLAT)if(A.tx>q[0]&&A.tx<q[1]&&f.y>=q[2]-.3)A.ty=Math.max(A.ty,q[2])}}
  s.atk=A;set(s,'atk',p.w+p.a+p.r);kosong(s);ev('atk',{A});const J=jur(f);if(J&&wins(A,J)>0){A.ctr=1;A.hitF=1;if(f.atk===J)broke(f,J,s.i);else{D.shots=D.shots.filter(q=>q.A!==J);ev('break',{A:J,by:s.i,far:1})}}}
 /* jurus lawan yang masih berjalan; kartu 0 atau angka lebih tinggi mematahkannya begitu dimainkan (spam jurus dulu menang 100%) */
 const jur=s=>s.atk&&s.atk.j&&s.t<s.atk.w+s.atk.a?s.atk:(D.shots.find(q=>q.by===s.i&&q.A.j&&!q.hit)||{}).A||null;D.jur=i=>jur(S[i]);
 const kosong=s=>{if(s.deck.length)return;s.rl=RELOAD+Math.min(3,s.kocok++)*.55;s.rel=s.rl};
 /* ---------- mode 2: rebut kartu ---------- */
 const isi=(s,k)=>s.hand.filter(x=>YAKU[k].c.includes(x)),yk=s=>Object.keys(YAKU).find(k=>isi(s,k).length>2)||'';D.yk=i=>yk(S[i]);
 /* kartu ini melengkapi yaku? */D.pas=(i,id)=>isi(S[i],grp(id)).length===2;
 function pukul(s){let v=D.t-s.ce<.42?(s.cv+1)%3:0;const lari=v===0&&s.gr&&Math.abs(s.in.x)>.7&&!(s.lc>D.t),k=lari?'A':v===2?'C':'P',p=k==='P'?PK:{...SPEC[k],...s.g.sp[k]};if(lari)s.lc=D.t+1.6;if(Math.abs(s.in.x)>.3)s.dir=Math.sign(s.in.x);
  const A={by:s.i,id:-1,k,v:k==='P'?v:r()*3|0,p2:1,val:0,t0:D.t,w:k==='A'?.14:p.w,a:p.a,r:k==='C'?.34:p.r,d:k==='A'?5:k==='C'?7:p.d,kx:k==='C'?10:p.kx,ky:p.ky,vd:p.v||14.5,dir:s.dir,cmb:k==='P'};s.cv=v;s.atk=A;set(s,'atk',A.w+A.a+A.r);ev('atk',{A})}
 /* di tanah = tembakan lurus; di udara = Yuki cahaya, Mikan menghantam */
 function tembak(s){const f=S[1-s.i],k=s.gr?'R':'B',p={...SPEC[k],...s.g.sp[k]};if(Math.abs(s.in.x)>.3)s.dir=Math.sign(s.in.x);const A={by:s.i,id:s.g===GAYA.yuki?21:1,k,v:r()*3|0,p2:1,slam:p.slam,max:p.max,rr:p.r0,back:p.back,val:0,t0:D.t,w:p.w,a:p.a,r:p.r,d:k==='B'?8:5,kx:p.kx,ky:p.ky,dir:s.dir};
  if(k==='B')bidik(s,f,A);s.tc=k==='B'?M2.tembak*1.7:M2.tembak;s.tm=s.tc;s.atk=A;set(s,'atk',A.w+A.a+A.r);ev('atk',{A})}
 const lempar=(id,x,y,vx,vy,by)=>{const q={id,x,y,vx,vy,t:0,lock:.4,by};D.items.push(q);return q};
 function jatuh(f,n){while(n-->0&&f.hand.length){const id=f.hand.splice(r()*f.hand.length|0,1)[0];lempar(id,f.x,f.y+1.2,R(-4.5,4.5),R(6,9),f.i);ev('jatuh',{i:f.i,id})}}
 function kartu2(dt){D.baru-=dt;if(D.baru<=0){D.baru=M2.jeda;if(D.items.length<M2.arena){const ada=new Set([...D.items.map(q=>q.id),...S[0].hand,...S[1].hand]),pool=DECK.filter(x=>!ada.has(x));if(pool.length){/* separuhnya cocok dengan yang sedang dikumpulkan */const cocok=pool.filter(x=>S.some(s=>isi(s,grp(x)).length)),from=cocok.length&&r()<.7?cocok:pool,id=from[r()*from.length|0];lempar(id,R(-5.2,5.2),8.5,0,0,-1);ev('muncul',{id})}}}
  for(const q of D.items.slice()){q.t+=dt;q.lock-=dt;const y0=q.y;q.vy=Math.max(q.by<0?-3.4:-14,q.vy-(q.by<0?6:22)*dt);q.x+=q.vx*dt;q.y+=q.vy*dt;if(Math.abs(q.x)>EDGE){q.x=clp(q.x,-EDGE,EDGE);q.vx*=-.6}
   let g=0;if(q.vy<=0)for(const p of PLAT)if(y0>=p[2]-.02&&q.y<=p[2]&&q.x>p[0]&&q.x<p[1])g=p[2];if(q.y<=g&&q.vy<=0){q.y=g;q.vy=q.vy<-6?-q.vy*.35:0;q.vx*=q.vy?.6:0;q.by=q.vy?q.by:-1}
   if(q.t>M2.hidup){D.items=D.items.filter(z=>z!==q);continue}if(q.lock>0)continue;
   const dekat=S.filter(s=>s.st!=='stun'&&Math.abs(s.x-q.x)<.85&&Math.abs(s.y+.7-q.y-.4)<1.15).sort((a,b)=>Math.abs(a.x-q.x)-Math.abs(b.x-q.x))[0];
   if(dekat){D.items=D.items.filter(z=>z!==q);dekat.hand.push(q.id);if(dekat.hand.length>M2.max){/* penuh: lepas kartu yang paling tidak berguna */const buang=dekat.hand.slice(0,-1).sort((a,b)=>isi(dekat,grp(a)).length-isi(dekat,grp(b)).length)[0];dekat.hand=dekat.hand.filter(x=>x!==buang)}ev('ambil',{i:dekat.i,id:q.id,y:yk(dekat)})}}}
 const bidik=(s,f,A)=>{const d=(f.x-s.x)*s.dir;A.tx=clp(s.x+s.dir*clp(d>0?d:3,1.2,A.max||6),-EDGE,EDGE);if(A.slam){A.x0=s.x;A.y0=s.y;A.ty=0;for(const q of PLAT)if(A.tx>q[0]&&A.tx<q[1]&&f.y>=q[2]-.3&&(!A.max||s.y>q[2]-.6))A.ty=Math.max(A.ty,q[2])}};
 const shot=(A,k,p)=>{const q={A,by:A.by,k,x:0,y:0,vx:0,vy:0,r:.6,t:0,delay:0,life:.5,d:A.d,kx:A.kx,ky:A.ky,...p};D.shots.push(q);return q};
 function fire(s,A){const x=s.x,y=s.y+.85;ev('fire',{A});
  if(A.k==='A')shot(A,'das',{own:s,r:.95,life:A.a});
  else if(A.k==='P'){s.vx=A.dir*5.5;shot(A,'puk',{own:s,off:.75*A.dir,r:.8,life:A.a})}
  else if(A.k==='R'&&s.g===GAYA.donguri)shot(A,'biji',{x:x+A.dir*.6,y:y+.5,vx:A.dir*9.5,vy:5,g:26,bp:.86,r:.5,life:1.05});/* biji ek memantul */
  else if(A.k==='R'&&s.g===GAYA.mochi)shot(A,'bola',{x:x+A.dir*.8,y:y-.2,vx:A.dir*12.5,g:30,r:.52,life:.62});/* temari menggelinding: lompati */
  else if(A.k==='R'&&s.g===GAYA.hisui)[-1,0,1].forEach(i=>shot(A,'blu',{x:x+A.dir*.6,y:y+.1,vx:A.dir*13,vy:i*2.6,r:.42,life:.44,d:2,ky:2.5}));/* tiga bulu menyebar */
  else if(A.k==='B'&&s.g===GAYA.hisui)shot(A,'tor',{x:x+A.dir*.8,y:y,vx:A.dir*5.5,g:30,r:.85,life:1.15,d:3,mul:2,kx:1.5,ky:5,KX:5,KY:9});/* angin puting beliung */
  else if(A.k==='R')shot(A,'pit',{x:x+A.dir*.8,y,vx:A.dir*(A.back?16.5:13.5),r:.6,life:A.back?.95:.55,back:A.back});
  else if(A.slam)shot(A,'slm',{x:s.x,y:s.y+.6,r:A.rr||1.45,life:A.a});
  else if(A.k==='B')shot(A,'pil',{x:A.tx,r:.95,life:A.a,tall:1});
  else shot(A,'bur',{own:s,r:1.95,life:A.a})}
 function jurusGo(s){const c=s.stock,y=yakuOf(c),A={by:s.i,j:true,cards:c,y,val:c.reduce((a,b)=>a+val(b),0),t0:D.t,w:.12,a:.7,r:.2,d:7,kx:6,ky:6,dir:s.dir,k:'J'};s.stock=[];s.used.push(...c);s.atk=A;set(s,'atk',1.02);s.inv=Math.max(s.inv,.5);D.frz=.95;ev('jurus',{A})}
 function fireJ(s,A){const f=S[1-s.i],x=s.x,y=s.y+1,n=[0,1,2];ev('fire',{A});
  if(m2&&s.g.jr){/* jurus khas pet; yaku menentukan tambahannya: Sankō & Inoshikachō paling sakit, Akatan menambah nyawa, Aotan membekukan, Kasu melempar jauh */
   const E={sanko:1.05,ino:1,aka:.72,ao:.74,kasu:.8}[A.y]||.7,ice=A.y==='ao'?1.4:0,jauh=A.y==='kasu'?16:11;if(A.y==='aka'){s.hp=Math.min(HP,s.hp+16);ev('heal',{i:s.i,n:16})}
   if(s.g===GAYA.donguri)n.forEach(i=>shot(A,'bur',{own:s,drm:1,r:2.4+i*.8,delay:.02+i*.26,life:.26,d:9.4*E,kx:i<2?.5:jauh,ky:i<2?3:9,ice:i<2?0:ice}));
   else if(s.g===GAYA.mochi){s.dir=Math.sign(f.x-s.x)||s.dir;const x0=s.x;s.x=clp(f.x-s.dir*1.3,-EDGE,EDGE);s.y=f.y;s.vx=s.vy=0;ev('kilat',{i:s.i,x0,y0:y-1});[0,1,2,3,4].forEach(i=>shot(A,'ckr',{x:f.x,y:f.y+.85,n:i,aim:2,r:1.05,delay:.1+i*.12,life:.15,d:3.8*E,kx:i<4?.4:jauh,ky:i<4?2.6:8,ice:i<4?0:ice}))}
   else shot(A,'tor',{x:s.x+s.dir*1.2,vx:s.dir*6,hx:7,tall:1,r:1.15,life:1.7,d:3.4*E,mul:4,kx:.8,ky:6,KX:jauh,KY:11,ice0:ice});
   return}
  if(A.y==='sanko')n.forEach(i=>shot(A,'pil',{x:f.x,r:1.05,delay:.34+i*.36,life:.22,tall:1,aim:1,d:11,kx:2,ky:i<2?3:12}));
  else if(A.y==='aka'){shot(A,'bur',{own:s,r:3.3,life:.45,d:22,kx:11,ky:8});s.hp=Math.min(HP,s.hp+16);ev('heal',{i:s.i,n:16})}
  else if(A.y==='kasu')shot(A,'bur',{own:s,r:3.7,life:.5,d:20,kx:13,ky:8});
  else n.forEach(i=>shot(A,A.y==='ao'?'pit':'crd',{x,y:y+.4,vx:(i-1)*5,vy:7-Math.abs(i-1)*2,r:.7,delay:.02+i*.16,life:1.5,home:A.y?13:10,d:A.y==='ino'?12:A.y==='ao'?8:4,kx:i<2?2:9,ky:i<2?2.5:9,ice:A.y==='ao'&&i===2?1.4:0}))}
 function broke(l,A,w){/* serangan l dipatahkan */l.atk=null;D.shots=D.shots.filter(q=>q.A!==A);l.vx=-l.dir*4;set(l,'stun',.75);l.inv=0;ev('break',{A,by:w})}
 function clash(a,b){const A=S[a.by],B=S[b.by],w=wins(a,b);if(!w){[[A,a],[B,b]].forEach(([s,q])=>{D.shots=D.shots.filter(z=>z.A!==q);if(s.atk===q){s.atk=null;s.vx=-s.dir*7;s.vy=4;set(s,'stun',.32)}});ev('clash',{A:a,B:b});return 0}
  const L=w>0?B:A,l=w>0?b:a,W=w>0?a:b;W.ctr=1;if(L.atk===l)broke(L,l,W.by);else{D.shots=D.shots.filter(q=>q.A!==l);ev('break',{A:l,by:W.by,far:1})}return w}
 function hurt(f,q){const A=q.A,s=S[q.by],d=Math.round(q.d*(A.ctr?1.25:1)*(m2&&A.j?M2.jurus*(s.g.jr?1:1.4):1)),side=q.k==='das'||q.vx?Math.sign(q.vx||A.dir):Math.sign(f.x-(q.own?q.own.x:q.x))||A.dir;f.hp=Math.max(0,f.hp-d);f.atk=null;f.vx=side*q.kx*(f.g.berat||1);f.vy=q.ky;f.gr=false;const T=q.ice||(A.cmb?.46:.26+q.ky*.018);set(f,'stun',T);f.ice=q.ice?D.t+T:0;f.inv=A.cmb?.02:T+(m2?.6:.35);f.invA=A;if(m2)jatuh(f,A.j||A.k==='C'||A.k==='B'?1:r()<.25?1:0);
  ev('hit',{q,A,to:f.i,d});if(f.hp<=0)end(s.i)}
 function end(w){D.over={w};D.shots=[];ev('over',{w})}
 const can=s=>s.st==='idle',buf=(s,k)=>{if(s.buf[k]!=null&&D.t-s.buf[k]<.16){s.buf[k]=null;return true}return false};
 function act(s){if(!m2&&(s.rel>0||!s.deck.length))s.buf.atk=null;if(!can(s))return;
  if(s.buf.roll!=null&&s.cd<=0&&buf(s,'roll')){s.dir=s.rd;set(s,'roll',.34);s.inv=.3;s.invA=null;s.cd=.75;s.vx=s.rd*12;ev('roll',{i:s.i});return}
  if(!m2&&s.sc<=0&&(s.stock.length===3||s.deck.length&&!s.rel)&&buf(s,'jur'))return s.stock.length===3?jurusGo(s):store(s);
  if(m2){if(s.buf.jur!=null&&yk(s)&&buf(s,'jur')){const y=yk(s);s.stock=isi(s,y).slice(0,3);s.hand=s.hand.filter(x=>!s.stock.includes(x));return jurusGo(s)}if(s.tc<=0&&buf(s,'tem'))return tembak(s);if(buf(s,'atk'))return pukul(s)}
  else if(buf(s,'atk'))return launch(s);
  if((s.gr||s.jn<(s.g.lompat||2))&&buf(s,'jump')){s.vy=s.gr?JUMP:JUMP*.88;s.jn=s.gr?1:s.jn+1;s.gr=false;ev('jump',{i:s.i,n:s.jn})}}
 function phys(s,dt){const ix=can(s)?s.in.x:0,A=s.atk;
  if(can(s)){if(Math.abs(ix)>.15)s.dir=Math.sign(ix);const v=ix*RUN*(s.g.lari||1),k=(s.gr?16:8)*dt;s.vx+=(v-s.vx)*Math.min(1,k)}
  else if(s.st==='atk'){if(A.k==='A'&&s.t>=A.w&&s.t<A.w+A.a){s.vx=A.dir*A.vd*(A.hitd?.25:1);s.vy=0}else s.vx*=Math.exp(-dt*(s.gr?9:3))}
  else if(s.st==='roll')s.vx=s.dir*12*(1-s.t/s.dur*.55);else s.vx*=Math.exp(-dt*(s.gr?6:1.2));
  if(!(s.st==='atk'&&(A.k==='A'&&s.t>=A.w&&s.t<A.w+A.a||A.j)))s.vy-=GRAV*dt;else if(A.j){s.vy=0}if(s.g.jatuh&&s.st==='idle')s.vy=Math.max(s.vy,-s.g.jatuh);
  if(s.gr&&s.in.down&&s.y>0&&can(s)){s.drop=.22;s.gr=false}s.drop-=dt;
  if(A&&A.slam&&s.st==='atk'&&s.t<=A.w+.02){const u=clp(s.t/A.w,0,1);s.x=A.x0+(A.tx-A.x0)*u;s.y=A.y0+(A.ty-A.y0)*u+9*u*(1-u);s.vx=s.vy=0;s.gr=false;s.jn=1;if(u>=1){s.y=A.ty;s.gr=true;s.jn=0}return}
  const y0=s.y;s.x=clp(s.x+s.vx*dt,-EDGE,EDGE);s.y+=s.vy*dt;const g0=s.gr;s.gr=false;
  if(s.vy<=0){if(s.drop<=0)for(const p of PLAT)if(y0>=p[2]-.02&&s.y<=p[2]&&s.x>p[0]-.25&&s.x<p[1]+.25){s.y=p[2];s.gr=true}if(s.y<=0){s.y=0;s.gr=true}if(s.gr){if(!g0&&s.vy<-3)ev('land',{i:s.i,v:-s.vy});s.vy=0;s.jn=0}}
  if(!s.gr&&!s.jn)s.jn=1}
 const touch=(q,f)=>{const cx=f.x,cy=f.y+BH/2,x=q.own?q.own.x+(q.off||0):q.x,y=q.own?q.own.y+.85:q.y;if(q.tall)return Math.abs(cx-x)<q.r+BW*.6;const dx=Math.max(0,Math.abs(cx-x)-BW*.6),dy=Math.max(0,Math.abs(cy-y)-BH*.36);return dx*dx+dy*dy<q.r*q.r};
 const tanah=(x,y)=>{let g=0;for(const p of PLAT)if(y>=p[2]-.06&&x>p[0]&&x<p[1])g=Math.max(g,p[2]);return g};
 function shots(dt){for(const q of D.shots.slice()){if(D.over||!D.shots.includes(q))continue;q.t+=dt;const f=S[1-q.by],on=q.t>=q.delay;
   if(q.aim===2){if(q.t<q.delay-.05){q.x=f.x;q.y=f.y+.85}}else if(q.aim&&q.t<q.delay-.26)q.x+=(f.x-q.x)*Math.min(1,dt*9);if(!on)continue;
   if(q.home&&f.st==='roll'&&Math.hypot(f.x-q.x,f.y+.85-q.y)<3)q.home=0;/* berguling tepat waktu: jurus kehilangan jejak */
   if(q.home){const dx=f.x-q.x,dy=f.y+.85-q.y,l=Math.hypot(dx,dy)||1,k=1-Math.exp(-dt*7);q.vx+=(dx/l*q.home-q.vx)*k;q.vy+=(dy/l*q.home-q.vy)*k}
   if(q.back)q.vx-=q.A.dir*q.back*dt;if(q.hx)q.vx+=(clp((f.x-q.x)*4,-q.hx,q.hx)-q.vx)*Math.min(1,dt*3.2);const y0=q.y-q.r*.8;q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.g){q.vy-=q.g*dt;const g=tanah(q.x,y0)+q.r*.8;if(q.y<=g){q.y=g;q.vy=q.bp?Math.abs(q.vy)*q.bp:0;if(q.bp)ev('pantul',{q})}}
   if(q.t>q.delay+q.life||q.hit&&q.vx&&!q.hx){D.shots=D.shots.filter(z=>z!==q);continue}if(q.hit)continue;/* sudah kena: tinggal cahayanya */
   /* serangan bertemu serangan di udara */
   if(q.vx&&!q.A.j){const z=D.shots.find(z=>z.by!==q.by&&!z.own&&!z.tall&&z.t>=z.delay&&Math.hypot(z.x-q.x,z.y-q.y)<z.r+q.r);if(z&&clash(q.A,z.A)<=0)continue}
   if(q.lg>q.t||f.inv>0&&f.invA!==q.A||!touch(q,f))continue;
   const F=live(f);if(m2){/* tanpa adu angka: pukulan bertemu pukulan = terpental, tembakan bisa ditepis */if(F&&!F.j&&!q.A.j&&f.t>=F.w){if(q.vx){D.shots=D.shots.filter(z=>z!==q);ev('tepis',{q});continue}if(q.own){clash(q.A,F);continue}}}else if(F&&!q.A.hitF){if(clash(q.A,F)<=0)continue;q.A.hitF=1}
   if(q.mul>1){q.mul--;q.lg=q.t+.24}else{q.hit=1;if(q.KX){q.kx=q.KX;q.ky=q.KY;q.ice=q.ice0}}if(q.k==='das')q.A.hitd=1;hurt(f,q);if(D.over)return}}
 /* bot: memilih jarak menurut kartu, menghindar atau mematahkan, naik pijakan mengejar lawan */
 function bot(s,dt){const a=s.ai,f=S[1-s.i],dx=f.x-s.x,ad=Math.abs(dx),dy=f.y-s.y,F=live(f),c=s.deck[0],k=c==null?'':typ(c);s.in.x=a.mx;s.in.down=false;if(!can(s))return;
  const J=jur(f);if(J){if(J!==a.sj){a.sj=J;a.bj=r()<a.react?D.t+R(.04,.22)*(1.6-a.smart):0;a.rj=r()<a.react}
   if(a.bj&&D.t>=a.bj&&!s.rel){a.bj=0;const n=Math.round(1+a.smart*a.smart*9),j=s.deck.slice(0,n).findIndex(x=>wins({val:val(x),t0:D.t+1},J)>0);if(j>=0){while(j&&s.deck.length&&!(wins({val:val(s.deck[0]),t0:D.t+1},J)>0))next(s.i);D.attack(s.i);return}}
   if(a.rj&&s.cd<=0&&D.shots.some(q=>q.A===J&&q.t>=q.delay-.12&&(q.home?Math.hypot(q.x-s.x,q.y-s.y-.85)<2:Math.abs(q.x-s.x)<1.6))){D.roll(s.i,r()<.5?1:-1);return}}
  const threat=F||D.shots.find(q=>q.by===f.i&&Math.abs(q.x-s.x)<5);
  if(threat&&threat!==a.seen&&!J){a.seen=threat;if(r()<a.react){const A=threat.A||threat;if(c!=null&&!s.rel&&ad<3&&wins({val:val(c),t0:D.t},A)>0&&r()<a.smart){s.dir=Math.sign(dx)||1;a.mx=s.in.x=0;D.attack(s.i);return}if(s.cd<=0&&r()<.6){D.roll(s.i,r()<.5?-Math.sign(dx)||1:Math.sign(dx)||1);return}D.jump(s.i)}}
  a.next-=dt;if(a.next>0)return;a.next=R(...a.think);
  const want={A:3.2,R:s.g.sp.R?3.6:5,B:4.2,C:1.4}[k]||5,inR=k==='A'?ad<4.4&&Math.abs(dy)<1.3:k==='R'?ad<(s.g.sp.R?4.6:6.5)&&Math.abs(dy)<1.1:k==='B'?ad<6:ad<2.1&&Math.abs(dy)<1.7;
  {const n=s.stock.length;if(!s.rel&&c!=null&&n<3&&!F&&(ad>2.4||s.inv>0)&&r()<.12+a.smart*.3){const g=n?grp(s.stock[0]):Object.keys(YAKU).find(k=>grp(c)===k&&s.deck.filter(z=>grp(z)===k).length>2),left=g&&s.deck.some(z=>grp(z)===g);if(g&&grp(c)===g||n&&(!left||r()>a.smart*1.1)){D.jurus(s.i);return}if(n&&left&&r()<a.smart){next(s.i);a.next=.1;return}}}
  if(s.stock.length===3&&ad<(['aka','kasu'].includes(yakuOf(s.stock))?3:7)&&r()<.35+a.smart*.4){D.jurus(s.i);return}
  if(!s.rel&&c!=null&&inR&&f.inv<.1&&r()<a.atk){s.dir=Math.sign(dx)||1;a.mx=s.in.x=0;D.attack(s.i);return}
  if(!s.rel&&!inR&&r()<a.smart*.25)next(s.i);
  const gap=ad-want*(s.rel>0?1.6:.75);a.mx=Math.abs(gap)<.5?0:clp(Math.sign(dx)*Math.sign(gap),-1,1)*(r()<.9?1:-1);if(Math.abs(s.x)>EDGE-.6&&Math.sign(a.mx)===Math.sign(s.x))a.mx=-a.mx;s.in.x=a.mx;
  if(dy>1.2&&ad<4.5&&r()<.6||r()<.07)D.jump(s.i);if(!s.gr&&s.vy<2&&dy>.8&&r()<.7)D.jump(s.i);if(dy<-1.2&&s.y>0&&r()<.5)s.in.down=true}
 /* bot mode 2: jurus kalau siap, kejar kartu yang berguna, selain itu bertarung */
 function bot2(s,dt){const a=s.ai,f=S[1-s.i],dx=f.x-s.x,ad=Math.abs(dx),dy=f.y-s.y;s.in.x=a.mx;s.in.down=false;if(!can(s))return;const J=jur(f);
  if(J){if(J!==a.sj){a.sj=J;a.rj=r()<a.react}if(a.rj&&s.cd<=0&&D.shots.some(q=>q.A===J&&q.t>=q.delay-.12&&(q.home?Math.hypot(q.x-s.x,q.y-s.y-.85)<2:Math.abs(q.x-s.x)<1.6))){D.roll(s.i,r()<.5?1:-1);return}}
  const th=live(f)||D.shots.find(q=>q.by===f.i&&!q.A.j&&Math.abs(q.x-s.x)<3.2);if(th&&th!==a.seen&&(ad<2.6||th.vx)){a.seen=th;if(r()<a.react*.75){if(s.cd<=0&&r()<.5)D.roll(s.i,-Math.sign(dx)||1);else D.jump(s.i);return}}
  a.next-=dt;if(a.next>0)return;a.next=R(...a.think);
  const y=yk(s),dktJ=y&&(s.g.jr?s.g.jr.d<4:['aka','kasu'].includes(y));if(y&&f.inv<.2&&ad<(dktJ?2.8:7)&&r()<.3+a.smart*.6){D.jurus(s.i);return}
  let tx=f.x,ty=f.y,it=null,best=0;for(const q of D.items){const n=isi(s,grp(q.id)).length,l=isi(f,grp(q.id)).length,w=(1+n*1.6*a.smart+(l>1?a.smart:0))/(1.2+Math.abs(q.x-s.x)*.5+Math.abs(q.y-s.y)*.4);if(w>best){best=w;it=q}}
  const kejar=y&&!dktJ?0:it&&best>(ad<2.2?1.1:.42+(1-a.smart)*.35);if(kejar){tx=it.x;ty=it.y}
  if(ad<1.9&&Math.abs(dy)<1.2&&f.inv<.1&&r()<a.atk){s.dir=Math.sign(dx)||1;a.mx=s.in.x=ad<1.5?0:s.dir;D.attack(s.i);if(r()<a.smart)a.next=.05;return}
  if(s.tc<=0&&f.inv<.1&&r()<a.atk*.5){if(s.gr&&Math.abs(dy)<1&&ad>2&&ad<(s.g.rg||7.5)||!s.gr&&ad>1&&ad<(s.g.um||6)){s.dir=Math.sign(dx)||1;if(s.gr)a.mx=s.in.x=0;D.tembak(s.i);return}}
  const ddx=tx-s.x,ddy=ty-s.y;a.mx=Math.abs(ddx)<.35?0:Math.sign(ddx);if(!kejar&&ad<1.3)a.mx=0;s.in.x=a.mx;
  if(ddy>1.2&&Math.abs(ddx)<3.4&&r()<.7||r()<.04)D.jump(s.i);if(!s.gr&&s.vy<2&&ddy>.8&&r()<.7)D.jump(s.i);if(ddy<-1.2&&s.y>0&&Math.abs(ddx)<2)s.in.down=true}
 function step(dt){if(D.over){for(const s of S){s.in.x=0;s.in.down=false;if(s.st!=='stun'||s.i===D.over.w)set(s,'end');phys(s,dt)}return}
  if(D.frz>0){D.frz-=dt;return}D.t+=dt;/* urutan bergantian supaya tidak ada yang diuntungkan */
  for(const s of(D.n=(D.n||0)+1)%2?S:[S[1],S[0]]){s.t+=dt;s.inv-=dt;s.cd-=dt;s.sc-=dt;s.tc-=dt;if(s.rel>0){s.rel-=dt;if(s.rel<=0){s.rel=0;s.deck=urut(s.used,s.i);s.used=[];ev('ready',{i:s.i})}}
   if(s.st==='atk'){const A=s.atk;if(!A.f&&s.t>=A.w){A.f=1;A.j?fireJ(s,A):fire(s,A)}}
   if(s.st!=='idle'&&s.t>=s.dur){if(s.st==='atk')s.ce=D.t;s.atk=null;set(s,'idle')}
   if(s.ai)(m2?bot2:bot)(s,dt);act(s);phys(s,dt)}
  /* badan tidak saling menembus */{const[a,b]=S,dx=b.x-a.x;if(Math.abs(a.y-b.y)<1.2&&Math.abs(dx)<1.15&&a.st!=='roll'&&b.st!=='roll'){const q=(1.15-Math.abs(dx))*.5*Math.min(1,dt*14)*(dx<0?-1:1);a.x=clp(a.x-q,-EDGE,EDGE);b.x=clp(b.x+q,-EDGE,EDGE)}}
  if(m2)kartu2(dt);shots(dt);if(D.t>=LIMIT&&!D.over)end(S[0].hp===S[1].hp?-1:S[0].hp>S[1].hp?0:1)}
 return D}
const TPX=G.HPO_TP={M2,DECK,grp,duel,val,typ,yakuOf,YAKU,GAYA,LV,HP,LIMIT,PLAT,EDGE};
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
/* dek kiri, adu kartu tengah & kanan */
#tp .kd{position:absolute;left:0;right:0;z-index:5;pointer-events:none;overflow:hidden}#tp .kt{position:absolute;left:0;top:0;transform-origin:50% 60%;transition:transform .16s cubic-bezier(.2,.8,.3,1),opacity .14s;border-radius:7px;box-shadow:0 2px 8px #0009}#tp .kt img{width:100%;height:100%;display:block;border-radius:7px;background:#fff}#tp .kt b{position:absolute;right:4px;bottom:4px;min-width:1.5em;height:1.5em;padding:0 .25em;border-radius:.75em;display:grid;place-items:center;background:#1a0d12;border:1.5px solid #fff;font:800 var(--f,16px)/1 system-ui;color:#fff}/* ala KDH (Zaenal): merah = dekat, biru = jauh */#tp .kt .dkt{background:#cf1f2b}#tp .kt .jau{background:#1b5fd0}#tp .kt.cb{animation:tpc .55s infinite alternate}@keyframes tpc{from{box-shadow:0 0 0 2px #ffd34d,0 0 6px #ffb92e}to{box-shadow:0 0 0 3.5px #fff0a0,0 0 10px 2px #ffb92e}}#tp .b4.cb{animation:tpj .55s infinite alternate}
#tp.m2 .kt b,#tp.m2 .kc,#tp.m2 .rz{display:none}#tp .b3 u{position:absolute;inset:0;border-radius:50%;background:conic-gradient(#000b var(--p,0%),transparent 0);pointer-events:none}#tp.m2 .b4 em{display:none}#tp.m2 .b4 b{bottom:auto;top:50%;transform:translateY(-50%)}#tp.m2 .b4:not(.on){opacity:.5}
#tp .kc{position:absolute;z-index:80;font:600 13px/1 system-ui;color:#fbf0dccc;transform:translateX(-50%)}
#tp .rl{position:absolute;z-index:6;border-radius:50%;width:64px;height:64px;margin:-32px;display:grid;place-items:center;font:800 30px/1 system-ui;background:conic-gradient(#ffd34d var(--p,0%),#000a 0);border:3px solid #fff3c4;color:#fff;text-shadow:0 0 4px #000,0 0 4px #000;pointer-events:none}#tp .rl[hidden]{display:none}#tp .rz{position:absolute;z-index:4;touch-action:none;pointer-events:auto}
#tp .b4 em{position:absolute;left:0;right:0;top:9px;display:flex;justify-content:center}#tp .b4 em img,#tp .b4 em i{width:20px;height:32px;border-radius:3px;margin:0 -2px;box-shadow:0 0 0 1px #1c1014}#tp .b4 em i{background:#0004;box-shadow:inset 0 0 0 1.5px #e9b84c77;margin:0 1px;width:15px;height:26px;margin-top:3px}
#tp .js{position:absolute;left:0;top:0;bottom:0;width:48%;touch-action:none}#tp .jb{position:absolute;left:calc(22px + env(safe-area-inset-left));bottom:calc(34px + env(safe-area-inset-bottom));width:136px;height:136px;border-radius:50%;background:#0005;border:2px solid #e9b84c88;pointer-events:none}#tp .jb::before{content:"◀　　　　▶";position:absolute;inset:0;display:grid;place-items:center;color:#e9b84c88;font-size:13px;white-space:nowrap}#tp .jk{position:absolute;left:50%;top:50%;width:62px;height:62px;margin:-31px;border-radius:50%;background:radial-gradient(circle at 40% 32%,#fff0c4,#e9b84c 55%,#a86f1c);box-shadow:0 4px 10px #0008}
/* seperti Mobile Legends: Serang besar di pojok, tiga tombol melingkarinya */
#tp .bt{position:absolute;right:env(safe-area-inset-right);bottom:env(safe-area-inset-bottom);width:210px;height:236px;pointer-events:none}#tp .bt button{position:absolute;border-radius:50%;padding:0;border:2.5px solid #e9b84c;background:#2a0f16;pointer-events:auto;touch-action:none;overflow:hidden;box-shadow:0 4px 10px #0008;font-weight:800;font-size:12px;line-height:1.1}#tp .bt button.dn{transform:scale(.92);filter:brightness(1.35)}
#tp .b1{width:98px;height:98px;right:12px;bottom:16px;border-width:3.5px!important}#tp .b2{width:64px;height:64px;right:128px;bottom:14px}#tp .b3{width:64px;height:64px;right:108px;bottom:92px}#tp .b4{width:70px;height:70px;right:26px;bottom:134px}
#tp .b1{background:radial-gradient(circle at 45% 35%,#c93a34,#6e1219)!important;font-size:14px!important}#tp .b1 svg{width:46px;height:46px;display:block;margin:0 auto}#tp .b1.up{border-color:#fff3a8;box-shadow:0 0 0 4px #ffd34d,0 0 26px #ffbf2e}#tp .b1.no{filter:grayscale(1) brightness(.6)}
#tp .b2 svg,#tp .b3 svg{width:30px;height:30px;display:block;margin:0 auto 1px}
#tp .b4 b{position:absolute;left:0;right:0;bottom:8px}#tp .b4.on{background:radial-gradient(#fff0b0,#f0a020);color:#3a1405;border-color:#fff;animation:tpj .5s infinite alternate}#tp .b4.on b{font:800 17px/1 "Shippori Mincho B1",serif;bottom:7px}@keyframes tpj{to{box-shadow:0 0 26px #ffcf5c}}
#tp .ov{position:absolute;inset:0;z-index:1000;background:#12060ccc;display:grid;place-items:center;padding:16px;overflow:auto;touch-action:pan-y}#tp .ov.akhir{place-items:end center;background:none;padding-bottom:calc(16px + env(safe-area-inset-bottom))}@media(min-aspect-ratio:1/1){#tp .ov.akhir{place-items:center end}#tp .ov.akhir .bx{width:270px}}#tp .bx{width:min(100%,400px);background:#4a1016;border:2px solid #e9b84c;border-radius:16px;padding:18px}
#tp .bx h2{margin:0 0 12px;font-size:26px;line-height:1.2;text-align:center}#tp .bx ul{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:9px}#tp .bx li{display:grid;grid-template-columns:92px 1fr;gap:12px;align-items:center}#tp .bx li b{color:#ffe7a8;text-align:right}
#tp .sg{display:flex;gap:6px;margin:0 0 12px}#tp .sg button{flex:1;min-height:44px;border-radius:10px;border:1.5px solid #e9b84c88;background:#2a0a10}#tp .sg button.on{background:#e9b84c;color:#2a1206;font-weight:700}
#tp .go{width:100%;min-height:52px;border-radius:12px;border:0;background:linear-gradient(#ffe08a,#e39a22);color:#3a1405!important;font-weight:800!important;font-size:18px!important}#tp .gh{width:100%;min-height:46px;margin-top:8px;border-radius:12px;border:1.5px solid #e9b84c;background:none}#tp .bx p{margin:0 0 12px;text-align:center}
#tp .bx h3{margin:0 0 6px;font-size:16px;color:#ffe7a8}#tp .pl{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:0 0 6px}#tp .pl button{padding:4px 0 5px;border-radius:12px;border:2px solid #e9b84c44;background:#2a0a10;min-width:0}#tp .pl img{display:block;width:100%;max-width:58px;margin:0 auto;aspect-ratio:1;object-fit:contain;pointer-events:none}#tp .pl span{display:block;font-size:12px;line-height:1.2}#tp .pl .on{border-color:#ffe08a;background:var(--c)}#tp .pl .on span{font-weight:800;text-shadow:0 1px 3px #000}#tp .bx p.sf{margin:0 0 12px;text-align:left;font-size:14px}#tp .kol+.sg{margin-top:14px}#tp .dua{display:grid;grid-template-columns:1fr 1fr;gap:8px}
@media(min-aspect-ratio:1/1){#tp .plh .bx{width:min(720px,100%);max-width:none}#tp .kol{display:grid;grid-template-columns:1fr 1fr;gap:18px}#tp .plh .kol+.sg{margin-top:2px}#tp .pn{position:absolute;left:0;right:0;bottom:0;background:none;border:0;pointer-events:none}#tp .js{pointer-events:auto}#tp .ti{top:12%}}`;
/* gerak badan tiap pet. Titik kunci [saat, pose]: saat 0–1 siap-siap, 1–2 menyerang, 2–3 pulih.
   r salto (radian, searah hadap), spin putar badan, up angkat badan depan, nd kepala, fl fr kaki depan, bl br kaki belakang, tl ekor lurus, tw ekor ke samping, ox oy geser, sq gepeng */
const PI2=6.283,Z0={r:0,spin:0,up:0,nd:0,hy:0,hz:0,fl:0,fr:0,bl:0,br:0,tl:0,tw:0,ox:0,oy:0,sq:1,wg:0,dr:0,sit:0};/* wg sayap Hisui, dr + sit tepuk perut Donguri */
const ball={nd:.75,fl:-1.5,fr:-1.5,bl:-1.3,br:-1.3,tl:-1},leap={fl:-1.6,fr:-1.35,bl:1.2,br:1,tl:1};
const ANIM={yuki:{
 A:[/* terkam */[[.8,{up:-.35,nd:-.2,ox:-.25,sq:.86,tl:-.6}],[1.1,{...leap,r:-.12,oy:.35,sq:1.08}],[1.9,{...leap,fl:-.9,r:.2,oy:.15}],[2.3,{up:-.2,sq:.9}]],
    /* salto, ekor menyabet */[[.8,{up:.35,fl:-.5,ox:-.2}],[1.1,{r:.8,oy:.45,...leap}],[1.9,{r:PI2-.4,oy:.45,...leap}],[2.2,{r:PI2,sq:.86}],[3,{r:PI2}]],
    /* putaran bor */[[.9,{up:-.4,sq:.84,ox:-.35}],[1.1,{...leap,oy:.4,spin:1}],[2,{...leap,oy:.3,spin:PI2*2}],[2.4,{spin:PI2*2,up:.4,fl:-.7}],[3,{spin:PI2*2}]]],
 R:[/* kibas ekor memutar */[[.8,{spin:-.9,tl:.6,tw:.6,up:-.15}],[1.6,{spin:PI2*.75,tl:1,tw:-.8,oy:.18}],[2.4,{spin:PI2,tl:.3}],[3,{spin:PI2}]],
    /* cakar dari atas */[[.8,{up:1.05,fl:-1.7,fr:-.5,ox:-.15}],[1.5,{up:-.3,fl:.6,fr:-.8,nd:.25,ox:.3}],[2.3,{up:-.1}]],
    /* salto ke belakang */[[.7,{up:-.3,sq:.82}],[1.3,{r:-2.6,oy:1.1,...leap}],[2.3,{r:-PI2,oy:.25}],[2.6,{r:-PI2,sq:.86}],[3,{r:-PI2}]]],
 B:[/* melolong ke bulan */[[.7,{up:.5,nd:-1,tl:.4,sq:1.05}],[2,{up:.62,nd:-1.15,tl:.5,sq:1.08}],[2.6,{up:.1,nd:-.2}]],
    /* menari di dua kaki */[[.4,{up:1.15,fl:-1.2,fr:-1.2,nd:-.4}],[1.2,{up:1.2,fl:-1.7,fr:-1.7,nd:-.5,spin:PI2,oy:.2}],[2,{up:1.1,fl:-1.7,fr:-1.7,spin:PI2,nd:-.4}],[3,{spin:PI2}]],
    /* melayang memutar */[[.5,{up:.7,oy:.9,fl:-1,fr:-1,nd:-.6}],[1.3,{up:.8,oy:1.2,spin:PI2*2,fl:-1.4,fr:-1.4,nd:-.8,tl:.8}],[2.1,{up:.5,oy:.7,spin:PI2*2,nd:-.4}],[3,{spin:PI2*2}]]],
 C:[/* hentak kaki depan */[[.8,{up:.95,fl:-1,fr:-1,oy:.25}],[1.2,{up:-.2,sq:.8,fl:.1,fr:.1}],[2,{up:-.1,sq:.95}]],
    /* berdiri tangan, kaki belakang memutar */[[.8,{up:-.9,bl:1.2,br:.6}],[1.1,{up:-1.15,bl:1.4,br:.9,oy:.15}],[2,{up:-1.1,bl:.9,br:1.4,spin:PI2,oy:.15}],[2.6,{spin:PI2,up:-.2}],[3,{spin:PI2}]],
    /* pusaran ekor */[[.6,{sq:.8,spin:-.7}],[2.1,{spin:PI2*2,tl:1,oy:.35,sq:1.05}],[2.5,{spin:PI2*2,sq:.86}],[3,{spin:PI2*2}]]]},
mikan:{
 A:[/* bola guling */[[.8,{...ball,r:-.8,sq:.88}],[2,{...ball,r:PI2*2}],[2.4,{r:PI2*2,up:.35,fl:-.6}],[3,{r:PI2*2}]],
    /* seruduk */[[.8,{up:-.25,nd:.9,ox:-.4,bl:.5}],[1.1,{nd:.95,up:-.15,fl:-1.2,fr:.6,bl:1,br:-.6,ox:.2}],[1.45,{nd:.95,fl:.6,fr:-1.2,bl:-.6,br:1,oy:.12}],[1.9,{nd:-.5,up:.5,fl:-1.2,fr:-.6}],[2.5,{nd:-.1}]],
    /* bola memantul */[[.8,{...ball,r:-1.4,sq:.8}],[1.3,{...ball,r:PI2,oy:.85}],[1.65,{...ball,r:PI2*1.6,oy:.05,sq:.8}],[2.1,{...ball,r:PI2*2.6,oy:.7}],[2.6,{r:PI2*3,sq:.84}],[3,{r:PI2*3}]]],
 R:[/* tendang ke belakang */[[.8,{spin:3.1416,up:-.2}],[1.4,{spin:3.1416,up:-.75,bl:1.5,br:1.5,nd:-.3,oy:.15}],[2.2,{spin:3.1416}],[2.9,{spin:PI2}],[3,{spin:PI2}]],
    /* lempar pakai mulut */[[.8,{nd:.85,hz:.4,up:-.35,ox:-.2}],[1.4,{nd:-.8,hz:-.3,up:.55,fl:-.8,ox:.2}],[2.4,{nd:-.2}]],
    /* salto sambil menendang */[[.7,{sq:.8,up:-.2}],[1.4,{r:-3.4,oy:.9,bl:1.5,br:1.5,fl:-1}],[2.3,{r:-PI2,oy:.1}],[2.6,{r:-PI2,sq:.82}],[3,{r:-PI2}]]],
 B:[/* loncat, jatuh perut dulu */[[.3,{up:.6,fl:-1.4,fr:-1.4,sq:1.12}],[.75,{up:0,fl:-1.5,fr:-1.5,bl:1.4,br:1.4}],[1.15,{up:0,fl:-1.4,fr:-1.4,bl:1.4,br:1.4,sq:.55}],[2,{fl:-1.2,fr:-1.2,bl:1.2,br:1.2,sq:.72}],[2.6,{sq:1.08}]],
    /* menukik kepala dulu */[[.3,{r:-.5,sq:1.12,...leap}],[.95,{r:1.5,...leap}],[1.2,{r:1.5,sq:.86,oy:.25}],[2.1,{r:1.5,bl:.8,br:1.4,oy:.2}],[2.8,{r:0}]],
    /* bola meteor */[[.3,{...ball,r:0}],[1.05,{...ball,r:PI2*3}],[1.25,{r:PI2*3,sq:.55,fl:-1.4,fr:-1.4,bl:1.4,br:1.4}],[2.2,{r:PI2*3,sq:.8}],[3,{r:PI2*3}]]],
 C:[/* geleng kibas air */[[.6,{up:-.15,hz:.3}],[1.1,{hz:-.7,tw:1,spin:.5,sq:1.08}],[1.4,{hz:.7,tw:-1,spin:-.5}],[1.7,{hz:-.7,tw:1,spin:.5}],[2,{hz:.7,tw:-1,spin:-.5}],[2.5,{hz:0}]],
    /* tepuk perut di dua kaki */[[.7,{up:1.2,fl:-.3,fr:-.3}],[1.2,{up:1.25,fl:-1.7,fr:-1.7,nd:-.5,oy:.3}],[1.6,{up:1.2,fl:-.4,fr:-.4}],[2,{up:1.2,fl:-1.7,fr:-1.7,nd:-.5}],[2.6,{sq:.86}]],
    /* gasing */[[.6,{up:-.5,spin:-.8,sq:.85}],[2.2,{up:-.95,bl:1.4,br:1.4,spin:PI2*3,oy:.2}],[2.6,{spin:PI2*3,sq:.86}],[3,{spin:PI2*3}]]]}};
ANIM.yuki.P=[ANIM.yuki.R[1],ANIM.yuki.R[0]];ANIM.mikan.P=[ANIM.mikan.A[1],ANIM.mikan.C[1]];/* mode 2: dua pukulan pembuka */
/* Donguri: berat & jenaka, serba perut. Mochi: cepat, serba cakar. Hisui: serba sayap & paruh */
const drum={sit:1,dr:1,up:.1};
ANIM.donguri={
 P:[/* dorong perut */[[.8,{up:.8,ox:-.25,fl:-.4,fr:-.4,sq:1.05}],[1.4,{up:1.05,ox:.5,fl:-1.7,fr:-1.7,nd:-.35,sq:.9}],[2.3,{up:.4}]],/* tampar dua tangan */[[.8,{up:1.2,fl:-2,fr:-2,oy:.15}],[1.4,{up:-.15,fl:.3,fr:.3,ox:.35,sq:.86}],[2.3,{up:-.05}]]],
 A:[/* sumo */[[.8,{up:-.2,sq:.78,ox:-.3,nd:.3}],[1.1,{up:.75,fl:-1.7,fr:-1.5,nd:-.2,ox:.25}],[1.5,{up:.75,fl:-1.4,fr:-1.8,oy:.12}],[2,{up:.75,fl:-1.7,fr:-1.5}],[2.5,{sq:.9}]],
    /* meluncur di atas perut */[[.8,{up:.5,oy:.3,fl:-1.2,fr:-1.2}],[1.15,{fl:-1.5,fr:-1.5,bl:1.4,br:1.4,oy:-.12,tl:.6}],[2,{fl:-1.5,fr:-1.5,bl:1.4,br:1.4,oy:-.12,tl:1,nd:-.4}],[2.6,{sq:.88}]],
    /* berputar sambil merentang */[[.8,{up:.9,spin:-.8,sq:.88}],[2,{up:1.05,spin:PI2*2,fl:-1.5,fr:-1.5,oy:.1}],[2.5,{spin:PI2*2,hz:.3}],[3,{spin:PI2*2}]]],
 R:[/* lempar dari atas kepala */[[.8,{up:1.15,fl:-2.5,fr:-.4,ox:-.2,nd:-.3}],[1.5,{up:.3,fl:.3,fr:-.6,ox:.25}],[2.4,{up:.05}]],
    /* sundul */[[.8,{up:.4,nd:-.8,ox:-.25}],[1.4,{up:-.15,nd:.8,ox:.3}],[2.4,{nd:.1}]],
    /* pukul pakai ekor */[[.8,{spin:-1.1,tl:.3,sq:.92}],[1.6,{spin:PI2,tl:1,tw:-.9}],[2.4,{spin:PI2}],[3,{spin:PI2}]]],
 B:[/* berubah jadi ceret, jatuh */[[.4,{...ball,sq:.8}],[1,{...ball,sq:.9}],[1.2,{sq:.55}],[2.2,{sq:.85}]],[[.4,{...ball,sq:.8}],[1,{...ball,sq:.9}],[1.2,{sq:.55}],[2.2,{sq:.85}]],[[.4,{...ball,sq:.8}],[1,{...ball,sq:.9}],[1.2,{sq:.55}],[2.2,{sq:.85}]]],
 C:[/* tepuk perut */[[.5,drum],[2.2,drum],[2.6,{}]],/* hentak sumo */[[.8,{up:.35,hz:.5,oy:.4,bl:.6}],[1.15,{sq:.68,hz:-.1}],[2,{sq:.85}]],/* loncat jatuh duduk */[[.7,{oy:.75,up:.4,fl:-1.4,fr:-1.4}],[1.15,{sit:1,sq:.68}],[2.1,{sit:1,sq:.92}],[2.6,{}]]]};
ANIM.mochi={
 P:[/* cakar kanan */[[.7,{up:.35,fr:.3,ox:-.12}],[1.35,{up:.45,fr:-1.95,ox:.4,hz:-.2,spin:.35}],[2.2,{up:.1}]],/* cakar kiri */[[.7,{up:.4,fl:.3}],[1.35,{up:.5,fl:-1.95,ox:.42,hz:.2,spin:-.35}],[2.2,{up:.1}]]],
 A:[/* intai lalu terkam */[[.35,{up:-.32,sq:.78,tw:.7,tl:.5}],[.8,{up:-.32,sq:.74,tw:-.7,tl:.5,ox:-.3}],[1.1,{...leap,oy:.3,sq:1.12}],[2,{...leap,fl:-1.9,fr:-1.9,up:.15,oy:.15}],[2.4,{up:-.2,sq:.88}]],
    /* salto samping bercakar */[[.8,{sq:.78,up:-.2}],[2,{r:PI2,oy:.6,fl:-1.9,fr:-1.9,bl:.8,br:.8}],[2.4,{r:PI2,sq:.86}],[3,{r:PI2}]],
    /* lari rendah, sabet naik */[[.8,{up:-.35,sq:.8,ox:-.35}],[1.4,{up:-.25,fl:-1.4,fr:.6,bl:.9,br:-.7}],[1.9,{up:.9,fl:-1.9,fr:-1.2,oy:.3}],[2.5,{up:.1}]]],
 R:[/* tepak temari */[[.8,{up:.3,fr:.7,spin:-.4,ox:-.1}],[1.4,{up:.15,fr:-1.7,spin:.4,ox:.2}],[2.3,{}]],
    /* sabet ekor */[[.8,{spin:2.4,tl:.7,tw:.8}],[1.5,{spin:PI2,tl:1,tw:-.9}],[2.4,{spin:PI2}],[3,{spin:PI2}]],
    /* dorong dua kaki depan */[[.8,{up:1.1,fl:-.6,fr:-.6,ox:-.2}],[1.4,{up:.2,fl:-1.6,fr:-1.6,ox:.3}],[2.3,{}]]],
 B:[/* menukik mencakar */[[.4,{up:.7,fl:-2,fr:-2,...{oy:.2}}],[1,{r:.75,fl:-1.9,fr:-1.9,bl:1.2,br:1.2}],[1.3,{sq:.7,fl:-.6,fr:-.6}],[2.3,{sq:.92}]],
    /* gasing menukik */[[.95,{r:PI2*2,...leap}],[1.2,{r:PI2*2,sq:.68}],[2.2,{r:PI2*2,sq:.9}],[3,{r:PI2*2}]],
    /* tumit */[[.5,{r:-2.6,bl:1.4,br:1.4}],[1,{r:-PI2,bl:-.6,br:-.6}],[1.25,{r:-PI2,sq:.7}],[2.3,{r:-PI2}],[3,{r:-PI2}]]],
 C:[/* cakar bertubi */[[.6,{up:.7,fl:-.4,fr:-.4}],[1.15,{up:.8,fl:-2,fr:-.3,ox:.15}],[1.4,{up:.8,fl:-.3,fr:-2,ox:.2}],[1.65,{up:.8,fl:-2,fr:-.3,ox:.25}],[2,{up:.8,fl:-.3,fr:-2,ox:.3}],[2.6,{}]],
    /* pusaran cakar */[[.6,{sq:.78,spin:-.8}],[2.1,{spin:PI2*3,fl:-1.7,fr:-1.7,up:.3,oy:.35}],[2.5,{spin:PI2*3,sq:.86}],[3,{spin:PI2*3}]],
    /* tendang salto */[[.6,{sq:.78}],[1.9,{r:-PI2,oy:1.1,bl:1.5,br:1.5}],[2.4,{r:-PI2,sq:.84}],[3,{r:-PI2}]]]};
ANIM.hisui={
 P:[/* patuk */[[.7,{up:.4,nd:-.5,ox:-.15}],[1.3,{up:-.75,nd:.5,ox:.45,wg:.4}],[2.2,{}]],/* tampar sayap */[[.7,{spin:-1.1,wg:.5}],[1.5,{spin:1.3,wg:1,ox:.25,oy:.1}],[2.4,{wg:.2}]]],
 A:[/* terbang menusuk */[[.8,{up:.35,wg:1,ox:-.3,oy:.2}],[1.15,{up:-1.15,wg:1,oy:.45,nd:-.1}],[2,{up:-1.15,wg:1,oy:.35}],[2.5,{up:.35,wg:1}]],
    /* bor */[[.8,{up:.3,wg:.6,sq:.86}],[1.1,{up:-1.2,oy:.45,spin:1}],[2,{up:-1.2,oy:.4,spin:PI2*3}],[2.5,{spin:PI2*3,wg:1,up:.3}],[3,{spin:PI2*3}]],
    /* putaran penuh */[[.8,{sq:.84,wg:.8}],[2,{r:PI2,oy:.7,wg:1}],[2.4,{r:PI2,wg:1,sq:.9}],[3,{r:PI2}]]],
 R:[/* kibas dua sayap */[[.8,{up:.5,wg:1,nd:-.3,oy:.15,ox:-.15}],[1.5,{up:-.45,wg:1,ox:.2}],[2.4,{wg:.2}]],
    /* berputar melepas bulu */[[.8,{spin:-1,wg:.7}],[1.6,{spin:PI2,wg:1,oy:.3}],[2.4,{spin:PI2}],[3,{spin:PI2}]],
    /* loncat mundur */[[.7,{sq:.8,wg:.6}],[1.4,{oy:.7,ox:-.3,up:.4,wg:1}],[2.3,{oy:.1,wg:.6}]]],
 B:[/* berputar membuat angin */[[.9,{spin:PI2,wg:1,oy:.2}],[2,{spin:PI2*3,wg:1,oy:.35}],[2.6,{spin:PI2*3,wg:1}],[3,{spin:PI2*3}]],[[.9,{up:.7,wg:1,nd:-.6,oy:.2}],[1.4,{up:-.6,wg:1,nd:.2}],[2.4,{wg:.6}]],[[.9,{spin:-PI2,wg:1,oy:.3}],[2,{spin:-PI2*3,wg:1,oy:.3}],[3,{spin:-PI2*3}]]],
 C:[/* hempas angin */[[.7,{up:.6,wg:1,oy:.35,nd:-.4}],[1.3,{up:-.5,wg:1,oy:.25,ox:.2}],[2,{up:.1,wg:1,oy:.1}]],/* pusaran */[[.6,{spin:-.8,sq:.84}],[2.1,{spin:PI2*2,wg:1,oy:.45}],[2.5,{spin:PI2*2}],[3,{spin:PI2*2}]],/* tendang jungkir */[[.6,{sq:.8}],[1.9,{r:-PI2,oy:1,wg:1}],[2.4,{r:-PI2,sq:.86}],[3,{r:-PI2}]]]};
/* pose di luar menyerang: u = 0–1 atau detik; w = Math.sin, T = jam layar, s = petarung */
const MOV={donguri:{
  win:(u,T,w)=>u<.5?{sit:1,dr:1}:{up:1.1,fl:-1.7-.4*w(T*14),fr:-1.7+.4*w(T*14),hz:.25*w(T*7),oy:Math.abs(w(T*7))*.25},
  kal:(k,T,w)=>({nd:.45*k,hz:-.12*k,sq:1-.05*k+.012*w(T*3)}),
  jur:u=>u<.75?{up:1.2*u,sq:1+.12*u}:{sit:1,dr:1,oy:.04},
  roll:u=>({...ball,r:u*PI2,sq:.8}),dbl:u=>({spin:u*PI2,up:.4,fl:-1.5,fr:-1.5,bl:.6,br:.6}),
  air:(s,T,w)=>({up:cl(s.vy*.03,-.25,.35),fl:-1.2+w(T*20)*.3,fr:-1.2-w(T*20)*.3,bl:.7,br:.7,sq:1+cl(s.vy*.01,-.06,.08)}),
  run:(T,w)=>({oy:.13*Math.abs(w(T*7)),hz:.13*w(T*7),up:.12,tw:-.4*w(T*7)}),
  idle:(t,T,w)=>t>1.2&&t%4.5<2?{sit:1,dr:1}:{hz:.07*w(T*2),sq:1+.02*w(T*3),tw:.25*w(T*1.6)}},
 mochi:{
  win:(u,T,w)=>u<.6?{r:-u/.6*PI2,oy:w(u/.6*3.14)*1.5,...leap}:{up:.55,fr:-1.9+.45*w(T*13),nd:-.1,hz:.15,tw:.5*w(T*6)},
  kal:(k,T,w)=>({nd:.25*k,hy:.35*k,hz:.16*k,tl:-.6*k,tw:.6*w(T*2.6)}),
  jur:u=>u<1?{up:-.35*Math.min(1,u*2),sq:.8,tl:1,tw:w0(u*30)*.7,ox:-.3*u}:{up:.8,fl:-1.2-.9*w0(u*46),fr:-1.2+.9*w0(u*46),ox:.15,spin:.3*w0(u*46)},
  roll:u=>({...leap,r:u*PI2,oy:.25*w0(u*3.14)}),dbl:u=>({r:-u*PI2,...leap,tl:.4}),
  air:(s,T,w)=>({up:cl(s.vy*.05,-.55,.6),fl:-1.2,fr:-.9,bl:.9,br:.7,tl:.7,tw:.4*w(T*8)}),
  run:(T,w)=>({up:.13*w(T*16),oy:.08*Math.abs(w(T*8)),nd:-.05,tl:.8,tw:.2*w(T*8)}),
  idle:(t,T,w)=>t>1.2&&t%4.2<2.1?{sit:1,fr:-1.6+.5*w(T*6),nd:.3+.12*w(T*6),hz:.18}:{up:-.12,nd:-.1,tw:.7*w(T*2.4),tl:.3}},
 hisui:{
  win:(u,T,w)=>u<.6?{spin:u/.6*PI2,oy:w(u/.6*3.14)*1.3,wg:1}:{wg:1,up:.25,nd:-.5,hz:.2*w(T*9)},
  kal:(k,T,w)=>({nd:.55*k,up:-.12*k,hz:.1*k,sq:1-.03*k}),
  jur:u=>u<1?{wg:1,oy:Math.min(1,u*1.5)*1.1,up:.35,nd:-.5,spin:u*u*PI2*3}:{wg:1,oy:.8,up:-.45,nd:.1,spin:PI2*3},
  roll:u=>({spin:u*PI2,wg:.8,oy:.35*w0(u*3.14),up:-.7}),dbl:u=>({wg:1,up:.25,oy:.05}),
  air:(s,T,w)=>({wg:s.vy<3?1:.6,up:cl(s.vy*.04,-.5,.4),nd:-.1}),
  run:(T,w)=>({up:-.35,nd:.15+.2*w(T*14),wg:.3,oy:.07*Math.abs(w(T*9))}),
  idle:(t,T,w)=>t>1.3&&t%4<1.6?{hz:.45*w(T*4),nd:.1,hy:.3*w(T*2)}:{nd:.12*w(T*6),up:.03*w(T*3)}}};
const w0=Math.sin;
const kf=(L,p)=>{let a=0,A=Z0;for(const[b,q]of L){const B={...Z0,...q};if(p<b){const u=(p-a)/(b-a),k=u*u*(3-2*u),o={};for(const n in Z0)o[n]=A[n]+(B[n]-A[n])*k;return o}a=b;A=B}if(a>=3)return A;const u=Math.min(1,(p-a)/(3-a)),k=u*u*(3-2*u),o={};for(const n in Z0)o[n]=A[n]+((/^(r|spin)$/.test(n)?Math.round(A[n]/PI2)*PI2:Z0[n])-A[n])*k;return o};
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,R=(a,b)=>a+Math.random()*(b-a);
const LVN={mudah:'Mudah',normal:'Normal',sulit:'Sulit'};let cur=null;
/* o: mode 1|2, pet = HPO_PET, snd = HPO_SND, done() saat ditutup */
function open(o={}){if(cur)cur.close();if(!document.getElementById('tpcss')){const s=document.createElement('style');s.id='tpcss';s.textContent=CSS;document.head.appendChild(s)}
 const m2=o.mode===2,LK=m2?'hpo-tp-lv2':'hpo-tp-lv',PETS=['yuki','mikan'],COL=[[],[]],WRN={yuki:['#9fe4ff','#4aa8ea','#e9fbff'],mikan:['#ffb45a','#f0641e','#fff0c8'],donguri:['#cfe77c','#6f9f28','#f8ffe0'],mochi:['#ffb3d2','#ea5590','#fff0f6'],hisui:['#83f0dc','#18a392','#e6fffa']},snd=(n,a)=>{try{o.snd&&(a!==undefined?o.snd.playArg(n,a):o.snd.play(n))}catch(e){}},vib=p=>{try{o.snd&&o.snd.vib&&o.snd.vib(p)}catch(e){}};
 const el=document.createElement('div');el.id='tp';if(m2)el.className='m2';el.setAttribute('translate','no');el.setAttribute('role','dialog');el.setAttribute('aria-label','Tarung Pet');
 const hp=(i,c)=>`<div class="tph ${c}"><b><span>${GAYA[PETS[i]].n}</span></b><div class="tpb"><i class="g"></i><i class="v"></i></div></div>`;
 el.innerHTML=`<div class="st"><canvas class="l" style="z-index:0"></canvas><div class="pt" style="z-index:2"></div><canvas class="l" style="z-index:3"></canvas><div class="hud">${hp(0,'')}<button class="x" aria-label="Jeda">❚❚</button>${hp(1,'r')}</div><div class="ti"><b></b><span></span></div></div>
 <div class="pn"><div class="js"><div class="jb"><div class="jk"></div></div></div><div class="bt"><button class="b1" data-k="atk" aria-label="Serang"><svg viewBox="0 0 24 24" fill="none" stroke="#fff0c8" stroke-width="2.6" stroke-linecap="round"><path d="M7 3c-.5 6-1.500 11-4 17M13.500 3c-.5 6-1.500 12-4 18M20 4c-.5 6-1.500 11-4 16"/></svg>Serang</button><button class="b2" data-k="jump"><svg viewBox="0 0 24 24" fill="none" stroke="#ffe7a8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l7-7 7 7M5 20l7-7 7 7"/></svg>Lompat</button><button class="b3" data-k="next"><svg viewBox="0 0 24 24" fill="none" stroke="#ffe7a8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h14l-4-4M20 15H6l4 4"/></svg>Ganti</button><button class="b4" data-k="jur"><em></em><b>Simpan</b></button></div><div class="rz"></div><div class="kd"><span class="kc"></span></div><div class="rl" hidden>↻</div></div>`;
 if(m2)el.querySelector('.b3').innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="#ffe7a8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h11M10 5c6 1 9 4 10 7-1 3-4 6-10 7 4-4 4-10 0-14z"/></svg>Tembak<u></u>`;
 document.body.appendChild(el);const of=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';
 const $=s=>el.querySelector(s),st=$('.st'),[cB,cX]=el.querySelectorAll('canvas'),B=cB.getContext('2d'),X=cX.getContext('2d'),pt=$('.pt'),ti=$('.ti'),b1=$('.b1'),dk=$('.kd'),kc=$('.kc'),rl=$('.rl'),rz=$('.rz'),pn=$('.pn'),b4=$('.b4'),jb=$('.jb'),jk=$('.jk');
 let W=0,H=0,dpr=1,K=40,cx=0,GY=0,SZ=130,sky=null,stage=null,SK=1,D=null,lv='normal',dead=false,paused=true,raf=0,last=0,T=0,stop=0,slow=1,slowT=0,shake=0,flash=0,dim=0,FX=[],P=[null,null],loadN=0,endT=0,acc=0;
 const LSG=(k,v)=>{try{return v?localStorage.setItem(k,v):localStorage.getItem(k)}catch(e){return null}};if(m2){const a=(LSG('hpo-tp-pet')||'').split(',');if(a.length===2&&a[0]!==a[1]&&a.every(k=>GAYA[k]))a.forEach((k,i)=>PETS[i]=k)}
 try{lv=LV[localStorage.getItem(LK)]?localStorage.getItem(LK):'normal'}catch(e){}
 const IM={},img=id=>{if(!IM[id]){const i=IM[id]=new Image();i.src=`cards/${id}.webp`}return IM[id]};DECK.forEach(img);
 const V=[0,1].map(()=>({yaw:0,rot:0,sq:1,sqv:0,run:0,r:0,spin:0,idle:0,air:9,dbl:0,free:0,q:{...Z0}}));
 const sc=(x,y)=>[W/2+(x-cx)*K,GY-y*K];
 /* ---------- latar: langit (tetap), bukit (paralaks), panggung kuil (dunia) ---------- */
 const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*dpr));c.height=Math.max(1,Math.round(h*dpr));const g=c.getContext('2d');g.scale(dpr,dpr);return[c,g]};
 const HW=22,SW=19,SH=11,SB=3.2;let hills=null;
 function size(){const r=st.getBoundingClientRect();W=r.width;H=r.height;if(!W||!H)return;dpr=Math.min(2,devicePixelRatio||1);[cB,cX].forEach(c=>{c.width=W*dpr;c.height=H*dpr;c.getContext('2d').setTransform(dpr,0,0,dpr,0,0)});GY=W>H?H*.7:H*.71;build();if(D)row(1)}
 const kh=()=>m2&&W>H?(GY-56)/5.35:H/8,kmax=()=>Math.min(W/7.4,kh()),kmin=()=>Math.min(W/11.4,kh());/* mode 2 rebah: kartu di panggung atas harus terlihat di bawah bar nyawa */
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
   if(s.atk&&s.atk.k==='B'&&!s.atk.f&&PETS[s.i]!=='hisui')tele(s.atk.tx,s.atk.slam?1.4:.95,s.t/s.atk.w,COL[s.i],s.atk.ty)});
  for(const q of D.shots)if(q.k==='pil'&&q.t<q.delay&&q.t>q.delay-.34)tele(q.x,q.r,1-(q.delay-q.t)/.34,COL[q.by])}
 /* tanda di lantai sebelum cahaya jatuh, supaya bisa dihindari */
 const tele=(x,r,u,c,y=0)=>{const p=sc(x,y);B.save();B.globalAlpha=.35+.6*u;B.fillStyle=c[1];B.beginPath();B.ellipse(p[0],p[1],r*K*u,r*K*.2*u,0,0,7);B.fill();B.strokeStyle=c[2];B.lineWidth=2;B.beginPath();B.ellipse(p[0],p[1],r*K,r*K*.2,0,0,7);B.stroke();if(c!==COL[1]){B.globalAlpha=.16*u;B.fillStyle=c[0];B.fillRect(p[0]-r*K*.5,0,r*K,p[1])}B.restore()};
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
   else if(p.k==='dpt'){/* kartu diambil: naik di atas pet, berputar 3D dengan punggung merah-emas seperti animasi hadiah, lalu mengecil */
    const[qx,qy]=sc(p.s.x,p.s.y),e=1-Math.pow(1-Math.min(1,u/.72),2.4),z=u>.8?1-(u-.8)/.2:Math.min(1,.65+u*3),a=(1-e)*Math.PI*5,co=Math.cos(a),w=K*.92*z,h=w/.62,R=w*1.7,cy=qy-K*(1.9+1.1*Math.min(1,u*2.6));
    X.save();X.translate(qx,cy);X.globalAlpha=1;X.globalCompositeOperation='lighter';const g=X.createRadialGradient(0,0,w*.2,0,0,R);g.addColorStop(0,'rgba(255,215,110,.85)');g.addColorStop(.5,'rgba(255,170,40,.32)');g.addColorStop(1,'rgba(255,160,30,0)');X.fillStyle=g;X.beginPath();X.arc(0,0,R,0,7);X.fill();
    X.fillStyle='rgba(255,220,120,.26)';for(let k=0;k<8;k++){const b=p.t*2.4+k*Math.PI/4;X.beginPath();X.moveTo(0,0);X.arc(0,0,R*1.1,b-.1,b+.1);X.fill()}
    X.globalCompositeOperation='source-over';X.transform(Math.max(.05,Math.abs(co)),Math.sin(a)*.1,0,1,0,0);const m=K*.05;X.fillStyle='#ffd24a';X.beginPath();X.roundRect(-w/2-m,-h/2-m,w+m*2,h+m*2,K*.09);X.fill();
    if(co>=0)X.drawImage(img(p.id),-w/2,-h/2,w,h);else{X.fillStyle='#8e1b1f';X.fillRect(-w/2,-h/2,w,h);X.fillStyle='#f6d36b';X.font=`800 ${w*.6}px "Shippori Mincho B1",serif`;X.textAlign='center';X.textBaseline='middle';X.fillText('花',0,0)}
    X.fillStyle=`rgba(255,250,220,${.5*(1-Math.abs(co))})`;X.fillRect(-w/2,-h/2,w,h);X.restore()}
   else if(p.k==='up'){const w=K*.8*(1-u*.5);X.drawImage(img(p.id),x-w/2,y-w/1.24,w,w/.62)}
   X.globalAlpha=1}FX=FX.filter(p=>p.t<p.l)}
 const card=(id,x,y,w,rot,glow)=>{const im=img(id),h=w/.62;X.save();X.translate(x,y);X.rotate(rot);X.shadowColor=glow;X.shadowBlur=14;X.fillStyle='#1c1014';X.fillRect(-w/2-1.5,-h/2-1.5,w+3,h+3);X.shadowBlur=0;if(im.complete&&im.naturalWidth)X.drawImage(im,-w/2,-h/2,w,h);X.restore()};
 const beam=(x,r,u,c)=>{const p=sc(x,0),w=r*K*1.15*(u<.25?u*4:1-Math.max(0,u-.7)*2.2),g=X.createLinearGradient(p[0]-w,0,p[0]+w,0);g.addColorStop(0,c[1]+'00');g.addColorStop(.28,c[0]+'bb');g.addColorStop(.5,'#fffef4');g.addColorStop(.72,c[0]+'bb');g.addColorStop(1,c[1]+'00');X.save();X.globalCompositeOperation='lighter';X.fillStyle=g;X.fillRect(p[0]-w,0,w*2,p[1]);X.beginPath();X.ellipse(p[0],p[1],w,w*.2,0,0,3.1416);X.fill();X.restore()};
 function drawShots(){for(const q of D.shots){const c=COL[q.by],A=q.A;if(q.t<q.delay&&q.k!=='crd'&&q.k!=='pit')continue;const x=q.own?q.own.x:q.x,y=q.own?q.own.y+.85:q.y,[px,py]=sc(x,y),u=cl((q.t-q.delay)/q.life);
   const pid=PETS[q.by];if(q.k==='das'&&pid==='mikan'){/* Mikan: roda api */X.save();X.globalCompositeOperation='lighter';const R0=K*1.02,cy=py-V[q.by].q.oy*K;for(let i=0;i<9;i++){const a=i*.698+T*22*A.dir,l=1.05+.35*Math.sin(i*2.3+T*30);X.fillStyle=(i%3?c[1]:c[0])+'aa';X.beginPath();X.moveTo(px+Math.cos(a)*R0*.6,cy+Math.sin(a)*R0*.6);X.quadraticCurveTo(px+Math.cos(a+.1*A.dir)*R0*1.2,cy+Math.sin(a+.1*A.dir)*R0*1.2,px+Math.cos(a-.55*A.dir)*R0*l*1.15,cy+Math.sin(a-.55*A.dir)*R0*l*1.15);X.quadraticCurveTo(px+Math.cos(a-.3*A.dir)*R0*.9,cy+Math.sin(a-.3*A.dir)*R0*.9,px+Math.cos(a-.45*A.dir)*R0*.6,cy+Math.sin(a-.45*A.dir)*R0*.6);X.fill()}X.restore();for(let i=0;i<2;i++)add('spark',{x:x-A.dir*.7,y:q.own.y+R(.1,.9),vx:-A.dir*R(2,6),vy:R(.5,4),g:-6,l:.4,c:c[i]})}
   else if(q.k==='das'){const d=A.dir;X.save();X.globalCompositeOperation='lighter';for(let i=0;i<4;i++){const l=K*(1.5+i*.65),g=X.createLinearGradient(px-d*l,0,px+d*K*.9,0);g.addColorStop(0,c[1]+'00');g.addColorStop(1,(i%2?c[2]:c[1])+'99');X.fillStyle=g;X.beginPath();X.moveTo(px+d*K*(1.05-i*.1),py);X.quadraticCurveTo(px,py-K*(.95-i*.17),px-d*l,py+(i-1.5)*K*.24);X.quadraticCurveTo(px,py+K*(.95-i*.17),px+d*K*(1.05-i*.1),py);X.fill()}X.restore();if(Math.random()<.8)add('petal',{x:x-d*.6,y:y+R(-.5,.5),vx:-d*R(1,3),l:.35,s:.12,c:c[0]})}
   else if(q.k==='pit'&&!A.j&&pid==='yuki'){/* Yuki: sabit bulan berwarna pita */const blue=TB.includes(A.id),d=Math.sign(q.vx)||1,s=K*(A.v===2?1.15:.92),a=d*(A.v===1?.5:A.v===2?-.4:0);X.save();X.translate(px,py);X.rotate(a);X.scale(d,1);X.shadowColor=blue?'#4a7cff':'#ff4a4a';X.shadowBlur=18;for(const[k,f]of[[1,blue?'#3f6fe0':'#e8393a'],[.72,'#fff']]){X.fillStyle=f;X.beginPath();X.arc(-s*.25,0,s*k,-1.25,1.25);X.quadraticCurveTo(s*.32*k,0,-s*.25+s*k*Math.cos(1.25),-s*k*Math.sin(1.25));X.fill()}X.restore();if(Math.random()<.7)add('petal',{x,y:y+R(-.6,.6),vx:-d*2,l:.35,s:.1,c:blue?'#cfe0ff':'#ffc9c0'})}
   else if(q.k==='biji'){/* biji ek */const r0=K*.42;X.save();X.translate(px,py);X.rotate(q.x*2.2);X.fillStyle='#c98a3c';X.strokeStyle='#5a3214';X.lineWidth=K*.05;X.beginPath();X.moveTo(-r0*.72,-r0*.1);X.bezierCurveTo(-r0*.75,r0*.8,-r0*.2,r0*1,0,r0*1.25);X.bezierCurveTo(r0*.2,r0*1,r0*.75,r0*.8,r0*.72,-r0*.1);X.fill();X.stroke();X.fillStyle='#ffffff55';X.beginPath();X.ellipse(-r0*.3,r0*.3,r0*.12,r0*.35,.1,0,7);X.fill();X.fillStyle='#7a4a20';X.beginPath();X.ellipse(0,-r0*.2,r0*.92,r0*.55,0,3.1416,0);X.quadraticCurveTo(r0*.9,r0*.1,0,r0*.08);X.quadraticCurveTo(-r0*.9,r0*.1,-r0*.92,-r0*.2);X.fill();X.stroke();X.beginPath();X.moveTo(0,-r0*.7);X.lineTo(r0*.08,-r0*1.1);X.lineWidth=K*.09;X.stroke();X.restore()}
   else if(q.k==='bola'){/* temari */const r0=K*.5;X.save();X.translate(px,py);X.rotate(q.x*2);X.fillStyle='#e8396f';X.beginPath();X.arc(0,0,r0,0,7);X.fill();X.lineWidth=K*.055;for(let k=0;k<6;k++){X.save();X.rotate(k*1.047);X.strokeStyle=k%2?'#ffe08a':'#fff4f8';X.beginPath();X.ellipse(r0*.98,0,r0*.75,r0*.62,0,2.2,4.08);X.stroke();X.restore()}X.fillStyle='#fff4f8';X.beginPath();X.arc(0,0,r0*.17,0,7);X.fill();X.strokeStyle='#7a1238';X.lineWidth=K*.045;X.beginPath();X.arc(0,0,r0,0,7);X.stroke();X.restore();if(Math.random()<.6)add('puff',{x:x-A.dir*.4,y:y-.35,vx:-A.dir,vy:.6,l:.3,s:.12,c:'#ffd6e6'})}
   else if(q.k==='blu'){/* bulu */const a=Math.atan2(-q.vy,q.vx),l=K*.62;X.save();X.translate(px,py);X.rotate(a);X.shadowColor=c[0];X.shadowBlur=10;X.fillStyle='#4fb53a';X.beginPath();X.moveTo(l,0);X.quadraticCurveTo(l*.2,-l*.42,-l*.8,-l*.12);X.lineTo(-l*.8,l*.12);X.quadraticCurveTo(l*.2,l*.42,l,0);X.fill();X.shadowBlur=0;X.fillStyle='#f6c02c';X.beginPath();X.moveTo(-l*.1,-l*.27);X.lineTo(-l*.8,-l*.12);X.lineTo(-l*.8,l*.12);X.lineTo(-l*.1,l*.27);X.fill();X.strokeStyle='#fff';X.lineWidth=K*.045;X.beginPath();X.moveTo(l*.8,0);X.lineTo(-l*1.05,0);X.stroke();X.restore()}
   else if(q.k==='tor'){/* angin puting beliung */const big=q.tall,g0=big?GY:py+q.r*.8*K,h=K*(big?7.2:2.7),n=big?16:9,a0=(u<.12?u/.12:1)*(u>.85?(1-u)/.15:1);X.save();X.globalAlpha=a0;X.lineCap='round';for(let i=0;i<n;i++){const k=i/(n-1),rx=K*q.r*(.28+1.05*k),yy=g0-k*h,ox=Math.sin(T*7-k*4)*K*.22*k,s0=T*(20-k*6)+i*1.3;X.lineWidth=K*(.2-.05*k);X.strokeStyle=[c[0],c[2],c[1]][i%3]+'d8';X.beginPath();X.ellipse(px+ox,yy,rx,rx*.24,0,s0,s0+4.3);X.stroke()}X.restore();if(Math.random()<(big?.9:.4))add('petal',{x:q.x+R(-1,1)*q.r,y:(big?0:y-.6)+R(0,big?5:2),vx:R(-5,5),vy:R(2,6),l:.45,s:.14,c:['#4fb53a','#f6c02c',c[0]][Math.random()*3|0]})}
   else if(q.k==='ckr'){/* sabetan cakar Mochi */const a=[-.7,.75,-.2,2.5,-1.1][q.n]||0,l=K*1.7*Math.min(1,u*2.4),w=K*.2*(1-u*.7);X.save();X.translate(px,py);X.rotate(a);X.globalCompositeOperation='lighter';for(let k=-1;k<2;k++)for(const[z,f]of[[1.7,c[1]],[1,'#fff']]){X.fillStyle=f;X.beginPath();X.moveTo(-l,k*K*.42);X.quadraticCurveTo(0,k*K*.42-w*z-K*.12,l,k*K*.42);X.quadraticCurveTo(0,k*K*.42+w*z-K*.12,-l,k*K*.42);X.fill()}X.restore()}
   else if(q.k==='bur'&&q.drm||q.k==='bur'&&pid==='donguri'&&!A.j){/* gelombang tepuk perut */const e=1-Math.pow(1-u,1.8);X.lineCap='round';for(let k=0;k<3;k++){const r=q.r*K*Math.max(.05,e-k*.17);X.strokeStyle=[c[2],c[0],'#e9b84c'][k];X.globalAlpha=(1-u)*(1-k*.2);X.lineWidth=K*(.24-.05*k);X.beginPath();for(let i=0;i<=40;i++){const a=i*.15708,z=r*(1+.045*Math.sin(a*10+T*30));X.lineTo(px+Math.cos(a)*z,py+Math.sin(a)*z)}X.stroke()}X.globalAlpha=1;if(Math.random()<.8){const a=R(0,6.28);add('petal',{x:x+Math.cos(a)*q.r*e,y:y+Math.sin(a)*q.r*e,vx:Math.cos(a)*5,vy:Math.sin(a)*5,l:.4,s:.16,c:c[1]})}}
   else if(q.k==='slm'&&pid==='mochi'){for(let k=-1;k<2;k++){const e=Math.min(1,u*2.6),d=A.dir;X.save();X.globalCompositeOperation='lighter';X.globalAlpha=1-u*u;X.strokeStyle=k?c[1]:'#fff';X.lineWidth=K*.2*(1-u*.6);X.lineCap='round';X.beginPath();X.moveTo(px+(k*.42-.9)*K*d,py-K*1.5);X.quadraticCurveTo(px+(k*.42+.5)*K*d,py-K*.8,px+mix(k*.42-.9,k*.42+.9,e)*K*d,py+K*(e*2.1-1.5));X.stroke();X.restore()}}
   else if(q.k==='slm'&&pid==='donguri'){const e=1-Math.pow(1-u,2),g=sc(x,y-.6);X.save();X.globalAlpha=1-u;for(let k=0;k<2;k++){X.strokeStyle=k?'#e9b84c':'#fff3d8';X.lineWidth=K*(.2-.06*k);X.beginPath();X.ellipse(g[0],g[1],q.r*K*1.5*e*(1-k*.25),q.r*K*.34*e*(1-k*.25),0,0,7);X.stroke()}X.restore();if(!q.dus){q.dus=1;dust(x,y-.6,16);burst(x,y,10,[c[1],c[0]],6)}}
   else if(q.k==='puk'&&pid==='mochi'){const d=A.dir,a=A.v?-.55:.55,l=K*1.05*Math.min(1,u*2.2);X.save();X.translate(px+d*K*.3,py-K*.1);X.scale(d,1);X.rotate(a);X.globalCompositeOperation='lighter';X.globalAlpha=1-u*u*.7;for(let k=-1;k<2;k++)for(const[z,f]of[[.17,c[1]],[.08,'#fff']]){X.fillStyle=f;X.beginPath();X.moveTo(-l,k*K*.34);X.quadraticCurveTo(K*.2,k*K*.34-K*z-K*.2,l,k*K*.34);X.quadraticCurveTo(K*.2,k*K*.34+K*z-K*.2,-l,k*K*.34);X.fill()}X.restore()}
   else if(q.k==='puk'&&pid==='donguri'){const d=A.dir,e=1-Math.pow(1-u,2);X.save();X.globalAlpha=1-u;X.translate(px+d*K*.3,py);X.strokeStyle=c[2];X.lineWidth=K*.16;X.beginPath();X.ellipse(0,0,K*.35+K*.25*e,K*(.5+.6*e),0,0,7);X.stroke();X.strokeStyle='#e9b84c';X.lineWidth=K*.09;for(let i=0;i<7;i++){const a=(i-3)*.42,r1=K*(.7+.35*e),r2=K*(.85+.75*e);X.beginPath();X.moveTo(d*Math.cos(a)*r1,Math.sin(a)*r1);X.lineTo(d*Math.cos(a)*r2,Math.sin(a)*r2);X.stroke()}X.restore()}
   else if(q.k==='puk'){/* sabetan di depan badan */const d=A.dir,R0=K*(1.02+.12*A.v),a0=A.v?1.25:-1.35,a1=A.v?-1.35:1.25,e=1-Math.pow(1-u,2.2),h=a0+(a1-a0)*e;X.save();X.translate(px+d*K*.35,py);X.scale(d,1);X.globalCompositeOperation='lighter';for(let k=0;k<3;k++){X.strokeStyle=c[k]+(k?'':'cc');X.lineWidth=K*(.34-.12*k)*(1-u*.6);X.lineCap='round';X.beginPath();X.arc(0,0,R0-K*.05*k,h,h-(a1-a0)*.42*Math.min(1,u*3),a1>a0);X.stroke()}X.restore()}
   else if(q.k==='slm'){const e=1-Math.pow(1-u,2),g=sc(x,y-.6);X.save();X.globalCompositeOperation='lighter';for(let i=-5;i<=5;i++){const xx=g[0]+i*q.r*K*.3*(.4+.6*e),h=K*(2.5-Math.abs(i)*.32)*Math.sin(Math.min(1,u*1.3)*3.14)*(.8+.2*Math.sin(i*5+T*40)),w=K*.3,G=X.createLinearGradient(0,g[1],0,g[1]-h);G.addColorStop(0,'#fff0c8');G.addColorStop(.35,c[0]);G.addColorStop(1,c[1]+'00');X.fillStyle=G;X.beginPath();X.moveTo(xx-w,g[1]);X.quadraticCurveTo(xx-w*.6,g[1]-h*.5,xx+i*K*.05,g[1]-h);X.quadraticCurveTo(xx+w*.6,g[1]-h*.5,xx+w,g[1]);X.fill()}X.restore();X.strokeStyle=c[2];X.globalAlpha=1-u;X.lineWidth=6;X.beginPath();X.ellipse(g[0],g[1],q.r*K*1.5*e,q.r*K*.3*e,0,0,7);X.stroke();X.globalAlpha=1}
   else if(q.k==='pit'){const blue=A.j?A.y==='ao':TB.includes(A.id),k0=blue?'#3f6fe0':'#e8393a',k1=blue?'#cfe0ff':'#ffd9c4',l=Math.hypot(q.vx,q.vy)||1,dx=q.vx/l,dy=-q.vy/l;X.lineCap='round';for(let k=0;k<2;k++){X.strokeStyle=k?k1:k0;X.lineWidth=K*(k?.07:.36);X.beginPath();for(let i=0;i<=12;i++){const s=i*K*.17,w=Math.sin(i*.8-T*26)*K*.17*Math.min(1,i/3);const X0=px-dx*s-dy*w,Y0=py-dy*s+dx*w;i?X.lineTo(X0,Y0):X.moveTo(X0,Y0)}X.stroke()}}
   else if(q.k==='pil')beam(q.x,q.r,u,A.y==='sanko'?['#ffe9a0','#ffb52e','#fff']:c);
   else if(q.k==='bur'){const n=A.j?34:14,cc=A.y==='aka'?['#e8393a','#ffb0a0','#fff']:pid==='mikan'?['#ff9a3c','#ffe2a0','#e0461a']:pid==='yuki'?['#f6b7d0','#fff0f4',c[0]]:c,e=1-Math.pow(1-u,2.4);for(let i=0;i<n;i++){const a=i*2.4+u*5,r=q.r*e*(.45+.55*((i*7)%10)/10)*K;petal(px+Math.cos(a)*r,py+Math.sin(a)*r*.85,K*(.16+.1*(i%3))*(1.2-u*.7),a*2,cc[i%3])}X.strokeStyle=cc[1];X.globalAlpha=1-u;X.lineWidth=6;X.beginPath();X.arc(px,py,q.r*K*e,0,7);X.stroke();X.globalAlpha=1}
   else if(q.k==='crd'){const i=A.n=(A.n||0)+1;card(A.cards[Math.round(q.delay/.16)%3],px,py,K*.85,q.t*16,c[1]);if(Math.random()<.5)add('spark',{x,y,vx:-q.vx*.2,vy:-q.vy*.2,l:.3,c:c[i%3]})}}}
 /* kartu di arena: menyala kalau melengkapi yaku-ku */
 function drawItems(){for(const q of D.items){const[x,y]=sc(q.x,q.y),hl=D.pas(0,q.id)&&!D.yk(0),sisa=M2.hidup-q.t;if(sisa<2.2&&Math.floor(sisa*7)%2)continue;const bob=q.vy?0:Math.sin(T*3+q.id)*K*.07,w=K*.62,h=w/.62,jt=q.vy||q.by>=0,gx=(q.id%2?1:-1)*.24+(jt?Math.sin(q.t*6+q.id)*.35:Math.sin(T*2.2+q.id)*.07),n=.5+.5*Math.sin(T*(hl?8:3.5)+q.id);
   X.save();X.translate(x,y-h/2-K*.2+bob);
   /* cahaya: semua kartu menyala; yang melengkapi yaku-ku lebih besar, emas, berpendar cepat */
   X.globalCompositeOperation='lighter';const R=K*(hl?1.35:.95)*(1+.08*n),gr=X.createRadialGradient(0,0,K*.15,0,0,R);gr.addColorStop(0,hl?'rgba(255,190,50,.95)':'rgba(255,225,150,.6)');gr.addColorStop(.5,hl?`rgba(255,165,30,${.4+.25*n})`:`rgba(255,205,120,${.2+.12*n})`);gr.addColorStop(1,'rgba(255,170,50,0)');X.fillStyle=gr;X.beginPath();X.arc(0,0,R,0,7);X.fill();
   if(hl){X.fillStyle='rgba(255,215,110,.3)';for(let k=0;k<8;k++){const a=T*.8+k*Math.PI/4;X.beginPath();X.moveTo(0,0);X.arc(0,0,R*1.15,a-.09,a+.09);X.fill()}}
   X.globalCompositeOperation='source-over';X.rotate(gx);const m=hl?K*.07:K*.035;X.fillStyle=hl?'#ffd24a':'#ffedb8';X.beginPath();X.roundRect(-w/2-m,-h/2-m,w+m*2,h+m*2,K*.07+m*.5);X.fill();const im=img(q.id);if(im.complete&&im.naturalWidth)X.drawImage(im,-w/2,-h/2,w,h);X.restore()}}
 /* Donguri menyamar jadi ceret (bunbuku chagama) saat menghantam dari udara */
 function ketel(s,i){const A=s.atk;if(PETS[i]!=='donguri'||!A||!A.slam||s.st!=='atk')return;const a=s.t/A.w;if(a<.3||s.t>A.w+A.a+.06)return;if(!A.pf){A.pf=1;dust(s.x,s.y+.8,10);snd('place')}const[x,y]=sc(s.x,s.y+.95),z=K*1.08,q=a>=1?.86:1;X.save();X.translate(x,y+(1-q)*z*.8);X.scale(2-q,q);X.rotate(a<1?Math.sin(T*30)*.06:0);X.lineJoin=X.lineCap='round';X.strokeStyle='#1b1418';X.lineWidth=K*.07;
  X.beginPath();X.arc(0,-z*.55,z*.62,3.35,6.07);X.lineWidth=K*.15;X.stroke();X.lineWidth=K*.07;X.fillStyle='#4a3b3f';X.beginPath();X.moveTo(s.dir*z*.7,-z*.1);X.quadraticCurveTo(s.dir*z*1.15,-z*.1,s.dir*z*1.22,-z*.62);X.lineTo(s.dir*z*1.02,-z*.6);X.quadraticCurveTo(s.dir*z*.95,-z*.3,s.dir*z*.6,-z*.4);X.fill();X.stroke();
  const g=X.createRadialGradient(-z*.3,-z*.35,z*.1,0,0,z*1.1);g.addColorStop(0,'#8d777a');g.addColorStop(.5,'#54444a');g.addColorStop(1,'#2a2026');X.fillStyle=g;X.beginPath();X.ellipse(0,0,z*.95,z*.78,0,0,7);X.fill();X.stroke();X.strokeStyle='#e9b84c';X.lineWidth=K*.06;X.beginPath();X.ellipse(0,-z*.1,z*.93,z*.2,0,.15,3);X.stroke();X.strokeStyle='#1b1418';X.fillStyle='#5d4c52';X.beginPath();X.ellipse(0,-z*.68,z*.45,z*.16,0,0,7);X.fill();X.stroke();
  X.fillStyle='#fff';for(const k of[-1,1]){X.beginPath();X.arc(k*z*.3,z*.12,z*.13,0,7);X.fill()}X.fillStyle='#1b1418';for(const k of[-1,1]){X.beginPath();X.arc(k*z*.3+s.dir*z*.04,z*.13,z*.075,0,7);X.fill()}X.fillStyle='#6fae2c';X.strokeStyle='#33560f';X.beginPath();X.ellipse(z*.12,-z*.92,z*.32,z*.14,-.4,0,7);X.fill();X.stroke();X.restore()}
 function dizzy(s){if(s.st!=='stun'||s.dur<.6)return;const[x,y]=sc(s.x,s.y+1.9),ice=s.ice>D.t;for(let i=0;i<4;i++){const a=T*6+i*1.571;X.fillStyle=ice?'#bfe0ff':'#ffd95a';X.beginPath();const px=x+Math.cos(a)*K*.62,py=y+Math.sin(a)*K*.17;for(let k=0;k<10;k++){const r=(k%2?.42:1)*K*.15,b=k*.628-1.57;X.lineTo(px+Math.cos(b)*r,py+Math.sin(b)*r)}X.fill()}if(ice){const p=sc(s.x,s.y+.85);X.strokeStyle='#5b86f0';X.lineWidth=K*.16;for(let k=-1;k<2;k++){X.beginPath();X.ellipse(p[0],p[1]+k*K*.38,K*.72,K*.17,.15*k,0,7);X.stroke()}}}
 /* ---------- pose pet dari keadaan otak ---------- */
 const wrap=a=>{a%=PI2;return a>3.1416?a-PI2:a<-3.1416?a+PI2:a};
 function pose(dt){if(!D)return;D.S.forEach((s,i)=>{const v=V[i],A=s.atk,w=Math.sin,yk=s.g===GAYA.yuki,M=MOV[PETS[i]],win=D.over&&D.over.w===i;v.sqv+=(1-v.sq)*420*dt;v.sqv*=Math.exp(-dt*16);v.sq+=v.sqv*dt;v.run=s.gr&&s.st==='idle'?cl(Math.abs(s.vx)/6,0,1.25)*1.5:0;if(v.run<.15)v.run=0;v.idle=s.st==='idle'&&s.gr&&!v.run?(v.idle||0)+dt:0;v.air+=dt;
   const kal=D.over&&D.over.w===1-i&&s.gr;v.kal=kal?(v.kal||0)+dt:0;v.yaw=win?(yk||M||T%1.5>.82?0:s.dir*1.22):kal?s.dir*.62:s.dir*(v.run||s.st!=='idle'||!s.gr?1.22:.98);let o=null,free=0;
   if(win){const u=(T%1.5)/1.5;o=M?M.win(u,T,w):yk?{up:.9,fl:-1.5+.4*w(T*9),fr:-1.5-.4*w(T*9),spin:u<.6?u/.6*PI2:PI2,oy:Math.max(0,w(u*5.2))*.5}:{r:-(u<.55?u/.55*PI2:PI2),oy:u<.55?w(u/.55*3.14)*1.5:0,...(u<.55?leap:{up:-.4,tw:w(T*20)*.8}),sq:u>.55&&u<.7?.82:1};free=1}
   else if(kal){/* kalah: duduk lesu. Yuki menunduk memalingkan muka; Mikan terisak */const k=Math.min(1,v.kal*2.2);o=M?M.kal(k,T,w):yk?{nd:.3*k+.03*w(T*2),hz:.14*k,hy:-.25*k,tl:.5*k,tw:.12*w(T*1.4)}:{nd:.2*k+.09*Math.max(0,w(T*9))*k,hz:.1*w(T*2.2),sq:1-.035*Math.max(0,w(T*9))*k,tw:.1*w(T*3)};if(v.kal>.5&&Math.random()<dt*(yk||M?1.2:3.4))add('puff',{x:s.x+s.dir*.3+R(-.28,.28),y:s.y+1.12,vx:R(-.5,.5),vy:R(.4,1),g:-7,l:.5,s:.055,c:'#bfe6ff'})}
   else if(A&&A.j){const u=D.frz>0?1-D.frz/.95:1+s.t;o=M?M.jur(u):yk?{up:.75,nd:-.6,fl:-1.3,fr:-1.3,tl:.6,oy:Math.min(1,u*1.6)*.9,spin:Math.min(1,u*1.25)*PI2*2}:u<1?{up:.9+.25*w(u*16),fl:-.6-.9*w(u*16),fr:-.6+.9*w(u*16),nd:-.7,oy:Math.abs(w(u*12.6))*.35,sq:1+.1*w(u*25)}:{up:-.3,nd:-.5,sq:.94,tw:w(T*24)};if(u>1.65)o=null;free=1}
   else if(A){const p=s.t<A.w?s.t/A.w:s.t<A.w+A.a?1+(s.t-A.w)/A.a:2+(s.t-A.w-A.a)/Math.max(.01,s.dur-A.w-A.a);o=kf(ANIM[PETS[i]][A.k][A.v],Math.min(3,p));free=1}
   else if(s.st==='roll'){const u=s.t/s.dur;o=M?M.roll(u):yk?{...leap,up:-.1,oy:.1+.25*w(u*3.14),spin:u*PI2,sq:.92}:{...ball,r:u*PI2,sq:.92};free=1}
   else if(s.st==='stun'){const k=w(T*24);o=s.ice>D.t?{}:s.gr&&s.dur>=.7?{r:w(T*11)*.09,nd:.35,hz:w(T*7)*.35}:{r:(s.vx*s.dir>0?1:-1)*Math.min(1,s.t*5)*.6,fl:-1+k*.6,fr:-1-k*.6,bl:.9-k*.5,br:.9+k*.5,nd:-.5,tl:.5};free=1}
   else if(!s.gr){const u=cl(v.air/.42);o=M?v.dbl&&u<1?M.dbl(u):M.air(s,T,w):v.dbl&&u<1?yk?{spin:u*PI2,...leap,up:.3}:{r:u*PI2,...ball}:yk?{up:cl(s.vy*.045,-.45,.55),fl:-.7,fr:-.4,bl:.5,br:.3,tl:cl(-s.vy*.08,-.6,.9)}:{up:cl(s.vy*.03,-.25,.35),fl:-.6+w(T*26)*.6,fr:-.6-w(T*26)*.6,bl:.5-w(T*26)*.5,br:.5+w(T*26)*.5,nd:-.2}}
   else if(v.run)o=M?M.run(T,w):yk?{up:-.04+.09*w(T*13),nd:-.12,tl:.55,oy:.05+.09*Math.abs(w(T*6.5))}:{r:.1,nd:.12,oy:.17*Math.abs(w(T*10)),up:.12*w(T*20),tw:.5*w(T*10)};
   else o=M?M.idle(v.idle,T,w):yk?v.idle>1.3&&v.idle%4<2?{up:.12,fr:-1.5+.25*w(T*9),nd:.25,hz:.12,tw:.3*w(T*2)}:{nd:-.1,up:.05,tw:.45*w(T*2.2),oy:.03+.03*w(T*3)}:v.idle%3<1.8?{up:-.32,nd:-.25,tw:.8*w(T*17),hz:.08*w(T*8.5),fl:-.35,fr:-.35}:{oy:Math.abs(w(T*8))*.22,up:.1,nd:-.05,tw:.5*w(T*8)};
   if(free||v.free){v.r=o&&o.r||0;v.spin=o&&o.spin||0;if(!free){v.r=0;v.spin=0}}else{const k=1-Math.exp(-dt*26);v.r=v.dbl&&!s.gr?o.r||0:wrap(v.r)+((o.r||0)-wrap(v.r))*k;v.spin=v.dbl&&!s.gr?o.spin||0:wrap(v.spin)*(1-k)}v.free=free;
   const k=1-Math.exp(-dt*(free?38:16));for(const n in Z0)if(n!=='r'&&n!=='spin')v.q[n]+=((o&&o[n]!=null?o[n]:Z0[n])-v.q[n])*k;v.q.spin=v.spin*s.dir;v.rot=v.r*s.dir})}
 const drive=i=>()=>{const s=D&&D.S[i],v=V[i],q=v.q,x=s?s.x+q.ox*s.dir:i?2.6:-2.6,y=s?s.y+q.oy:0,p=sc(x,y),z=K/SK,h=SZ*z*.3,a=v.rot,over=D&&D.over;return{x:p[0]-h*Math.sin(a),y:p[1]+K*.06-h+h*Math.cos(a),s:z,z:i?200:210,yaw:s?v.yaw:i?-.9:.9,rot:a,sq:v.sq*q.sq,run:v.run,air:false,p:s?q:null,act:!D||v.kal||q.sit>.5?'sit':'stand',wg:q.wg,dr:q.dr,ear:v.kal?1:null,crouch:0,face:v.kal?'sad':over&&over.w===i?'happy':s&&s.atk?'brave':s&&s.st==='stun'?'wide':over&&over.w===i?'happy':''}};
 const pop=(i,k)=>{V[i].sqv+=k};
 /* ---------- kejadian ---------- */
 function title(k,n,c){ti.style.setProperty('--c',c);ti.firstChild.textContent=k;ti.lastChild.textContent=n;ti.getAnimations().forEach(a=>a.cancel());ti.animate([{opacity:0,transform:'scale(1.8)'},{opacity:1,transform:'none',offset:.14},{opacity:1,transform:'scale(1.04)',offset:.78},{opacity:0,transform:'scale(1.1)'}],{duration:1150,easing:'ease-out'})}
 function on(n,e){const s=D&&D.S[e.i];
  if(n==='jump'){V[e.i].air=0;V[e.i].dbl=e.n>1;pop(e.i,3.2);dust(s.x,s.y,e.n>1?3:5);snd('place');if(e.n>1)ring(s.x,s.y,COL[e.i][0],.9,.25)}
  else if(n==='land'){pop(e.i,-Math.min(5,e.v*.3));dust(s.x,s.y,5)}
  else if(n==='store'){if(!e.i)snd('koi');ring(s.x,s.y+1,COL[e.i][0],1.2,.3);add('up',{x:s.x,y:s.y+2.3,id:e.id,vy:1.6,l:.5})}
  else if(n==='ambil'){snd('tap');ring(s.x,s.y+.9,COL[e.i][0],1.1,.25);FX=FX.filter(p=>p.k!=='dpt'||p.s!==s);add('dpt',{x:s.x,y:s.y+2,s,id:e.id,l:.95});burst(s.x,s.y+2.2,8,['#ffe9a8','#ffc94a'],3);if(e.y){if(!e.i)snd('koi');word(s.x,s.y+3.7,YAKU[e.y].k,'#ffe28a',30,1)}}
  else if(n==='jatuh'){snd('pachiSoft');add('spark',{x:s.x,y:s.y+1.2,vy:4,l:.3,c:'#fff'})}
  else if(n==='tepis'){const q=e.q;ring(q.x,q.y,'#fff',1.2,.25);burst(q.x,q.y,8,['#fff',COL[q.by][0]],4);snd('pachi')}
  else if(n==='roll'){dust(s.x,s.y,5);snd('pachiSoft')}
  else if(n==='next'){if(!e.i)snd('tap')}
  else if(n==='atk'){if(!m2)main(e.A.by,[e.A.id],e.A.val);if(e.A.k==='B')snd('charge')}
  else if(n==='fire'){const A=e.A;if(A.k==='A'||A.k==='P')snd('shuriken');else if(A.k==='B'){snd('burst');shake=Math.max(shake,5)}else if(A.k==='R')snd('shuriken');else if(A.k==='C')snd('pachiSoft');else snd('burst')}
  else if(n==='jurus'){const A=e.A,y=YAKU[A.y];main(A.by,A.cards,A.val);{const g=GAYA[PETS[A.by]].jr;title(y?y.k:'三枚',m2&&g?g.n:y?y.n:'Jurus',COL[A.by][1])}snd('charge')}
  else if(n==='kilat'){const c=COL[e.i];for(let k=0;k<9;k++){const u=k/8;add('puff',{x:mix(e.x0,s.x,u),y:mix(e.y0,s.y,u)+R(.4,1.2),l:.35,s:.2,c:c[0]})}snd('shuriken')}
  else if(n==='pantul'){dust(e.q.x,e.q.y-.4,3);snd('place')}
  else if(n==='heal'){const q=D.S[e.i];word(q.x,q.y+2,'+'+e.n,'#9dffb0',30);burst(q.x,q.y+.9,10,['#9dffb0','#fff'],3)}
  else if(n==='break'){const l=D.S[e.A.by],x=l.x,y=l.y+2.2;adu(e.A.by,'belah');adu(1-e.A.by,'menang');ring(x,y,'#fff3c4',2.2,.4);if(!e.far)word(x,y+.6,'PATAH!',e.A.by?'#ffe28a':'#ff9a8a',30);burst(x,y,12,COL[e.A.by],5);snd('pachi');stop=.12;shake=7;if(!e.A.by)vib([30,30,30])}
  else if(n==='clash'){adu(0,'seri');adu(1,'seri');const a=D.S[0],b=D.S[1],x=(a.x+b.x)/2,y=(a.y+b.y)/2+1;ring(x,y,'#fff',2.4,.35);burst(x,y,16,['#fff','#ffe28a'],6);snd('pachi');stop=.1;shake=6}
  else if(n==='hit'){const f=D.S[e.to],c=COL[e.A.by],big=e.A.j||e.d>=14,x=f.x,y=f.y+.9;burst(x,y,big?22:12,c,big?7:5);ring(x,y,c[2],big?2.4:1.5);word(x,y+1.1,String(e.d),e.to?'#ffe28a':'#ff8f80',big?38:28);pop(e.to,-4);snd(big?'boom':'don');stop=Math.max(stop,big?.11:.06);shake=Math.max(shake,big?11:6);if(!e.to)vib(big?60:25)}
  else if(n==='ready'){if(!e.i)snd('open')}
  else if(n==='over'){slow=.3;slowT=.9;endT=2.6;flash=.5;snd(e.w===0?'win':'lose');title('決着',e.w<0?'Seri':GAYA[PETS[e.w]].n+' menang!',e.w>=0?COL[e.w][1]:'#ffb93c')}}
 /* ---------- tombol ---------- */
 let sg1='',sg4='';const CE={},PL=[null,null];let KW=80,KH_=126;
 const kartu=(id,v)=>{const d=document.createElement('div');d.className='kt';d.innerHTML=`<img src="cards/${id}.webp" alt="" draggable="false"><b class="${typ(id)==='A'||typ(id)==='C'?'dkt':'jau'}">${v}</b>`;return d};
 DECK.forEach(id=>{const d=CE[id]=kartu(id,val(id));dk.appendChild(d)});
 const taruh=(d,x,y,z=1,q=0)=>{d.style.transform=`translate(${(x-KW/2).toFixed(1)}px,${(y-KH_/2).toFixed(1)}px) rotate(${q}deg) scale(${z})`};
 let XA=60,XB=195,XC=330,YK=70;
 function row(now){if(m2)return row2(now);const s=D.S[0],r=pn.getBoundingClientRect(),wide=W>=H&&r.top<H-20,ruang=wide?H-GY-4:H-GY-kmin()*.34;KH_=Math.round(cl(ruang-26,60,96));KW=Math.round(KH_*.62);const hh=KH_+38;dk.style.height=hh+'px';dk.style.top=(wide?r.height-hh:-hh)+'px';YK=hh-KH_/2-22;XA=wide?186+KW*.6:KW*.5+16;XB=wide?r.width/2:r.width/2+KW*.16;XC=r.width-(wide?222:12)-KW*.74;
  /* sudah menyimpan 1–2 kartu sejenis: pasangan kombonya di dek menyala (Zaenal 31 Des) */
  const J=D.jur(1)/* lawan mengeluarkan jurus: yang menyala = kartu pemecahnya */,q=s.stock,kb=q.length&&q.length<3&&q.every(x=>grp(x)===grp(q[0]))?grp(q[0]):'',n=s.deck.length;b4.classList.toggle('cb',!J&&!!kb&&n>0&&grp(s.deck[0])===kb);for(const id of DECK){const d=CE[id],k=s.deck.indexOf(id);d.style.width=KW+'px';d.style.height=KH_+'px';d.style.setProperty('--f',KW*.24+'px');const on=k>=0&&k<5,was=d.dataset.k;d.dataset.k=k;d.style.transition=now||k<0||was<0?'none':'';d.style.opacity=on?1:0;d.style.zIndex=k<0?1:60-k;d.classList.toggle('cb',k>=0&&(J?D.wins({val:val(id),t0:D.t+1},J)>0:grp(id)===kb));
   if(k<0)taruh(d,XA,YK,1);else if(k<5)taruh(d,XA+KW*[0,.42,.78,1.1,1.38][k],YK+KH_*[0,.04,.075,.105,.13][k],[1,.9,.82,.75,.69][k]);else if(k===n-1)taruh(d,XA-KW*.9,YK+KH_*.1,.85);else taruh(d,XA+KW*1.5,YK+KH_*.3,.6)}
  kc.textContent=n;kc.hidden=!n;kc.style.left=XA+'px';kc.style.top=YK+KH_/2+6+'px';if(now)PL.forEach((p,i)=>{if(p){p.el.forEach(d=>d.remove());PL[i]=null}});
  rl.style.left=XA+'px';rl.style.top=(wide?r.height-hh:-hh)+YK+'px';Object.assign(rz.style,{left:XA-KW*.6+'px',width:KW*2.3+'px',top:(wide?r.height-hh:-hh)+'px',height:hh+'px'})}
 /* mode 2: kartu yang kupegang di kiri, milik Mikan di kanan (lebih kecil); sejenis berdampingan, menyala kalau tinggal 1 lagi / lengkap */
 function row2(now){const r=pn.getBoundingClientRect(),wide=W>=H&&r.top<H-20,ruang=wide?H-GY-4:H-GY-kmin()*.34;KH_=Math.round(cl(ruang-22,60,96));KW=Math.round(KH_*.62);const hh=KH_+30;dk.style.height=hh+'px';dk.style.top=(wide?r.height-hh:-hh)+'px';YK=hh-KH_/2-12;XB=r.width/2;XC=r.width-(wide?222:12)-KW*.74;XA=wide?186+KW*.6:KW*.5+16;
  const grs=[0,1].map(i=>{const h=D.S[i].hand,n=x=>h.filter(z=>grp(z)===grp(x)).length;return{h:h.slice().sort((a,b)=>n(b)-n(a)||DECK.indexOf(a)-DECK.indexOf(b)||0).sort((a,b)=>n(b)-n(a)||(grp(a)<grp(b)?-1:grp(a)>grp(b)?1:0)),n}});
  for(const id of DECK){const d=CE[id],i=grs[0].h.includes(id)?0:grs[1].h.includes(id)?1:-1,was=d.dataset.k;d.dataset.k=i;d.style.width=KW+'px';d.style.height=KH_+'px';d.style.transition=now||was!=i?'none':'';d.style.opacity=i<0?0:1;if(i<0){d.classList.remove('cb');continue}
   const k=grs[i].h.indexOf(id),z=i?.7:1;d.classList.toggle('cb',!i&&grs[0].n(id)>2);d.style.zIndex=20+k;const x=i?r.width-(wide?222:14)-KW*.35-(grs[1].h.length-1-k)*KW*.36:XA+k*KW*.56,y=YK+(i?KH_*.15:0);taruh(d,x,y,z);
   if(was!=i&&!now){const t=d.style.transform;d.animate([{transform:t+' translateY(-46px) scale(1.25)',opacity:0},{transform:t,opacity:1}],{duration:220,easing:'ease-out'})}}
  if(now)PL.forEach((p,i)=>{if(p){p.el.forEach(d=>d.remove());PL[i]=null}})}
 /* kartu dimainkan: satu kartu, atau tiga bertumpuk piramida saat jurus */
 function main(i,ids,v){if(PL[i])PL[i].el.forEach(d=>d.remove());const x=i?XC:XB,ord=ids.length>1?[[ids[0],-.3,.1],[ids[2],.3,.1],[ids[1],0,-.03]]:[[ids[0],0,0]];
  const e=ord.map(([id,dx,dy],k)=>{const top=k===ord.length-1,d=kartu(id,top?v:val(id));d.style.cssText=`width:${KW}px;height:${KH_}px;z-index:${70+k};transition:none`;d.style.setProperty('--f',KW*.24+'px');const X1=x+dx*KW*(i?.8:1),Y1=YK+dy*KH_,z=ids.length>1?.92:1;taruh(d,X1,Y1,z);dk.appendChild(d);if(top&&ids.length>1)d.lastChild.className='';/* jumlah jurus */const T1=d.style.transform;taruh(d,i?x:XA,i?YK+KH_*1.2:YK,1,i?0:-8);const T0=d.style.transform;d.style.transform=T1;d.animate([{transform:T0},{transform:T1+' scale(1.16)',offset:.7},{transform:T1}],{duration:190+k*70,easing:'ease-out'});return d});PL[i]={el:e,off:0,w:D.S[i].atk}}
 function adu(i,k){const p=PL[i];if(!p||p.done)return;if(k==='menang'){p.el.forEach(d=>d.animate([{transform:d.style.transform},{transform:d.style.transform+' scale(1.22)'},{transform:d.style.transform}],{duration:260}));return}
  p.done=1;p.off=.6;if(k==='seri'){p.el.forEach(d=>d.animate([{transform:d.style.transform,opacity:1},{transform:d.style.transform+' translateY(30px) rotate(12deg)',opacity:0}],{duration:420,fill:'forwards'}));return}
  p.el.forEach(d=>{const t=d.style.transform;for(const[c,q]of[['polygon(-15% -8%,62% -8%,40% 48%,58% 108%,-15% 108%)',-1],['polygon(62% -8%,120% -8%,120% 108%,58% 108%,40% 48%)',1]]){const h=d.cloneNode(true);h.style.clipPath=c;h.style.filter='none';dk.appendChild(h);h.animate([{transform:t,opacity:1},{transform:t+` translate(${q*KW*.12}px,-8px) rotate(${q*5}deg)`,opacity:1,offset:.25},{transform:t+` translate(${q*KW*.55}px,${KH_*.5}px) rotate(${q*38}deg)`,opacity:0}],{duration:620,easing:'ease-in',fill:'forwards'});p.el=[...p.el,h]}d.style.opacity=0;d.style.transition='none'})}
 function rapikan(dt){PL.forEach((p,i)=>{if(!p)return;if(!p.done&&D.S[i].atk!==p.w&&!D.shots.some(q=>q.A===p.w)){p.done=1;p.off=.5}if(p.done){p.off-=dt;if(p.off<.14&&!p.f){p.f=1;p.el.forEach(d=>{d.style.transition='opacity .14s';d.style.opacity=0})}if(p.off<=0){p.el.forEach(d=>d.remove());PL[i]=null}}})}
 function ui2(){const s=D.S[0];el.querySelectorAll('.tph').forEach((q,i)=>{const h=D.S[i].hp;if(q.dataset.h!=h){q.dataset.h=h;q.querySelectorAll('.tpb i').forEach(x=>x.style.transform=`scaleX(${h/HP})`)}});
  const k=D.S.map(x=>x.hand.join()).join('|');if(k!==sg1){const first=sg1==='?';sg1=k;row2(first)}const y=D.yk(0);if(y!==sg4){sg4=y;b4.classList.toggle('on',!!y);b4.lastChild.textContent=y?YAKU[y].k:'Jurus'}
  const u=$('.b3 u');u.style.setProperty('--p',s.tc>0?s.tc/s.tm*100+'%':'0%')}
 function ui(){if(!D)return;if(m2)return ui2();const s=D.S[0],f=D.S[1],c=s.deck[0],A=D.jur(1)||(f.st==='atk'&&f.atk&&f.t<f.atk.w+f.atk.a?f.atk:null),no=s.rel>0||c==null;
  el.querySelectorAll('.tph').forEach((q,i)=>{const h=D.S[i].hp;if(q.dataset.h!=h){q.dataset.h=h;q.querySelectorAll('.tpb i').forEach(x=>x.style.transform=`scaleX(${h/HP})`)}});
  const k=s.deck.join()+'|'+s.stock.join()+(D.jur(1)?'J':'');if(k!==sg1){const first=sg1==='?';sg1=k;row(first)}
  if(rl.hidden===no)rl.hidden=!no;if(no)rl.style.setProperty('--p',(1-s.rel/s.rl)*100+'%');b1.classList.toggle('no',no);
  const up=!!A&&!no&&D.wins({val:val(c),t0:D.t},A)>0;b1.classList.toggle('up',up);
  const j=s.stock.join();if(j!==sg4){sg4=j;const y=yakuOf(s.stock),r=s.stock.length===3;b4.classList.toggle('on',r);b4.lastChild.textContent=r?y?YAKU[y].k:'Jurus':'Simpan';b4.firstChild.innerHTML=[0,1,2].map(k=>s.stock[k]!=null?`<img src="cards/${s.stock[k]}.webp" alt="" style="transform:rotate(${(k-1)*9}deg)">`:'<i></i>').join('')}}
 /* geser deretan kartu = ganti kartu; ketuk = kartu berikutnya */
 {let g=null;rz.addEventListener('pointerdown',e=>{e.preventDefault();if(g||paused||!D)return;try{rz.setPointerCapture(e.pointerId)}catch(x){}g={id:e.pointerId,x:e.clientX,x0:e.clientX,n:0}});rz.addEventListener('pointermove',e=>{if(!g||e.pointerId!==g.id||paused)return;const d=e.clientX-g.x;if(Math.abs(d)>30){g.x+=Math.sign(d)*30;g.n++;D.next(0,d<0?1:-1)}});const q=e=>{if(!g||e.pointerId!==g.id)return;if(e.type==='pointerup'&&!g.n&&!paused)D.next(0);g=null};rz.addEventListener('pointerup',q);rz.addEventListener('pointercancel',q)}
 /* joystick: sentuh di mana saja di sisi kiri; sentak dua kali ke samping = berguling */
 const keys={};let jp=null,flick={d:0,t:0},jd=0;
 function stick(x,y){const m=48,l=Math.hypot(x,y),q=l>m?m/l:1;jk.style.transform=`translate(${x*q}px,${y*q}px)`;const nx=cl(x*q/m,-1,1),d=Math.abs(nx)>.55?Math.sign(nx):0;if(d&&d!==jd){const t=performance.now();if(D&&!paused&&flick.d===d&&t-flick.t<330){D.roll(0,d);flick.t=0}else flick={d,t}}jd=Math.abs(nx)<.3?0:d||jd;if(D){const i=D.S[0].in;i.x=Math.abs(nx)<.18?0:Math.sign(nx)*Math.min(1,Math.abs(nx)*1.5);i.down=y*q/m>.72}}
 const js=$('.js'),up=e=>{if(!jp||e.pointerId!==jp.id)return;jp=null;jb.style.translate='';stick(0,0)};
 js.addEventListener('pointerdown',e=>{if(jp)return;e.preventDefault();try{js.setPointerCapture(e.pointerId)}catch(x){}const r=jb.getBoundingClientRect(),X0=r.left+r.width/2,Y0=r.top+r.height/2,far=Math.hypot(e.clientX-X0,e.clientY-Y0)>58,ox=far?e.clientX:X0,oy=far?e.clientY:Y0;jp={id:e.pointerId,x:ox,y:oy};if(far)jb.style.translate=`${ox-X0}px ${oy-Y0}px`;stick(e.clientX-ox,e.clientY-oy)});
 js.addEventListener('pointermove',e=>{if(jp&&e.pointerId===jp.id)stick(e.clientX-jp.x,e.clientY-jp.y)});js.addEventListener('pointerup',up);js.addEventListener('pointercancel',up);
 const press=k=>{if(!D||paused||D.over)return;k==='atk'?D.attack(0):k==='jump'?D.jump(0):k==='jur'?D.jurus(0):m2?D.tembak(0):D.next(0)};
 el.querySelectorAll('[data-k]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('dn');press(b.dataset.k)});for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>b.classList.remove('dn'))});
 el.addEventListener('contextmenu',e=>e.preventDefault());
 /* iPhone: cegah gulir & perbesar lewat ketuk ganda selama bertarung */
 const tm=e=>{if(!e.target.closest('.ov'))e.preventDefault()};el.addEventListener('touchmove',tm,{passive:false});$('.pn').addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
 const kd=e=>{const dn=e.type==='keydown',k=e.key.toLowerCase();if(k==='escape'){if(dn)pause();return}if(paused||!D||e.target.closest&&e.target.closest('.ov'))return;const L=['arrowleft','a'],Rr=['arrowright','d'],m={arrowup:'jump',w:'jump',' ':'jump',j:'atk',k:'next',l:'jur'}[k];if([...L,...Rr,'arrowdown','s'].includes(k)||m)e.preventDefault();if(dn&&e.repeat)return;keys[k]=dn;if(m){if(dn)press(m);return}const x=(Rr.some(q=>keys[q])?1:0)-(L.some(q=>keys[q])?1:0);if(jp)return;if(dn&&x&&(L.includes(k)||Rr.includes(k))){const t=performance.now();if(flick.d===x&&t-flick.t<280){D.roll(0,x);flick.t=0}else flick={d:x,t}}D.S[0].in.x=x;D.S[0].in.down=!!(keys.arrowdown||keys.s)};
 /* ---------- putaran utama ---------- */
 function loop(t){if(dead)return;raf=requestAnimationFrame(loop);if(document.hidden){last=0;return}const dt=last?Math.min(.05,(t-last)/1000):.016;last=t;const rs=st.getBoundingClientRect();if(!shake&&(Math.abs(rs.width-W)>1||Math.abs(rs.height-H)>1))size();
  if(slowT>0){slowT-=dt;if(slowT<=0)slow=1}let g=dt*slow;if(stop>0){stop-=dt;g=0}if(!paused||!D||D.over)T+=g;
  if(D&&!paused){acc+=g;while(acc>=1/60){acc-=1/60;D.step(1/60)}if(D.over&&endT>0){endT-=dt;if(endT<=0)result()}}
  const a=D?D.S[0]:{x:-2.6,y:0},b=D?D.S[1]:{x:2.6,y:0},J=D&&D.frz>0?D.S.find(s=>s.atk&&s.atk.j):null,foc=J,ks=foc?kmax()*1.12:cl(W/(Math.abs(a.x-b.x)+4.4),kmin(),kmax()),hw=W/2/ks,tx=cl(foc?foc.x:(a.x+b.x)/2,-Math.max(0,7.3-hw),Math.max(0,7.3-hw)),kk=1-Math.exp(-dt*(foc?9:4.5));K+=(ks-K)*kk;cx+=(tx+(D&&D.over&&endT<=0&&W>H?145/K:0)-cx)*kk;/* rebah: kotak hasil di kanan, pet digeser ke kiri */
  if(!paused||D&&D.over)pose(g);dim+=((J||D&&!D.over&&D.S.some(s=>s.atk&&s.atk.j)?1:0)-dim)*Math.min(1,dt*9);
  drawBg();X.clearRect(0,0,W,H);if(Math.random()<dt*1.6)add('petal',{x:R(-9,9),y:9,vx:R(.3,.9),vy:R(-1.3,-.7),l:9,s:R(.07,.12),c:'#f6b7d0'});
  if(D){if(m2)drawItems();if(!D.over){drawShots()}D.S.forEach(ketel);D.S.forEach(dizzy);if(J&&Math.random()<.8){const q=R(0,6.28);add('spark',{x:J.x+Math.cos(q)*2,y:J.y+.9+Math.sin(q)*2,vx:-Math.cos(q)*5,vy:-Math.sin(q)*5,l:.3,c:COL[J.i][Math.random()*3|0]})}}
  drawFx(g||(D&&!paused&&D.frz>0?dt:0));if(flash>0){X.fillStyle=`rgba(255,246,214,${flash})`;X.fillRect(0,0,W,H);flash-=dt*2.2}
  if(D&&!paused)rapikan(dt);if(shake>.3){st.style.transform=`translate(${R(-1,1)*shake}px,${R(-1,1)*shake*.7}px)`;shake*=Math.exp(-dt*12)}else if(shake){shake=0;st.style.transform=''}ui()}
 const warna=()=>{[0,1].forEach(i=>{const c=COL[i]=WRN[PETS[i]],t=el.querySelectorAll('.tph')[i];t.querySelector('span').textContent=GAYA[PETS[i]].n;t.querySelector('.v').style.background=`linear-gradient(${c[0]},${c[1]})`})};warna();
 async function pets(){const n=++loadN;SK=kmax();SZ=Math.min(300,Math.round(SK*2.9));o.pet.retry();for(const i of[0,1]){const p=await o.pet.open3(pt,{color:GAYA[PETS[i]].pet,cam:'samping',size:SZ,dpr:2,force:1,drive:drive(i),fail:()=>{P[i]=null}});if(dead||n!==loadN){if(p)p.destroy();return false}if(!p)return false;P[i]=p}return true}
 /* ---------- layar mulai, jeda, hasil ---------- */
 const ov=(h,c)=>{const old=$('.ov');if(old)old.remove();if(!h)return;const d=document.createElement('div');d.className='ov'+(c?' '+c:'');d.innerHTML=`<div class="bx">${h}</div>`;el.appendChild(d)};
 const seg=()=>`<div class="sg">${Object.keys(LV).map(k=>`<button data-l="${k}" class="${k===lv?'on':''}">${LVN[k]}</button>`).join('')}</div>`;
 const intro=()=>{paused=true;if(m2)return ov(`<h2>Rebut Kartu</h2><ul><li><b>Joystick</b><span>Lari. Sentak 2 kali = berguling, kebal sebentar.</span></li><li><b>Serang</b><span>Pukul dari dekat. Tekan 3 kali = beruntun.</span></li><li><b>Tembak</b><span>Serangan jauh. Di udara, serangannya beda.</span></li><li><b>Lompat</b><span>Tekan 2 kali = lompat lebih tinggi.</span></li></ul><p>Lari atau lompat ke kartu, pet-mu mengambilnya. <b>3 kartu yaku = Jurus.</b><br>Kena serang, kartumu bisa jatuh.</p>${seg()}<button class="go" data-pl>Pilih pet</button>`);ov(`<h2>Yuki lawan Mikan</h2><ul><li><b>Joystick</b><span>Lari. Sentak 2 kali = berguling, kebal sebentar.</span></li><li><b>Serang</b><span>Memakai kartu paling depan. Angka merah = dekat, biru = jauh.</span></li><li><b>Ganti</b><span>Kartu berikutnya. Bisa juga geser kartunya.</span></li><li><b>Lompat</b><span>Tekan 2 kali = lompat lebih tinggi.</span></li><li><b>Simpan</b><span>Simpan 3 kartu, tekan lagi = jurus. Kartu menyala = pasangan kombo.</span></li></ul><p>Serangan bertabrakan? <b>Angka lebih tinggi menang.</b><br>Jurus dipatahkan <b>kartu 0</b>.</p>${seg()}<button class="go" data-go>Mulai</button><button class="gh" data-q>Keluar</button>`)};
 /* mode 2: pilih petku & lawan. Ketuk = langsung terganti di arena */
 const SIFAT={yuki:'Seimbang, sabit bulan paling jauh',mikan:'Roda api & pita yang kembali',donguri:'Berat, susah terpental',mochi:'Paling cepat, cakar beruntun',hisui:'Bisa lompat 3 kali'};
 const baris=i=>`<div class="pl" data-i="${i}">${Object.keys(GAYA).map(k=>`<button data-p="${k}" class="${PETS[i]===k?'on':''}" style="--c:${WRN[k][1]}"><img src="pet/${GAYA[k].pet}.webp" alt="" draggable="false"><span>${GAYA[k].n}</span></button>`).join('')}</div>`;
 const isiPilih=()=>`<div class="kol"><div><h3>Petmu</h3>${baris(0)}<p class="sf">${SIFAT[PETS[0]]}</p></div><div><h3>Lawan</h3>${baris(1)}</div></div>${seg()}<button class="go" data-go>Mulai</button><div class="dua"><button class="gh" data-a>Cara main</button><button class="gh" data-q>Keluar</button></div>`;
 function pilih(){paused=true;if(D){D=null;FX=[];PL.forEach(p=>p&&p.el.forEach(d=>d.remove()));PL.fill(null);DECK.forEach(k=>{CE[k].style.opacity=0;CE[k].dataset.k=-1});V.forEach(v=>v.kal=0)}ov(isiPilih(),'plh')}
 function ganti(i,k){if(PETS[i]===k)return;const lama=PETS[i];if(PETS[1-i]===k)PETS[1-i]=lama;PETS[i]=k;try{localStorage.setItem('hpo-tp-pet',PETS.join())}catch(e){}warna();P.forEach((p,j)=>p&&p.color(GAYA[PETS[j]].pet));snd('tap');$('.ov .bx').innerHTML=isiPilih()}
 function start(){D=duel({mode:o.mode,pets:PETS,ai:[null,lv],on});FX=[];stop=0;slow=1;slowT=0;endT=0;acc=0;sg1=sg4='?';el.querySelectorAll('.tph').forEach(q=>q.dataset.h='');P.forEach(p=>p&&p.calm());ov('');paused=false;title('勝負','Mulai!','#ffb93c');snd('koi');if(o.snd)o.snd.bgm(true)}
 function result(){const w=D.over.w;paused=true;ov(`<h2>${w<0?'Seri':GAYA[PETS[w]].n+' menang'+(w?'':'!')}</h2>${seg()}<button class="go" data-go>Main lagi</button>${m2?'<button class="gh" data-pl>Ganti pet</button>':''}<button class="gh" data-q>Keluar</button>`,'akhir')}
 function pause(){if(paused||!D||D.over)return;paused=true;ov(`<h2>Jeda</h2><button class="go" data-c>Lanjut</button><button class="gh" data-a>Lihat tombol & ulang</button><button class="gh" data-q>Keluar</button>`)}
 function close(){if(dead)return;dead=true;cur=null;cancelAnimationFrame(raf);P.forEach(p=>p&&p.destroy());removeEventListener('hashchange',close);document.removeEventListener('visibilitychange',vis);document.removeEventListener('keydown',kd);document.removeEventListener('keyup',kd);document.documentElement.style.overflow=of;el.remove();if(o.snd)o.snd.bgm(false);if(o.done)o.done()}
 const vis=()=>{if(document.hidden)pause()};
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.k&&e.detail===0)press(d.k);else if(b.classList.contains('x'))pause();else if(d.l){lv=d.l;try{localStorage.setItem(LK,lv)}catch(x){}el.querySelectorAll('[data-l]').forEach(x=>x.classList.toggle('on',x===b))}else if('go'in d)start();else if('c'in d){ov('');paused=false}else if('a'in d)intro();else if('pl'in d)pilih();else if(d.p)ganti(+b.parentNode.dataset.i,d.p);else if('q'in d)close()});
 addEventListener('hashchange',close);document.addEventListener('visibilitychange',vis);document.addEventListener('keydown',kd);document.addEventListener('keyup',kd);
 size();K=kmin();raf=requestAnimationFrame(loop);ov('<p>Memuat pet…</p>');pets().then(k=>{if(dead)return;k?m2&&LSG('hpo-tp-tahu')?pilih():(LSG('hpo-tp-tahu',1),intro()):ov('<p>3D gagal tampil di HP ini.</p><button class="gh" data-q>Keluar</button>')});
 return cur={close,el,get D(){return D},V,start,get paused(){return paused}}}
TPX.open=open;
})();
