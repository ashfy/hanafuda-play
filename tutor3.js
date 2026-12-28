/* Hanafuda Play — tutorial baru: 5 ronde lawan Sensei (game.html#tutorbaru, dari Developer atau link #latihan).
   Dimuat hanya saat dibuka. Satu ronde = satu hal yang diingat (keputusan Zaenal 28 Des: materi sedikit supaya mudah paham).
   Ronde 1: bunga sama, ambil. Ronde 2: kumpulkan yaku (Inoshikachō), dapat poin. Ronde 3: Stop, satu target (Bulan + Sake),
   kartunya diatur supaya yaku pertama pasti muncul. Ronde 4: Koi-Koi, dua contoh pendek (kapan lanjut, kapan jangan).
   Ronde 5: main sendiri seperti Dojo 1 (undian, koin, kartu acak, tanpa bantuan); memakai loop/doTurn game.html langsung.
   Ronde 1–4 punya alur giliran sendiri lewat K (startTutor3). Wajah Sensei: sensei/*.webp.
   TRIAL=true: versi uji. Tidak menulis hpo-tut, koleksi, atau progres Story; hadiah hanya diperlihatkan.
   Rilis ke semua pemain: TRIAL=false, lalu arahkan #tutorial (index.html GAME) ke game.html#tutorbaru. */
(function(){
/* K.two (#tutor, #tutorplus): only round 1 is played here ("samakan bunga"), then K.next() opens round 2, the guided round of game.html */
const TRIAL=true,KEY='hpo-tut3',IDLE=10000;
let K=null,T=null,run=0,iv=0,help=null;
const EN=()=>!!(window.HPO_I18N&&HPO_I18N.get()==='en'),L=(i,e)=>EN()?e:i;
const $=s=>document.querySelector(s);
const FL=()=>L(['Pinus','Plum','Sakura','Wisteria','Iris','Peony','Semanggi','Ilalang','Krisan','Maple','Willow','Paulownia'],['Pine','Plum','Cherry blossom','Wisteria','Iris','Peony','Clover','Pampas grass','Chrysanthemum','Maple','Willow','Paulownia']);
const fl=c=>`<b>${FL()[c.m]}</b>`;
/* where the flower sits on each classic card: centre x%, centre y%, ring width % of the card */
const RING=[[78,65,42],[62,42,46],[22,50,46],[75,50,50],[80,35,42],[72,47,42],[27,58,48],[58,70,50],[40,25,62],[28,28,44],[50,42,62],[70,30,48],[74,75,48],[75,45,44],[50,60,54],[32,55,52],[44,40,58],[72,40,48],[45,45,62],[45,51,62],[42,64,64],[70,67,50],[50,65,68],[48,64,68],[78,26,48],[26,30,50],[60,50,62],[36,30,54],[50,76,72],[50,76,72],[50,74,72],[50,74,72],[26,48,54],[68,70,50],[45,58,64],[52,58,64],[50,20,56],[60,53,50],[33,59,58],[80,50,48],[26,35,54],[78,30,56],[82,25,48],[50,50,80],[32,63,50],[55,35,64],[42,40,64],[38,37,60]];
/* one target at a time in round 3; the first one is what the deal is built for */
const SETS=[[[28,32],'Bulan + Sake','Moon + Sake'],[[8,32],'Tirai Sakura + Sake','Curtain + Sake'],[[24,36,20],'Babi + Rusa + Kupu-kupu','Boar + Deer + Butterfly'],[[1,5,9],'3 pita merah bertulisan','3 red ribbons with writing'],[[21,33,37],'3 pita biru','3 blue ribbons']];
const has=(i,p=0)=>K.G.cap[p].some(c=>c.id===i),left=s=>s[0].filter(i=>!has(i)).length;
function aim(){if(T.r===2)return SETS[2];if(T.r===4)return T.set;if(T.r!==3)return null;if(T.set&&!left(T.set))return T.set;const ok=s=>s&&s!==SETS[1]&&left(s)&&!s[0].some(i=>has(i,1));
 if(!ok(T.set))T.set=SETS.filter(ok).sort((a,b)=>left(a)-left(b))[0]||null;return T.set}
const STOP={};
const log=(n,d)=>K.track(K.two?n.replace('tut3','tutp'):n,{r:T?T.r:0,...d});
const ls={get:()=>{try{return Math.max(0,Math.min(5,+localStorage.getItem(KEY)||0))}catch(e){return 0}},set:v=>{try{v?localStorage.setItem(KEY,String(v)):localStorage.removeItem(KEY)}catch(e){}}};

const CSS=`
.t3 #where,.t3 #rd,.t3 #bSet,.t3 #scM,.t3 #scO,.t3 #chatB,.t3 #msg{display:none!important}.t3r1 #opp,.t3r1 #deck,.t3r1 #bHelp{display:none!important}
.t3 .app{gap:7px;--cw:clamp(40px,12.8vw,60px)}.t3r1 .app{--cw:clamp(48px,17vw,76px)}.t3 .caps .grp small{display:none}.t3 #opp{gap:0}.t3 #opp .backs{height:0;padding:0;margin:0 auto;visibility:hidden;width:60px;overflow:hidden}
.t3 #hand{--hw:clamp(56px,19vw,88px);padding-top:26px;min-height:calc(var(--hw)*1.64 + 28px)}
.t3 .caps{position:relative;padding-left:62px}.t3 .caps::before{position:absolute;left:9px;top:50%;transform:translateY(-50%);width:48px;font-size:12px;font-weight:700;line-height:1.1;content:attr(data-w)}
#t3h{display:flex;align-items:center;gap:8px;flex:1;min-width:0}#t3h b{font:800 16px/1.1 "Shippori Mincho B1",serif;white-space:nowrap}
#t3h button{min-height:44px;padding:0 10px;border-radius:12px;border:1px solid #fff3;background:#0003;color:inherit;font:700 13px "Zen Kaku Gothic New",system-ui,sans-serif;white-space:nowrap}#t3h [data-t=help]{margin-left:auto;background:var(--gold);color:#2a1a08;border-color:var(--gold)}.t3 .tools #bHelp{min-height:44px;padding:0 9px;font-size:13px}
#t3say{position:sticky;top:max(4px,env(safe-area-inset-top));z-index:8;display:flex;align-items:center;gap:10px;min-height:82px;background:var(--washi);color:var(--cink);border-radius:14px;padding:8px 10px;box-shadow:0 6px 18px #0006;font-size:15.5px;line-height:1.35}
#t3say>img{flex:none;width:66px;height:66px;border-radius:12px;object-fit:cover}
#t3say p{flex:1;margin:0;min-width:0}#t3say p b{color:#b3262b}#t3say button{flex:none;min-height:44px;padding:0 14px;border:0;border-radius:11px;background:#b3262b;color:#fff;font:700 15px "Zen Kaku Gothic New",system-ui,sans-serif}
#t3say.pop{animation:t3p .3s cubic-bezier(.2,1.5,.4,1)}@keyframes t3p{from{transform:scale(.94)}}#t3say.no{background:#ffe6c9}
#t3goal{display:flex;align-items:center;justify-content:center;gap:8px;background:var(--panel);border-radius:10px;padding:4px 9px;font-size:13px;font-weight:700}#t3goal[hidden]{display:none}#t3goal span{position:relative;width:28px;display:block}#t3goal img{width:100%;display:block;border-radius:3px;filter:grayscale(1) brightness(.75)}#t3goal .ok img{filter:none;box-shadow:0 0 0 2px var(--gold)}#t3goal .ok::after{content:"✓";position:absolute;right:-6px;bottom:-4px;width:17px;height:17px;border-radius:50%;background:#1f7a4d;color:#fff;font:800 11px/17px system-ui;text-align:center}#t3goal em{font-style:normal;color:var(--gold)}
#game .card .t3ring{position:absolute;aspect-ratio:1;transform:translate(-50%,-50%);border:3px solid #ffd21f;border-radius:50%;box-shadow:0 0 0 2px #1c1410,0 0 12px 3px #ffd21f;pointer-events:none;z-index:4;animation:t3r .7s ease-in-out infinite alternate}@keyframes t3r{to{width:calc(var(--w) + 8%)}}
#game .card.t3on{box-shadow:0 0 0 3px #ffd21f,0 0 14px #ffd21f}#hand .card.t3on{z-index:19!important}
.t3 .pile.t3on{box-shadow:0 0 0 3px #ffd21f,0 0 16px 4px #ffd21f;cursor:pointer}
#t3f{position:fixed;z-index:40;left:0;top:0;width:46px;height:46px;margin:0 0 0 -14px;pointer-events:none;transition:left .4s ease,top .4s ease;filter:drop-shadow(0 3px 4px #000a)}#t3f[hidden]{display:none}#t3f svg{display:block;width:100%;height:100%;animation:t3t .7s ease-in-out infinite alternate}@keyframes t3t{from{transform:translateY(9px)}to{transform:translateY(0) scale(.92)}}#t3f.tap svg{animation:t3k .3s ease-out}@keyframes t3k{40%{transform:translateY(-3px) scale(.72)}}
#t3ov{position:fixed;inset:0;z-index:50;background:rgba(24,4,7,.94);color:var(--washi);display:grid;place-content:center;justify-items:center;gap:14px;padding:20px;text-align:center;overflow:auto}
#t3ov .cs{display:flex;gap:0;height:150px;align-items:center}#t3ov figure{margin:0;width:82px;animation:t3j 1.6s cubic-bezier(.5,0,.2,1) both}#t3ov figure img{width:100%;display:block;border-radius:6px;box-shadow:0 6px 18px #000a}#t3ov figcaption{font-size:13px;font-weight:700;margin-top:5px}
#t3ov figure:nth-child(1){--x:-34px}#t3ov figure:nth-child(3){--x:34px}@keyframes t3j{0%{opacity:0;transform:translate(var(--x,0),60px)}30%,60%{opacity:1;transform:translate(var(--x,0),0)}100%{transform:none}}
#t3ov .yk3{font:800 56px/1 "Shippori Mincho B1",serif;color:#fff;background:#c8202f;border-radius:14px;padding:6px 18px;transform:rotate(-5deg);animation:t3s .4s cubic-bezier(.2,1.6,.4,1) 1.6s both}@keyframes t3s{from{opacity:0;transform:rotate(-5deg) scale(2.4)}}
#t3ov em{font:800 34px/1 "Shippori Mincho B1",serif;color:var(--gold);animation:t3o .4s 1.95s both}#t3ov p{margin:0;font-size:17px;line-height:1.45;max-width:20em;animation:t3o .4s 2.3s both}#t3ov p b{color:var(--hi)}#t3ov button{min-height:50px;padding:0 26px;border:0;border-radius:13px;background:#b3262b;color:#fff;font:700 17px "Zen Kaku Gothic New",system-ui,sans-serif;animation:t3o .4s 2.8s both}@keyframes t3o{from{opacity:0;transform:translateY(10px)}}
ol.t3e{list-style:none;counter-reset:n;margin:14px 0;padding:0;display:grid;gap:10px;text-align:left}ol.t3e li{counter-increment:n;display:flex;align-items:center;gap:12px;font-size:17px;line-height:1.35}ol.t3e li::before{content:counter(n);flex:none;width:32px;height:32px;border-radius:50%;background:#b3262b;color:#fff;font:800 17px/32px "Shippori Mincho B1",serif;text-align:center}
.t3x #where,.t3x #rd,.t3x #t3say,.t3x #t3goal,.t3x #chatB{display:none!important}.t3x .tools #bHelp{padding:0 10px}
.t3face{display:block;width:104px;height:104px;border-radius:50%;margin:0 auto 6px;border:3px solid #b3262b}.t3c small{display:inline-block;margin-left:8px;padding:2px 8px;border-radius:99px;background:#fff;color:#b3262b;font-size:12px;vertical-align:middle}.t3c{margin-top:14px}.t3c>b{display:block;font-size:17px;margin-bottom:10px}.t3c button{display:block;width:100%;min-height:54px;padding:8px 14px;border:0;border-radius:14px;background:#b3262b;color:#fff;font:inherit;font-size:18px;font-weight:700;box-shadow:0 4px 0 #7d171b}.t3c button.k{background:#e8b84a;color:#2a1a08;box-shadow:0 4px 0 #a97c1f}.t3c button:active{transform:translateY(3px);box-shadow:none}#modal .t3c p{margin:10px 2px 18px;font-size:15px;line-height:1.35}#modal .t3c p:last-child{margin-bottom:0}
@media (prefers-reduced-motion:reduce){#t3ov *,#t3say,#t3f svg,#game .card .t3ring{animation:none!important}#t3f{transition:none}}
@media (max-height:620px){.t3 #hand{--hw:clamp(54px,17vw,92px)}#t3say{min-height:74px}}`;
const HAND='<svg viewBox="0 0 24 24"><path d="M9 11V4.2a1.7 1.7 0 0 1 3.4 0V10l5.2 1.1c1.4.3 2.3 1.5 2.1 2.9l-.6 4.3A4.3 4.3 0 0 1 14.9 22h-2.4c-1.2 0-2.3-.5-3.1-1.4l-4.6-5.3c-.6-.7-.5-1.7.2-2.2.6-.5 1.4-.5 2 0L9 14.6z" fill="#fff" stroke="#1c1410" stroke-width="1.5" stroke-linejoin="round"/></svg>';

const D=i=>K.DECK[i],pairs=c=>K.G.field.filter(x=>x.m===c.m);
const mine=()=>!!(K&&T&&K.G&&K.G.tut===T);
const ck=t=>{if(t!==T||!mine())throw STOP};
const wait=async ms=>{const t=T;await K.wait(ms);ck(t)};

/* ---------- Sensei's words, finger, rings ---------- */
const FACE=n=>`<img src="sensei/${n}.webp" alt="">`;
function say(h,btn,cls,face){const e=$('#t3say');if(!e)return Promise.resolve();e.className=cls||'';void e.offsetWidth;if(!cls)e.classList.add('pop');
 e.innerHTML=`${FACE(face||(cls?'pikir':'jelas'))}<p>${h}</p>${btn?`<button data-n>${btn}</button>`:''}`;
 if(!btn)return Promise.resolve();const t=T;return new Promise((r,j)=>{e.querySelector('[data-n]').onclick=()=>{K.SND.play('open');if(t!==T||!mine())return j(STOP);e.querySelector('[data-n]').remove();r()}})}
const happy=(h,btn)=>say(h,btn,'','senang'),cheer=(h,btn)=>say(h,btn,'','semangat'),think=h=>say(h,null,'','pikir');
const next=()=>L('Lanjut','Next');
function mark(h,f,finger){T.h=h;T.f=f;T.fg=!!finger;paint();place()}
const clear=()=>{T.h=T.f=null;T.fg=false;T.pile=false;paint();place()};
const cardEl=(id,z)=>$(`#game .card[data-id="${id}"][data-z="${z}"]`);
function target(){const g=K.G;if(T.pile)return $('#pile');if(!T.fg||T.h==null)return null;if(g.sel&&g.sel.id===T.h&&T.f==null&&$('.lay'))return $('.lay');
 return g.sel&&g.sel.id===T.h&&T.f!=null?cardEl(T.f,'f'):cardEl(T.h,'h')}
function place(){const f=$('#t3f');if(!f)return;const e=mine()&&target();if(!e){f.hidden=true;return}
 const r=e.getBoundingClientRect();f.style.left=r.left+r.width*.5+'px';f.style.top=Math.min(innerHeight-40,r.top+r.height*(e.classList.contains('lay')?.78:.52))+'px';f.hidden=false}
function paint(){if(!mine()||T.r===5)return;const g=K.G;
 document.querySelectorAll('#game .t3ring').forEach(e=>e.remove());document.querySelectorAll('#game .t3on').forEach(e=>e.classList.remove('t3on'));
 [[T.h,'h'],[T.f,'f']].forEach(([id,z])=>{if(id==null)return;const e=cardEl(id,z);if(!e)return;e.classList.add('t3on');if(T.f==null)return;const r=RING[id];e.insertAdjacentHTML('beforeend',`<span class="t3ring" style="--w:${r[2]}%;width:${r[2]}%;left:${r[0]}%;top:${r[1]}%"></span>`)});
 if(T.only!=null)document.querySelectorAll('#hand .card').forEach(e=>e.classList.toggle('toff',+e.dataset.id!==T.only));
 if(T.pile){const p=$('#pile');if(p)p.classList.add('t3on')}
 if(T.r>2&&T.open&&!g.sel)document.querySelectorAll('#hand .card').forEach(e=>{if(pairs(D(+e.dataset.id)).length)e.classList.add('hint')});
 const a=$('#opp .caps'),b=$('#me .caps');if(a)a.dataset.w=L('Diambil Sensei','Sensei took');if(b)b.dataset.w=L('Kartu kamu','Your cards');goal()}
function goal(){const e=$('#t3goal');if(!e)return;const s=aim();e.hidden=!s;if(!s)return;const n=left(s),k=s[0].length;
 e.innerHTML=s[0].map(i=>`<span class="${has(i)?'ok':''}"><img src="cards/${i}.webp" alt="${nm(D(i))}"></span>`).join('')+`<div>${T.r===2?L(`${k-n} dari ${k}`,`${k-n} of ${k}`)+` · <em>Yaku = 5 ${L('poin','points')}</em>`:`${L(s[1],s[2])} · <em>${n?L(`kurang ${n}`,`${n} to go`):L('yaku jadi!','yaku made!')}</em>`}</div>`}
const NE={crane:'Crane',warbler:'Warbler',curtain:'Curtain',cuckoo:'Cuckoo',bridge:'Bridge',butterfly:'Butterfly',boar:'Boar',moon:'Moon',geese:'Geese',sake:'Sake cup',deer:'Deer',rain:'Rain man',swallow:'Swallow',lightning:'Lightning',phoenix:'Phoenix',poem:'Poetry ribbon',red:'Red ribbon',blue:'Blue ribbon'};
const NI={boar:'Babi',curtain:'Tirai'};
const nm=c=>c.s?L(NI[c.s]||c.nm,NE[c.s]):FL()[c.m];
function shake(id,z){const e=cardEl(id,z);if(e&&e.animate)e.animate([{translate:'-6px'},{translate:'6px'},{translate:'-4px'},{translate:'0'}],{duration:280})}

/* ---------- help ---------- */
function best(){const g=K.G,cap=g.cap[0];let b=null,s0=-1e9;
 for(const c of g.hands[0])for(const x of pairs(c)){let s=K.worth(cap,[c,x])+K.val(x)*.2;const am=aim();if(am&&[c.id,x.id].some(i=>am[0].includes(i)))s+=100;if(s>s0){s0=s;b={h:c.id,f:x.id}}}
 if(b)return b;const l=g.hands[0].slice().sort((a,z)=>K.val(a)-K.val(z))[0];return l?{h:l.id,f:null}:null}
function why(b){const s=aim();return s&&b.f!=null&&[b.h,b.f].some(i=>s[0].includes(i))?L(` Ini untuk yaku <b>${s[1]}</b>.`,` It helps the <b>${s[2]}</b> yaku.`):''}
/* the "Taruh di sini" box of game.html; a player who turned it off taps the card once more instead */
const box=()=>K.place()?L('kotak <b>Taruh di sini</b>','the <b>Place here</b> box'):L('kartu itu <b>sekali lagi</b>','the card <b>once more</b>');
function doHelp(auto){if(!mine()||!T.open)return;const g=K.G;log('tut3_help',{auto:auto?1:0});
 if(g.choose){say(L('Dua kartu di meja cocok. Ketuk salah satu yang menyala.','Two table cards match. Tap one of the glowing cards.'));return}
 if(T.pile){place();return}
 const b=T.goalCard?T.goalCard():best();if(!b)return;g.sel=null;K.show();mark(b.h,b.f,true);const c=D(b.h);
 say(b.f==null?L(`Tidak ada bunga yang sama. Ketuk ${fl(c)}, lalu ${box()}.`,`No matching flower. Tap ${fl(c)}, then ${box()}.`):L(`Ketuk ${fl(c)} di tanganmu, lalu ${fl(c)} di meja.${T.r>2?why(b):''}`,`Tap ${fl(c)} in your hand, then ${fl(c)} on the table.${T.r>2?why(b):''}`))}
const idle=()=>{clearTimeout(help);if(mine()&&T.open)help=setTimeout(()=>{if(mine()&&T.open&&!document.hidden&&$('#modal').hidden)doHelp(true);else idle()},IDLE)};

/* ---------- one player card: opens the hand and waits for a finished choice ---------- */
/* o: {only, guide, hint, txt, can(c)} */
function ask(o){const t=T,g=K.G;T.o=o;T.only=o.only??null;T.goalCard=o.goal||null;T.open=true;K.busy=false;g.turn=0;g.sel=null;K.show();
 if(o.mark)mark(o.mark.h,o.mark.f,o.guide);else clear();if(o.txt)say(o.txt);idle();
 return new Promise((r,j)=>{T.done=(c,x)=>{clearTimeout(help);T.open=false;T.only=null;t===T&&mine()?r([c,x]):j(STOP)}})}
const T0=()=>({okHand:c=>{if(!T.open)return false;const g=K.G;if(T.only!=null&&T.only!==c.id){shake(c.id,'h');place();say(L(`Yang menyala dulu: ${fl(D(T.only))}.`,`The glowing one first: ${fl(D(T.only))}.`),null,'no');idle();return false}
  if(!pairs(c).length&&T.r!==3&&g.hands[0].some(x=>pairs(x).length)){shake(c.id,'h');say(L(`${fl(c)} tidak ada di meja. Pilih kartu yang bunganya ada di meja.`,`There is no ${fl(c)} on the table. Pick a card whose flower is on the table.`),null,'no');idle();return false}
  return true},
 okField:()=>true,nope:()=>{},hide:()=>{},paint,
 at:ev=>{if(ev!=='sel'||!T.open)return;const c=K.G.sel,m=pairs(c);idle();
  if(T.h!==c.id){T.h=c.id;T.fg=false}
  if(!m.length){T.f=null;T.fg=T.fg||T.r===1;paint();place();say(L(`Tidak ada yang sama. Ketuk ${box()}.`,`No match. Tap ${box()}.`));return}
  if(m.length===1)T.f=m[0].id;else if(!m.some(x=>x.id===T.f))T.f=null;paint();place();
  say(m.length===1?L(`Sekarang ketuk ${fl(c)} di meja.`,`Now tap ${fl(c)} on the table.`):m.length===2?L(`Dua ${fl(c)} di meja. Pilih satu yang mau kamu ambil.`,`Two ${fl(c)} cards on the table. Choose the one you want.`):L(`Tiga ${fl(c)} di meja. Ambil semuanya! Ketuk salah satu.`,`Three ${fl(c)} cards. Take them all! Tap one.`))},
 play:(c,x)=>{if(T.open&&T.done){const d=T.done;T.done=null;d(c,x)}},
 quit:()=>log('tut3_quit'),classic:true,lay:true});
/* round 5: game.html plays it exactly like a normal match; only the end comes back here */
const FREE=()=>({r:5,free:true,classic:true,lay:true,open:false,h:null,f:null,okHand:()=>true,okField:()=>true,nope:()=>{},hide:()=>{},paint:()=>{},at:()=>{},allow:null,
 aiMove:()=>K.aiMove(),koi:()=>K.askKoi0(K.G,K.G.last[0]),end:()=>{},quit:()=>log('tut3_quit')});
/* taps the game itself ignores: wrong flower, table before hand, the deck */
function tap(e){if(!mine()||!T.open||!$('#modal').hidden)return;const g=K.G;
 if(T.pile){if(e.target.closest('#pile')){e.stopPropagation();T.pileOk()}return}
 if(g.choose)return;const b=e.target.closest('#field .card');
 if(!g.sel){if(b){e.stopPropagation();shake(+b.dataset.id,'f');say(L('Ketuk dulu kartu <b>di tanganmu</b>, di bawah.','First tap a card <b>in your hand</b>, below.'),null,'no');idle()}return}
 const m=pairs(g.sel);if(!m.length){if(e.target.closest('.table')){e.stopPropagation();T.play(g.sel,null)}return}
 if(b){const c=D(+b.dataset.id);if(c.m!==g.sel.m){e.stopPropagation();shake(c.id,'f');say(L(`Itu ${fl(c)}. Kamu butuh ${fl(g.sel)}, bunganya harus sama.`,`That is ${fl(c)}. You need ${fl(g.sel)}: the flower must match.`),null,'no');if(m.length===1){T.f=m[0].id;T.fg=true;paint();place()}idle()}}}

/* ---------- table moves ---------- */
async function lay(p,c,x){const t=T,g=K.G;K.busy=true;g.sel=null;clear();g.hands[p]=g.hands[p].filter(y=>y!==c);await K.resolve(p,c,x,p?'opp':null);ck(t)}
async function draw(p,id){const t=T,g=K.G,c=D(id);g.deck=g.deck.filter(y=>y!==c);g.drawn=c;K.SRC[c.id]='deck';K.show();await wait(1000);
 const m=pairs(c);let x=null;if(m.length===2){if(p)x=soft(m);else{say(L(`${fl(c)} dari tumpukan cocok dengan dua kartu. Pilih satu!`,`${fl(c)} from the deck matches two cards. Choose one!`));T.open=true;idle();x=await K.askChoose(c);clearTimeout(help);ck(t);T.open=false}}
 g.drawn=null;await K.resolve(p,c,x,null);ck(t);return m.length}
const KEYC=[28,32,8,1,5,9,24,36,20];
const soft=m=>m.slice().sort((a,b)=>(KEYC.includes(a.id)-KEYC.includes(b.id))||K.val(a)-K.val(b))[0];
async function deal(r,me,op,fd,dk,txt,cap){const t=T;K.busy=true;const g=K.G,used=new Set([...me,...op,...fd,...(cap||[]).flat()]);
 const rest=dk||[];K.DECK.forEach(c=>{if(!used.has(c.id)&&!rest.includes(c.id))rest.push(c.id)});
 Object.assign(g,{hands:[[],[]],field:[],deck:rest.map(D),cap:cap?cap.map(a=>a.map(D)):[[],[]],drawn:null,land:null,sel:null,choose:null});K.show();await wait(250);
 await K.banner(['一','二','三','四'][r-1],txt,1300);ck(t);
 Object.assign(g,{hands:[me.map(D),op.map(D)],field:fd.map(D),dealing:true});K.show();await wait(1000);
 try{const h=$('#hand').getBoundingClientRect();if(h.bottom>innerHeight)scrollBy({top:h.bottom-innerHeight+8,behavior:'smooth'})}catch(e){}}

/* ---------- round 1 ---------- */
async function r1(){const g=K.G;say(K.two?L('<b>Selamat datang di dojo!</b> Aku Sensei Tutor.','<b>Welcome to the dojo!</b> I’m Sensei Tutor.'):L('Halo! Aku Sensei Tutor. Kita langsung main, ya.','Hi! I’m Sensei Tutor. Let’s play right away.'));
 await deal(1,[10,38,22,34,2],[],[9,36,20,32,4,16],null,K.two?L('Ronde 1 · Samakan bunga','Round 1 · Match the flowers'):L('Ronde 1 · Ambil kartu','Round 1 · Take cards'));
 await say(L('<b>Ambil kartu</b> sebanyak mungkin. Lihat aku dulu.','<b>Take cards</b>, as many as you can. Watch me first.'),L('Mulai','Start'));
 /* Sensei shows it with the player's own cards: same gesture the player makes next */
 T.only=10;mark(10,9,true);say(L('Ini <b>Sakura</b>. Di meja juga ada <b>Sakura</b>. Bunganya sama!','This is a <b>Cherry blossom</b>. There is one on the table too. Same flower!'));await wait(3000);
 $('#t3f').classList.add('tap');g.sel=D(10);K.show();K.SND.play('open');place();await wait(1300);$('#t3f').classList.remove('tap');void $('#t3f').offsetWidth;$('#t3f').classList.add('tap');await wait(350);$('#t3f').classList.remove('tap');T.only=null;
 await lay(0,D(10),D(9));await happy(L('Bunga sama, <b>ambil keduanya</b>!','Same flower: <b>take both</b>!'),next());
 let[c,x]=await ask({only:38,mark:{h:38,f:36},guide:true,goal:()=>({h:38,f:36}),txt:L('Sekarang kamu! Ketuk <b>Maple</b> di tanganmu.','Your turn! Tap the <b>Maple</b> in your hand.')});
 await lay(0,c,x);await happy(L('Dapat! Gambarnya boleh beda, <b>bunganya sama</b>.','Got it! The picture may differ, <b>the flower is the same</b>.'),next());
 [c,x]=await ask({only:22,mark:{h:22,f:20},goal:()=>({h:22,f:20}),txt:L('Lagi! Pakai <b>Peony</b> yang menyala.','Again! Use the glowing <b>Peony</b>.')});
 await lay(0,c,x);K.SND.vib(30);
 [c,x]=await ask({txt:L('Sekarang <b>coba sendiri</b>. Cari bunga yang sama!','Now <b>try it yourself</b>. Find the same flower!')});
 await lay(0,c,x);
 [c,x]=await ask({mark:{h:2,f:null},guide:true,txt:L('<b>Pinus</b> tidak ada di meja? Taruh saja di meja.','No <b>Pine</b> on the table? Just put it down there.')});
 await lay(0,c,null);
 await K.banner('合格',L(`Ronde 1 selesai · ${g.cap[0].length} kartu terkumpul`,`Round 1 done · ${g.cap[0].length} cards taken`),1700);ck(T);
 if(K.two)return more();
 await happy(L('Ingat: <b>bunga sama, ambil!</b>','Remember: <b>same flower, take it!</b>'),L('Ronde 2','Round 2'))}

/* extra practice after round 1 of the two-round tutorial: as often as the player likes, 4 new flowers each time, no example first.
   The first set leaves out the flowers of round 1; the lightning card (43) hardly shows its willow, so it stays out. */
async function more(){const t=T,g=K.G;let old=[0,2,5,8,9];
 for(let n=0;;n++){const b1=`<button data-act="more"${n?' class="k"':''}>${L('Coba bunga lain','Try another flower match')}</button><p>${L('Bunganya baru, kamu cari sendiri.','New flowers, and you find the matches.')}</p>`,b2=`<button data-act="go"${n?'':' class="k"'}>${L('Lanjut ke ronde 2','Go to round 2')}</button><p>${L('Main satu ronde sungguhan.','Play one real round.')}</p>`;
  say(L('Ingat: <b>bunga sama, ambil!</b>','Remember: <b>same flower, take it!</b>'),null,'','senang');
  const a=await K.modal(`<div translate="no"><img class="t3face" src="sensei/${n?'senang':'semangat'}.webp" alt=""><h2 style="text-align:center">${n?L('Semua cocok!','All matched!'):L('Mau coba lagi?','Want to try again?')}</h2></div><div class="t3c" translate="no">${n?b2+b1:b1+b2}</div>`);ck(t);if(a!=='more')return;
  log('tut3_more',{n:n+1});const mo=K.shuffle([...Array(12).keys()].filter(m=>!old.includes(m))),pick=mo.slice(0,4),rest=K.shuffle([...Array(12).keys()].filter(m=>!pick.includes(m))).slice(0,2);old=pick;
  const two=pick.map(m=>K.shuffle([0,1,2,3].map(i=>m*4+i).filter(i=>i!==43)));
  await deal(1,two.map(c=>c[0]),[],K.shuffle([...two.map(c=>c[1]),...rest.map(m=>m*4+2)]),null,L('Coba bunga lain','Try another flower match'));
  for(let i=0;i<4;i++){const[c,x]=await ask({txt:i?L(`Cocok! Cari lagi, tinggal <b>${4-i}</b>.`,`A match! Find <b>${4-i}</b> more.`):L('Cari sendiri. <b>Bunga mana yang sama?</b>','Find it yourself. <b>Which flowers are the same?</b>')});await lay(0,c,x);K.SND.vib(20)}
  await K.banner('合格',L('4 pasang bunga cocok!','4 flower pairs matched!'),1500);ck(t)}}

/* ---------- round 2 ---------- */
function ov(html){const o=document.createElement('div');o.id='t3ov';o.setAttribute('translate','no');o.innerHTML=html;document.body.appendChild(o);const t=T;return new Promise((r,j)=>{o.onclick=e=>{if(!e.target.closest('button'))return;o.remove();K.SND.play('open');t===T&&mine()?r():j(STOP)}})}
async function r2(){const g=K.G;g.deck=[];K.show();say(L('Ronde 2: kartu jadi poin.','Round 2: cards become points.'));
 K.SND.play('yaku',1.6);
 await ov(`<div class="cs">${[24,36,20].map(i=>`<figure><img src="cards/${i}.webp" alt=""><figcaption>${nm(D(i))}</figcaption></figure>`).join('')}</div><div class="yk3">YAKU!</div><em>+5 ${L('poin','points')}</em><p>${L('<b>Yaku</b> = kombinasi kartu yang menghasilkan poin. <b>Poin terbanyak menang!</b>','<b>Yaku</b> = a set of cards that scores points. <b>Most points wins!</b>')}</p><button>${L('Kumpulkan 3 kartu ini','Collect these 3 cards')}</button>`);
 const PD=[8,0,17,41,46],SD=[20,44,33,3,42],SM=[12,2,28,18,29];
 await deal(2,[5,22,26,38,45],SM,[6,10,14,24,30,36],[...PD,...SD],L('Ronde 2 · Buat yaku','Round 2 · Make a yaku'));
 for(let n=0;n<5;n++){
  const miss=[24,36,20].filter(i=>!g.cap[0].some(c=>c.id===i)).map(i=>`<b>${nm(D(i))}</b>`);
  const[c,x]=await ask({txt:n===0?L('<b>Babi</b> dan <b>Rusa</b> ada di meja. Ambil salah satu!','The <b>Boar</b> and <b>Deer</b> are on the table. Take one!'):n===1?L(`<b>Kupu-kupu</b> muncul di meja! Kurang ${miss.join(' dan ')}.`,`The <b>Butterfly</b> is on the table! Missing: ${miss.join(' and ')}.`):L(`Giliranmu. Kurang ${miss.join(' dan ')}.`,`Your turn. Still missing: ${miss.join(' and ')}.`)});
  await lay(0,c,x);if(K.score(g.cap[0]))break;
  if(n===0){T.pile=true;T.open=true;paint();place();say(L('Lalu buka <b>1 kartu tumpukan</b>. Ketuk!','Then turn over <b>1 deck card</b>. Tap it!'));idle();const t=T;await new Promise(r=>{T.pileOk=r});clearTimeout(help);ck(t);T.open=false;clear();K.SND.play('open')}
  else say(L('Buka 1 kartu dari tumpukan…','Turning over 1 deck card…'));
  const m=await draw(0,PD[n]);if(K.score(g.cap[0]))break;
  (m?happy:say)(m?L('Cocok! Kamu dapat lagi.','A match! You get those too.'):L('Tidak ada yang sama, jadi tetap di meja.','No match, so it stays on the table.'));await wait(1700);
  /* Sensei */
  g.turn=1;K.show();const s=D(SM[n]);say(n?L('Giliranku…','My turn…'):L('Giliranku. Aku juga mengambil kartu.','My turn. I take cards too.'));await wait(n?900:1700);
  await lay(1,s,null);await wait(n?300:700);await draw(1,SD[n])}
 const y=K.yaku(g.cap[0])[0];happy(L('Lengkap! <b>Babi + Rusa + Kupu-kupu</b> jadi yaku.','Complete! <b>Boar + Deer + Butterfly</b> makes a yaku.'));if(K.SND.playYaku)K.SND.playYaku(true,5);
 await K.banner(y[3],`${y[0]} · 5 ${L('poin','points')}`,2200,K.formers(g.cap[0],y[0]));ck(T);
 await happy(L('<b>+5 poin</b>, kamu menang! Ingat: <b>kumpulkan yaku, dapat poin.</b>','<b>+5 points</b>, you win! Remember: <b>collect yaku, score points.</b>'),L('Ronde 3','Round 3'))}

/* ---------- round 3 ---------- */
const wouldYaku=(p,add)=>K.score(K.G.cap[p].concat(add))>K.G.last[p];
/* Sensei holds back here: the player's first yaku must come */
function sensei(){const g=K.G,o=[];
 for(const c of g.hands[1]){const m=pairs(c);if(!m.length)o.push([KEYC.includes(c.id)?-6:-3,c,null]);else{const xs=m.length===2?[soft(m)]:m,ad=[c,...xs];o.push([(wouldYaku(1,ad)?-100:0)-ad.filter(z=>KEYC.includes(z.id)).length*8+Math.random()*2,c,m.length===2?xs[0]:null])}}
 o.sort((a,b)=>b[0]-a[0]);return[o[0][1],o[0][2]]}
/* crane, curtain, rain man and phoenix stay in the deck: only Moon + Sake is in reach, the curtain is the topic of round 4 */
function nextCard(p,n){const g=K.G,d=g.deck.filter(c=>![0,8,40,44].includes(c.id));
 const take=c=>{const m=pairs(c);return m.length?[c,...(m.length===2?[p?soft(m):m.slice().sort((a,b)=>K.val(b)-K.val(a))[0]]:m)]:[]};
 if(p){/* never a yaku for Sensei, no key card taken; the sake cup turns up early on the table */
  const sk=d.find(c=>c.id===32);if(sk&&n>=2&&!pairs(sk).length)return 32;
  return d.map(c=>{const t=take(c);return[(wouldYaku(1,t)?-100:0)-t.filter(z=>KEYC.includes(z.id)).length*8-(t.length?0:KEYC.includes(c.id)?3:0)-(c.m===8&&!has(32)?20:0)+Math.random(),c.id]}).sort((a,b)=>b[0]-a[0])[0][1]}
 /* keep the lesson clean: once the yaku is made the deck adds no second one */
 if(K.score(g.cap[0]))return d.map(c=>[(wouldYaku(0,take(c))?-9:0)+Math.random(),c.id]).sort((a,b)=>b[0]-a[0])[0][1];
 if(n<3)return d.map(c=>{const t=take(c);return[(t.length&&wouldYaku(0,t)?-9:t.length?1:0)+Math.random()-(c.id===32?5:0)-(c.m===8?20:0),c.id]}).sort((a,b)=>b[0]-a[0])[0][1];
 return d.map(c=>{const t=take(c);return[(t.length&&wouldYaku(0,t)?100:0)+(t.length?K.worth(g.cap[0],t):-5),c.id]}).sort((a,b)=>b[0]-a[0])[0][1]}
const x2=n=>n>=7?n*2:n;
const pick=(h,rows)=>K.modal(`${h}<div class="t3c" translate="no">${rows.map(([a,t,p,tag])=>`<button data-act="${a}"${a==='koi'?' class="k"':''}>${t}${tag?` <small>${tag}</small>`:''}</button><p>${p}</p>`).join('')}</div>`);
const stopRow=(n,tag)=>['stop',L(`Stop, ambil ${x2(n)} poin`,`Stop, take ${x2(n)} points`),L('Ronde selesai, poin jadi milikmu.','The round ends and the points are yours.')+(n>=7?L(` ${n} poin dikali 2, karena 7 ke atas.`,` ${n} points are doubled, because it is 7 or more.`):''),tag];
const koiRow=()=>['koi',L('Koi-Koi, lanjut main','Koi-Koi, keep playing'),L('Cari yaku lagi. Tapi kalau Sensei dapat yaku duluan, <strong>poinmu hilang</strong>.','Go for another yaku. But if Sensei makes one first, <strong>you lose your points</strong>.')];
async function shout(p,t){for(const y of K.yaku(K.G.cap[p]).filter(t||(()=>true))){if(K.SND.playYaku)K.SND.playYaku(!p,y[2]);await K.banner(y[3],`${p?'Sensei · ':''}${y[0]} · ${y[2]} ${L('poin','points')}`,1600,K.formers(K.G.cap[p],y[0]));ck(T)}}
const won=async n=>{happy(L(`Kamu menang <b>+${x2(n)} poin</b>!`,`You win <b>+${x2(n)} points</b>!`));await K.banner('勝',L(`Kamu menang · ${x2(n)} poin`,`You win · ${x2(n)} points`),1900);ck(T)};
const fresh=()=>{const g=K.G;g.last=[0,0];g.koi=[0,0];g.klog=[[],[]];g.lastY=[[],[]];g.deck=[];K.show()};
async function r3(){const g=K.G,t=T;fresh();
 await deal(3,[2,6,11,22,31,35,38,45],[14,18,26,29,41,46,7,37],[4,9,16,23,28,39,43,47],null,L('Ronde 3 · Stop','Round 3 · Stop'));
 const got=()=>K.score(g.cap[0]);
 for(let n=1;n<=8&&!got();n++){
  const[c,x]=await ask({txt:n===1?L('Targetmu: <b>Bulan + Sake</b>. Bulan sudah di meja!','Your target: <b>Moon + Sake</b>. The Moon is on the table!'):g.field.some(c=>c.id===32)&&!has(32)?L('<b>Sake</b> muncul di meja. Ambil!','The <b>Sake cup</b> is on the table. Take it!'):L('Giliranmu.','Your turn.')});
  say(L('Lalu buka 1 kartu dari tumpukan…','Then 1 card from the deck…'));
  await lay(0,c,x);await draw(0,nextCard(0,n));if(got())break;
  g.turn=1;K.show();say(L('Giliran Sensei…','Sensei’s turn…'));await wait(900);const mv=sensei();await lay(1,mv[0],mv[1]);await draw(1,nextCard(1,n))}
 clear();const tot=got();
 if(!tot){await think(L('Kartu habis dan belum ada yaku. Kita ulang, ya!','No cards left and no yaku yet. Let’s try again!'));await wait(2600);return r3()}
 g.last[0]=tot;K.show();happy(L('Kamu dapat yaku!','You made a yaku!'));await shout(0);
 say(L('Dapat yaku? Kamu boleh bilang <b>Stop</b>.','Made a yaku? You may say <b>Stop</b>.'));
 await pick(`<h2>${L('Kamu punya yaku!','You have a yaku!')}</h2>${K.ycards(g.cap[0])}`,[stopRow(tot)]);ck(t);
 await won(tot);
 await say(L('Ingat: dapat yaku, bilang <b>Stop</b>, poin jadi milikmu.','Remember: make a yaku, say <b>Stop</b>, and the points are yours.'),L('Ronde 4','Round 4'))}

/* ---------- round 4: Koi-Koi. Example 1: one card short of a second yaku, go on. Example 2: Sensei is one card short, stop ---------- */
async function r4(){const g=K.G,t=T,MINE=[28,30,32,34];fresh();
 await deal(4,[10,22,42],[18,2],[8,17,25,3],[46],L('Ronde 4 · Koi-Koi','Round 4 · Koi-Koi'),[MINE,[13,14]]);
 g.last[0]=5;T.set=SETS[1];paint();
 await say(L('Kamu sudah punya <b>Bulan + Sake</b>, 5 poin. Mau lebih?','You already have <b>Moon + Sake</b>, 5 points. Want more?'),next());
 T.h=10;T.f=8;paint();await say(L('Lihat! <b>Tirai Sakura</b> bisa kamu ambil. Itu jadi yaku kedua.','Look! You can take the <b>Curtain</b>. That makes a second yaku.'),next());clear();
 await pick(`<h2>${L('Yaku kedua sudah dekat!','A second yaku is close!')}</h2>`,[koiRow()]);ck(t);
 g.koi[0]++;K.show();await K.banner('こいこい',L('Kamu melanjutkan!','You keep playing!'),1300);ck(t);
 g.turn=1;K.show();say(L('Giliranku dulu… semoga aku dapat yaku!','My turn first… I hope I make a yaku!'));await wait(1500);await lay(1,D(18),D(17));await draw(1,46);
 think(L('Yah, belum dapat.','Oh well, not yet.'));await wait(1300);
 const[c,x]=await ask({goal:()=>({h:10,f:8}),txt:L('Giliranmu. Ambil <b>Tirai Sakura</b>!','Your turn. Take the <b>Curtain</b>!')});
 await lay(0,c,x);const tot=K.score(g.cap[0]);g.last[0]=tot;K.show();happy(L('Yaku kedua! Poinmu bertambah.','A second yaku! Your points grow.'));await shout(0,y=>K.formers(g.cap[0],y[0]).some(z=>(z.id??z)===8));
 await pick(`<h2>${L('Sekarang ambil poinmu!','Now take your points!')}</h2>${K.ycards(g.cap[0])}`,[stopRow(tot)]);ck(t);await won(tot);
 await say(L('Hampir dapat yaku lagi? <b>Koi-Koi!</b>','Close to another yaku? <b>Koi-Koi!</b>'),next());
 /* example 2 */
 fresh();T.set=null;await deal(4,[2,14,45],[22,6],[20,10,17,41],[47],L('Kapan jangan Koi-Koi?','When not to Koi-Koi?'),[MINE,[24,26,36,38]]);
 g.last[0]=5;K.show();
 await say(L('Sekarang lihat kartuku: sudah ada <b>Babi + Rusa</b>.','Now look at my cards: I have the <b>Boar + Deer</b>.'),next());
 T.f=20;paint();await say(L('<b>Kupu-kupu</b> ada di meja. Kalau kuambil, aku dapat yaku!','The <b>Butterfly</b> is on the table. If I take it, I make a yaku!'),next());clear();
 const a=await pick(`<h2>${L('Sensei hampir dapat yaku!','Sensei is close to a yaku!')}</h2>`,[stopRow(5,L('Saran Sensei','Sensei’s tip')),koiRow()]);ck(t);log('tut3_choice',{c:a==='stop'?'stop':'koi',pts:5});
 if(a==='stop')await won(5);
 else{await K.banner('こいこい',L('Kamu melanjutkan!','You keep playing!'),1300);ck(t);g.turn=1;K.show();say(L('Giliranku…','My turn…'));await wait(900);await lay(1,D(22),D(20));await shout(1);
  await say(L('Aku dapat yaku duluan, jadi <b>poinmu hilang</b>.','I made a yaku first, so <b>your points are gone</b>.'),next())}
 await say(L('Ingat: Sensei hampir dapat yaku? <b>Stop</b> saja.','Remember: is Sensei close to a yaku? Just <b>Stop</b>.'),next());
 await cheer(L('Sekarang <b>main sendiri</b>, tanpa bantuanku. Kamu bisa!','Now <b>play on your own</b>, without my help. You can do it!'),L('Siap!','Ready!'))}

/* ---------- round 5: one real round against a Dojo 1 level Sensei, run by game.html's own loop ---------- */
async function r5(){const g=K.G,t=T,d0=K.DOJO[0].matches[0];g.ai={...g.ai,d:d0.d,koi:d0.koi,fav:d0.fav};g.coins=[d0.c,d0.c];g.start=d0.c;g.dealer=Math.random()<.5?0:1;g.turn=-1;g.oyaHide=true;
 /* no lucky-hand deals (Teshi, Kuttsuki): they would end the round before a card is played */
 let d;do{d=K.shuffle(K.DECK.slice())}while(K.instant(d.slice(0,8))||K.instant(d.slice(8,16))||d.slice(16,24).some((c,i,a)=>a.filter(x=>x.m===c.m).length===4));
 g.deck=d.slice();K.busy=true;K.show();scrollTo(0,0);
 await K.banner('五',L('Ronde 5 · Main sendiri','Round 5 · On your own'),1400);ck(t);await K.oyaReady();ck(t);await K.oyaDraw(g,Math.random());ck(t);
 g.oyaHide=false;g.turn=g.dealer;Object.assign(g,{hands:[d.slice(0,8).sort((a,b)=>a.id-b.id),d.slice(8,16)],field:d.slice(16,24),deck:d.slice(24),dealing:true});K.show();await wait(1100);
 await K.banner('始',g.dealer?L('Sensei jalan duluan','Sensei goes first'):L('Kamu jalan duluan','You go first'),1200);ck(t);
 const w=await new Promise(r=>{t.end=r;K.loop()});ck(t);
 K.busy=true;g.ended=true;g.sel=null;K.SND.koi(false);K.show();let pts=0,pay=0;
 if(w!==null){pts=K.score(g.cap[w]);const m=(pts>=7?2:1)*(g.koi[1-w]?2:1);pts*=m;pay=Math.min(pts,g.coins[1-w]);
  await K.banner(w?'負':'勝',w?L(`Sensei menang · ${pts} poin`,`Sensei wins · ${pts} points`):L(`Kamu menang · ${pts} poin`,`You win · ${pts} points`),1500);ck(t);
  await K.coinFly(1-w,w,pay,false,g.coins.slice());ck(t);g.coins[w]+=pay;g.coins[1-w]-=pay;K.show();await wait(500)}
 const win=w===0;log('tut3_r5',{w:w===null?'draw':win?'win':'lose',pts});
 if(!win){const a=await K.modal(`<div translate="no"><img class="t3face" src="sensei/semangat.webp" alt=""><h2>${w===null?L('Belum ada yang dapat yaku','Nobody made a yaku'):L('Sensei menang kali ini','Sensei wins this time')}</h2></div>${w===null?'':K.ycards(g.cap[1])}<div translate="no"><p>${L('Tidak apa-apa. Mau coba sekali lagi?','No problem. Want to try once more?')}</p><div class="row"><button data-act="next">${L('Lanjut','Continue')}</button><button data-act="again" class="pri">${L('Coba lagi','Try again')}</button></div></div>`);ck(t);
  if(a==='again')return'again'}
 return{w:win?1:0}}

/* ---------- end ---------- */
async function fin(res){const t=T;log('tut3_done',{full:res?1:0,win:res&&res.w?1:0});ls.set(0);let gift=false,n=1;
 if(res){if(TRIAL)gift=true;else{let first=true;try{first=!JSON.parse(localStorage.getItem('hpo-tut'));localStorage.setItem('hpo-tut','1')}catch(e){}if(first)K.track('tutorial_done',{mode:'live'});
   gift=first&&!K.story.cards.includes(0)&&!K.dojoDone(0);if(gift){K.story.cards.push(0);K.save();n=K.story.cards.length}}
  K.SND.play('win');
  if(gift&&window.HPO_REWARD){await wait(300);await HPO_REWARD.show([{imgs:['themes/washi/c/0.webp'],tag:['🎁 HADIAH PERTAMA','🎁 FIRST REWARD'],t:['Kartu Ukiyo-e pertamamu','Your first Ukiyo-e card'],s:[`Bangau Pinus · ${n}/48`,`Pine Crane · ${n}/48`]}]);ck(t)}}
 for(;;){const a=await K.modal(`<div translate="no"><div class="tend"><img class="t3face" src="sensei/${res?'senang':'semangat'}.webp" alt=""><h2>${res?L('Kamu sudah bisa main!','You can play now!'):L('Siap main?','Ready to play?')}</h2></div><ol class="t3e"><li><span>${L('<b>Bunga sama</b>, ambil.','<b>Same flower</b>, take it.')}</span></li><li><span>${L('Makin banyak <b>yaku</b>, makin banyak poin.','More <b>yaku</b>, more points.')}</span></li><li><span>${L('<b>Stop</b> ambil poin. <b>Koi-Koi</b> cari yaku lagi, tapi berisiko.','<b>Stop</b> takes the points. <b>Koi-Koi</b> goes for more, at a risk.')}</span></li></ol>${gift?`<div class="tgot"><img src="themes/washi/c/0.webp" alt=""><div><b>${TRIAL?L('Hadiah: Bangau Pinus','Reward: Pine Crane'):L('Bangau Pinus masuk koleksimu','The Pine Crane joins your collection')}</b>${TRIAL?L('Ini versi uji, jadi hadiahnya belum disimpan.','This is a test version, so the reward is not saved yet.'):L(`${n}/48 kartu Ukiyo-e.`,`${n}/48 Ukiyo-e cards.`)}</div></div>`:''}<div class="row col"><button data-act="play" class="pri">${L('Main sekarang','Play now')}</button><button data-act="yaku">${L('Lihat semua yaku','See all yaku')}</button><button data-act="again">${L('Ulangi tutorial','Repeat the tutorial')}</button><button data-act="menu">Menu</button></div></div>`);ck(t);
  if(a==='yaku'){await K.helpBox();ck(t);continue}
  if(a==='again')return go(1);
  off();if(K.EMB)K.toMenu(a==='play'?'storygo':'menu');else{K.goHome();if(a==='play')K.openDojo(K.curDojo())}return}}

/* ---------- running the rounds ---------- */
function frame(r){const B=document.body.classList;B.toggle('t3',r<5);B.toggle('t3x',r===5);[1,2,3,4].forEach(i=>B.toggle('t3r'+i,i===r));
 if(!$('#t3css')){const s=document.createElement('style');s.id='t3css';s.textContent=CSS;document.head.appendChild(s)}
 if(!$('#t3say')){$('#opp').insertAdjacentHTML('beforebegin','<div id="t3say" translate="no" role="status" aria-live="polite"></div>');$('#opp').insertAdjacentHTML('afterend','<div id="t3goal" translate="no" hidden></div>');$('#game .tools').insertAdjacentHTML('beforebegin','<div id="t3h" translate="no"></div>');document.body.insertAdjacentHTML('beforeend',`<div id="t3f" hidden aria-hidden="true">${HAND}</div>`);
  document.addEventListener('click',tap,true);iv=setInterval(place,150);
  $('#t3h').onclick=e=>{const b=e.target.closest('button');if(!b||!mine())return;if(b.dataset.t==='help')return T.open?doHelp(false):0;log('tut3_skip');const n=T.r+1;go(n)}}
 $('#t3h').innerHTML=`<b>${L('Ronde','Round')} ${r}/${K.two?2:5}</b>${r<5?`<button data-t="help">💡 ${L('Bantu','Help')}</button>`:''}<button data-t="skip"${r<5?'':' style="margin-left:auto"'}>${L('Lewati','Skip')}</button>`}
async function go(r,from){if(K.two&&r>1){off();return K.next()}run++;clearTimeout(help);const o=$('#t3ov');if(o)o.remove();if(window.HPO_OYA)HPO_OYA.hide();const kb=$('#kbar');if(kb)kb.hidden=true;document.body.classList.remove('kb');const skipAll=r>5;if(skipAll)r=5;
 T=r===5?FREE():Object.assign(T0(),{r,h:null,f:null,fg:false,only:null,open:false,pile:false,set:null});K.G=K.newG(T);K.busy=true;frame(r);const t=T;
 try{if(skipAll){K.show();say('');return await fin(null)}
  if(!K.two)ls.set(r);log('tut3_round',{from:from||''});const res=await[r1,r2,r3,r4,r5][r-1]();ck(t);if(res==='again')return await go(5,'ulang');log('tut3_ok');
  return r<5?await go(r+1):await fin(res)}catch(e){if(e!==STOP)throw e}}
async function start(k){K=k;['jelas','senang','pikir','semangat'].forEach(n=>{new Image().src=`sensei/${n}.webp`});if(K.two)return go(1,'awal');const r=ls.get();
 if(r>1){T=r===5?FREE():Object.assign(T0(),{r,h:null,f:null,open:false});K.G=K.newG(T);K.busy=true;frame(r);K.show();const t=T;say('');
  const a=await K.modal(`<div translate="no"><h2>${L(`Lanjut dari ronde ${r}?`,`Continue from round ${r}?`)}</h2><p>${L('Terakhir kali kamu berhenti di sini.','You stopped here last time.')}</p><div class="row"><button data-act="new">${L('Dari awal','Start over')}</button><button data-act="go" class="pri">${L('Lanjut','Continue')}</button></div></div>`);
  if(t!==T||!mine())return;return go(a==='go'?r:1,a==='go'?'lanjut':'awal')}
 return go(1,'awal')}
function off(){run++;T=null;clearTimeout(help);clearInterval(iv);document.removeEventListener('click',tap,true);['#t3say','#t3goal','#t3h','#t3f','#t3ov'].forEach(s=>{const e=$(s);if(e)e.remove()});document.body.classList.remove('t3','t3x','t3r1','t3r2','t3r3','t3r4')}
window.HPO_T3={start,off,best:()=>best(),state:()=>T};
})();
