/* Hanafuda Play — tutorial baru: 3 ronde lawan Sensei (game.html#tutorbaru, dari Developer atau link #latihan).
   Dimuat hanya saat dibuka. Memakai meja, animasi, dan aturan game.html lewat K (lihat startTutor3), tapi alur gilirannya sendiri.
   Ronde 1: ambil kartu (bunga sama, lalu kartu tanpa pasangan). Ronde 2: yaku Inoshikachō, tumpukan, Sensei ikut mengambil.
   Ronde 3: ronde biasa; kartunya diatur supaya yaku pertama (Stop / Koi-Koi) pasti muncul.
   TRIAL=true: versi uji. Tidak menulis hpo-tut, koleksi, atau progres Story; hadiah hanya diperlihatkan.
   Rilis ke semua pemain: TRIAL=false, lalu arahkan #tutorial (index.html GAME) ke game.html#tutorbaru. */
(function(){
const TRIAL=true,KEY='hpo-tut3',IDLE=10000;
let K=null,T=null,run=0,iv=0,help=null;
const EN=()=>!!(window.HPO_I18N&&HPO_I18N.get()==='en'),L=(i,e)=>EN()?e:i;
const $=s=>document.querySelector(s);
const FL=()=>L(['Pinus','Plum','Sakura','Wisteria','Iris','Peony','Semanggi','Ilalang','Krisan','Maple','Willow','Paulownia'],['Pine','Plum','Cherry blossom','Wisteria','Iris','Peony','Clover','Pampas grass','Chrysanthemum','Maple','Willow','Paulownia']);
const fl=c=>`<b>${FL()[c.m]}</b>`;
/* where the flower sits on each classic card: centre x%, centre y%, ring width % of the card */
const RING=[[78,65,42],[62,42,46],[22,50,46],[75,50,50],[80,35,42],[72,47,42],[27,58,48],[58,70,50],[40,25,62],[28,28,44],[50,42,62],[70,30,48],[74,75,48],[75,45,44],[50,60,54],[32,55,52],[44,40,58],[72,40,48],[45,45,62],[45,51,62],[42,64,64],[70,67,50],[50,65,68],[48,64,68],[78,26,48],[26,30,50],[60,50,62],[36,30,54],[50,76,72],[50,76,72],[50,74,72],[50,74,72],[26,48,54],[68,70,50],[45,58,64],[52,58,64],[50,20,56],[60,53,50],[33,59,58],[80,50,48],[26,35,54],[78,30,56],[82,25,48],[50,50,80],[32,63,50],[55,35,64],[42,40,64],[38,37,60]];
const SETS=[[[28,32],'Bulan + Sake','Moon + Sake'],[[8,32],'Tirai Sakura + Sake','Curtain + Sake'],[[24,36,20],'Babi + Rusa + Kupu-kupu','Boar + Deer + Butterfly'],[[1,5,9],'3 pita bertulisan','3 poetry ribbons'],[[21,33,37],'3 pita biru','3 blue ribbons'],[[0,8,28,44],'kartu Cahaya','Bright cards']];
const EASY=()=>[['月見酒','Tsukimi-zake',L('Bulan + cawan sake','Moon + sake cup'),5,[28,32]],['花見酒','Hanami-zake',L('Tirai sakura + cawan sake','Curtain + sake cup'),5,[8,32]],['猪鹿蝶','Inoshikachō',L('Babi hutan + rusa + kupu-kupu','Boar + deer + butterfly'),5,[24,36,20]],['赤短','Akatan',L('3 pita merah bertulisan','3 red ribbons with writing'),5,[1,5,9]],['カス','Kasu',L('10 kartu polos (tanpa hewan, pita, atau cahaya)','10 plain cards (no animal, ribbon or bright)'),1,[2,3,6,7,10,11,14,15,18,19]]];
const STOP={};
const log=(n,d)=>K.track(n,{r:T?T.r:0,...d});
const ls={get:()=>{try{return Math.max(0,Math.min(3,+localStorage.getItem(KEY)||0))}catch(e){return 0}},set:v=>{try{v?localStorage.setItem(KEY,String(v)):localStorage.removeItem(KEY)}catch(e){}}};

const CSS=`
.t3 #where,.t3 #rd,.t3 #bSet,.t3 #scM,.t3 #scO,.t3 #chatB,.t3 #msg{display:none!important}.t3r1 #opp,.t3r1 #deck,.t3r1 #bHelp{display:none!important}
.t3 .app{gap:7px;--cw:clamp(40px,12.8vw,60px)}.t3r1 .app{--cw:clamp(48px,17vw,76px)}.t3 .caps .grp small{display:none}.t3 #opp{gap:0}.t3 #opp .backs{height:0;padding:0;margin:0 auto;visibility:hidden;width:60px;overflow:hidden}
.t3 #hand{--hw:clamp(56px,19vw,88px);padding-top:26px;min-height:calc(var(--hw)*1.64 + 28px)}
.t3 .caps{position:relative;padding-left:62px}.t3 .caps::before{position:absolute;left:9px;top:50%;transform:translateY(-50%);width:48px;font-size:12px;font-weight:700;line-height:1.1;content:attr(data-w)}
#t3h{display:flex;align-items:center;gap:8px;flex:1;min-width:0}#t3h b{font:800 16px/1.1 "Shippori Mincho B1",serif;white-space:nowrap}
#t3h button{min-height:44px;padding:0 10px;border-radius:12px;border:1px solid #fff3;background:#0003;color:inherit;font:700 13px "Zen Kaku Gothic New",system-ui,sans-serif;white-space:nowrap}#t3h [data-t=help]{margin-left:auto;background:var(--gold);color:#2a1a08;border-color:var(--gold)}.t3 .tools #bHelp{min-height:44px;padding:0 9px;font-size:13px}
#t3say{position:sticky;top:max(4px,env(safe-area-inset-top));z-index:8;display:flex;align-items:center;gap:10px;min-height:82px;background:var(--washi);color:var(--cink);border-radius:14px;padding:8px 10px;box-shadow:0 6px 18px #0006;font-size:15.5px;line-height:1.35}
#t3say>i{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:#b3262b;color:#fff;font:800 24px/1 "Shippori Mincho B1",serif}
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
.t3l{list-style:none;margin:10px 0 0;padding:0}.t3l li{padding:8px 0;border-top:1px solid #1c141020}.t3l div{display:flex;justify-content:space-between;gap:8px;font-size:15px}.t3l div b:last-child{color:#b3262b;white-space:nowrap}.t3l .cg{margin:5px 0 0;gap:4px;justify-content:flex-start}.t3l .cg img{width:34px}
.t3c{display:grid;gap:10px;margin-top:12px}.t3c button{text-align:left;min-height:64px;padding:10px 14px;border-radius:14px;border:2px solid #b3262b;background:#fff;color:var(--cink);font:inherit;font-size:15px;line-height:1.35}.t3c button b{display:block;font-size:19px;color:#b3262b}
@media (prefers-reduced-motion:reduce){#t3ov *,#t3say,#t3f svg,#game .card .t3ring{animation:none!important}#t3f{transition:none}}
@media (max-height:620px){.t3 #hand{--hw:clamp(54px,17vw,92px)}#t3say{min-height:74px}}`;
const HAND='<svg viewBox="0 0 24 24"><path d="M9 11V4.2a1.7 1.7 0 0 1 3.4 0V10l5.2 1.1c1.4.3 2.3 1.5 2.1 2.9l-.6 4.3A4.3 4.3 0 0 1 14.9 22h-2.4c-1.2 0-2.3-.5-3.1-1.4l-4.6-5.3c-.6-.7-.5-1.7.2-2.2.6-.5 1.4-.5 2 0L9 14.6z" fill="#fff" stroke="#1c1410" stroke-width="1.5" stroke-linejoin="round"/></svg>';

const D=i=>K.DECK[i],pairs=c=>K.G.field.filter(x=>x.m===c.m);
const mine=()=>!!(K&&T&&K.G&&K.G.tut===T);
const ck=t=>{if(t!==T||!mine())throw STOP};
const wait=async ms=>{const t=T;await K.wait(ms);ck(t)};

/* ---------- Sensei's words, finger, rings ---------- */
function say(h,btn,cls){const e=$('#t3say');if(!e)return Promise.resolve();e.className=cls||'';void e.offsetWidth;if(!cls)e.classList.add('pop');
 e.innerHTML=`<i aria-hidden="true">学</i><p>${h}</p>${btn?`<button data-n>${btn}</button>`:''}`;
 if(!btn)return Promise.resolve();const t=T;return new Promise((r,j)=>{e.querySelector('[data-n]').onclick=()=>{K.SND.play('open');if(t!==T||!mine())return j(STOP);e.querySelector('[data-n]').remove();r()}})}
const next=()=>L('Lanjut','Next');
function mark(h,f,finger){T.h=h;T.f=f;T.fg=!!finger;paint();place()}
const clear=()=>{T.h=T.f=null;T.fg=false;T.pile=false;paint();place()};
const cardEl=(id,z)=>$(`#game .card[data-id="${id}"][data-z="${z}"]`);
function target(){const g=K.G;if(T.pile)return $('#pile');if(!T.fg||T.h==null)return null;
 return g.sel&&g.sel.id===T.h&&T.f!=null?cardEl(T.f,'f'):cardEl(T.h,'h')}
function place(){const f=$('#t3f');if(!f)return;const e=mine()&&target();if(!e){f.hidden=true;return}
 const r=e.getBoundingClientRect();f.style.left=r.left+r.width*.5+'px';f.style.top=Math.min(innerHeight-40,r.top+r.height*.52)+'px';f.hidden=false}
function paint(){if(!mine())return;const g=K.G;
 document.querySelectorAll('#game .t3ring').forEach(e=>e.remove());document.querySelectorAll('#game .t3on').forEach(e=>e.classList.remove('t3on'));
 [[T.h,'h'],[T.f,'f']].forEach(([id,z])=>{if(id==null)return;const e=cardEl(id,z);if(!e)return;e.classList.add('t3on');if(T.f==null)return;const r=RING[id];e.insertAdjacentHTML('beforeend',`<span class="t3ring" style="--w:${r[2]}%;width:${r[2]}%;left:${r[0]}%;top:${r[1]}%"></span>`)});
 if(T.only!=null)document.querySelectorAll('#hand .card').forEach(e=>e.classList.toggle('toff',+e.dataset.id!==T.only));
 if(T.pile){const p=$('#pile');if(p)p.classList.add('t3on')}
 if(T.r===3&&T.open&&!g.sel)document.querySelectorAll('#hand .card').forEach(e=>{if(pairs(D(+e.dataset.id)).length)e.classList.add('hint')});
 const a=$('#opp .caps'),b=$('#me .caps');if(a)a.dataset.w=L('Diambil Sensei','Sensei took');if(b)b.dataset.w=L('Kartu kamu','Your cards');goal()}
function goal(){const e=$('#t3goal');if(!e)return;e.hidden=T.r!==2;if(T.r!==2)return;const has=i=>K.G.cap[0].some(c=>c.id===i),n=[24,36,20].filter(has).length;
 e.innerHTML=[24,36,20].map(i=>`<span class="${has(i)?'ok':''}"><img src="cards/${i}.webp" alt="${nm(D(i))}"></span>`).join('')+`<div>${L(`${n} dari 3`,`${n} of 3`)} · <em>Yaku = 5 ${L('poin','points')}</em></div>`}
const NE={crane:'Crane',warbler:'Warbler',curtain:'Curtain',cuckoo:'Cuckoo',bridge:'Bridge',butterfly:'Butterfly',boar:'Boar',moon:'Moon',geese:'Geese',sake:'Sake cup',deer:'Deer',rain:'Rain man',swallow:'Swallow',lightning:'Lightning',phoenix:'Phoenix',poem:'Poetry ribbon',red:'Red ribbon',blue:'Blue ribbon'};
const NI={boar:'Babi',curtain:'Tirai'};
const nm=c=>c.s?L(NI[c.s]||c.nm,NE[c.s]):FL()[c.m];
function shake(id,z){const e=cardEl(id,z);if(e&&e.animate)e.animate([{translate:'-6px'},{translate:'6px'},{translate:'-4px'},{translate:'0'}],{duration:280})}

/* ---------- help ---------- */
function best(){const g=K.G,cap=g.cap[0];let b=null,s0=-1e9;
 for(const c of g.hands[0])for(const x of pairs(c)){let s=K.worth(cap,[c,x])+K.val(x)*.2;if(T.r===2)s+=[24,36,20].includes(x.id)?100:0;if(s>s0){s0=s;b={h:c.id,f:x.id}}}
 if(b)return b;const l=g.hands[0].slice().sort((a,z)=>K.val(a)-K.val(z))[0];return l?{h:l.id,f:null}:null}
function why(b){if(b.f==null)return'';const have=new Set(K.G.cap[0].map(c=>c.id));let o=null;for(const[ids,i,e]of SETS){if([b.h,b.f].some(x=>ids.includes(x))&&!ids.every(x=>have.has(x))){const n=ids.filter(x=>have.has(x)||x===b.h||x===b.f).length/ids.length;if(!o||n>o.n)o={n,t:L(i,e)}}}
 return o?L(` Ini untuk yaku <b>${o.t}</b>.`,` It helps the <b>${o.t}</b> yaku.`):''}
function doHelp(auto){if(!mine()||!T.open)return;const g=K.G;log('tut3_help',{auto:auto?1:0});
 if(g.choose){say(L('Dua kartu di meja cocok. Ketuk salah satu yang menyala.','Two table cards match. Tap one of the glowing cards.'));return}
 if(T.pile){place();return}
 const b=T.goalCard?T.goalCard():best();if(!b)return;g.sel=null;K.show();mark(b.h,b.f,true);const c=D(b.h);
 say(b.f==null?L(`Tidak ada bunga yang sama. Taruh ${fl(c)} di meja: ketuk dua kali.`,`No matching flower. Put ${fl(c)} on the table: tap it twice.`):L(`Ketuk ${fl(c)} di tanganmu, lalu ${fl(c)} di meja.${T.r===3?why(b):''}`,`Tap ${fl(c)} in your hand, then ${fl(c)} on the table.${T.r===3?why(b):''}`))}
const idle=()=>{clearTimeout(help);if(mine()&&T.open)help=setTimeout(()=>{if(mine()&&T.open&&!document.hidden&&$('#modal').hidden)doHelp(true);else idle()},IDLE)};

/* ---------- one player card: opens the hand and waits for a finished choice ---------- */
/* o: {only, guide, hint, txt, can(c)} */
function ask(o){const t=T,g=K.G;T.o=o;T.only=o.only??null;T.goalCard=o.goal||null;T.open=true;K.busy=false;g.turn=0;g.sel=null;K.show();
 if(o.mark)mark(o.mark.h,o.mark.f,o.guide);else clear();if(o.txt)say(o.txt);idle();
 return new Promise((r,j)=>{T.done=(c,x)=>{clearTimeout(help);T.open=false;T.only=null;t===T&&mine()?r([c,x]):j(STOP)}})}
const T0=()=>({okHand:c=>{if(!T.open)return false;const g=K.G;if(T.only!=null&&T.only!==c.id){shake(c.id,'h');place();say(L(`Yang menyala dulu: ${fl(D(T.only))}.`,`The glowing one first: ${fl(D(T.only))}.`),null,'no');idle();return false}
  if(!pairs(c).length&&T.r<3&&g.hands[0].some(x=>pairs(x).length)){shake(c.id,'h');say(L(`${fl(c)} tidak ada di meja. Pilih kartu yang bunganya ada di meja.`,`There is no ${fl(c)} on the table. Pick a card whose flower is on the table.`),null,'no');idle();return false}
  return true},
 okField:()=>true,nope:()=>{},hide:()=>{},paint,
 at:ev=>{if(ev!=='sel'||!T.open)return;const c=K.G.sel,m=pairs(c);idle();
  if(T.h!==c.id){T.h=c.id;T.fg=false}
  if(!m.length){T.f=null;T.fg=T.fg||T.r===1;paint();place();say(L('Tidak ada pasangannya. Ketuk <b>sekali lagi</b> untuk menaruhnya di meja.','No match. Tap it <b>once more</b> to put it on the table.'));return}
  if(m.length===1)T.f=m[0].id;else if(!m.some(x=>x.id===T.f))T.f=null;paint();place();
  say(m.length===1?L(`Sekarang ketuk ${fl(c)} di meja.`,`Now tap ${fl(c)} on the table.`):m.length===2?L(`Dua ${fl(c)} di meja. Pilih satu yang mau kamu ambil.`,`Two ${fl(c)} cards on the table. Choose the one you want.`):L(`Tiga ${fl(c)} di meja. Ambil semuanya! Ketuk salah satu.`,`Three ${fl(c)} cards. Take them all! Tap one.`))},
 play:(c,x)=>{if(T.open&&T.done){const d=T.done;T.done=null;d(c,x)}},
 quit:()=>log('tut3_quit'),classic:true});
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
async function deal(r,me,op,fd,dk,txt){const t=T;K.busy=true;const g=K.G,used=new Set([...me,...op,...fd]);
 const rest=dk||[];K.DECK.forEach(c=>{if(!used.has(c.id)&&!rest.includes(c.id))rest.push(c.id)});
 Object.assign(g,{hands:[[],[]],field:[],deck:rest.map(D),cap:[[],[]],drawn:null,land:null,sel:null,choose:null});K.show();await wait(250);
 await K.banner(['一','二','三'][r-1],txt,1300);ck(t);
 Object.assign(g,{hands:[me.map(D),op.map(D)],field:fd.map(D),dealing:true});K.show();await wait(1000);
 try{const h=$('#hand').getBoundingClientRect();if(h.bottom>innerHeight)scrollBy({top:h.bottom-innerHeight+8,behavior:'smooth'})}catch(e){}}

/* ---------- round 1 ---------- */
async function r1(){const g=K.G;say(L('Halo! Aku Sensei Tutor. Kita langsung main, ya.','Hi! I’m Sensei Tutor. Let’s play right away.'));
 await deal(1,[10,38,22,34,2],[],[9,36,20,32,4,16],null,L('Ronde 1 · Ambil kartu','Round 1 · Take cards'));
 await say(L('<b>Ambil kartu sebanyak mungkin</b>, nanti jadi poin. Lihat aku dulu.','<b>Take as many cards as you can</b>; they become points. Watch me first.'),L('Mulai','Start'));
 /* Sensei shows it with the player's own cards: same gesture the player makes next */
 T.only=10;mark(10,9,true);say(L('Ini <b>Sakura</b>. Di meja juga ada <b>Sakura</b>. Bunganya sama!','This is a <b>Cherry blossom</b>. There is one on the table too. Same flower!'));await wait(3000);
 $('#t3f').classList.add('tap');g.sel=D(10);K.show();K.SND.play('open');place();await wait(1300);$('#t3f').classList.remove('tap');void $('#t3f').offsetWidth;$('#t3f').classList.add('tap');await wait(350);$('#t3f').classList.remove('tap');T.only=null;
 await lay(0,D(10),D(9));await say(L('Bunga sama = <b>kedua kartu jadi milikmu</b>. Kartunya masuk ke sini, di bawah meja.','Same flower = <b>you take both cards</b>. They go here, below the table.'),next());
 let[c,x]=await ask({only:38,mark:{h:38,f:36},guide:true,goal:()=>({h:38,f:36}),txt:L('Sekarang kamu! Ketuk <b>Maple</b> di tanganmu.','Your turn! Tap the <b>Maple</b> in your hand.')});
 await lay(0,c,x);await say(L('Dapat! Gambarnya beda, tapi <b>sama-sama Maple</b>. Cukup lihat bunganya.','Got it! Different pictures, but <b>both have Maple</b>. Just look at the flower.'),next());
 [c,x]=await ask({only:22,mark:{h:22,f:20},goal:()=>({h:22,f:20}),txt:L('Lagi! Ambil dengan kartu <b>Peony</b> yang menyala.','Again! Use the glowing <b>Peony</b> card.')});
 await lay(0,c,x);K.SND.vib(30);
 [c,x]=await ask({txt:L('Bagus! Sekarang <b>coba sendiri</b>. Kartu mana yang bunganya ada di meja?','Nice! Now <b>try it yourself</b>. Which card’s flower is on the table?')});
 await lay(0,c,x);
 [c,x]=await ask({mark:{h:2,f:null},guide:true,txt:L('Hebat! Sisa <b>Pinus</b>, dan tidak ada Pinus di meja. Kartu tanpa pasangan <b>ditaruh di meja</b>. Ketuk.','Great! Only the <b>Pine</b> is left, with no Pine on the table. A card with no match <b>goes to the table</b>. Tap it.')});
 await lay(0,c,null);await say(L('Nah, Pinusmu sekarang di meja. <b>Siapa saja boleh mengambilnya</b> nanti.','Now your Pine is on the table. <b>Anyone may take it</b> later.'),next());
 await K.banner('合格',L(`Ronde 1 selesai · ${g.cap[0].length} kartu terkumpul`,`Round 1 done · ${g.cap[0].length} cards taken`),1700)}

/* ---------- round 2 ---------- */
function ov(html){const o=document.createElement('div');o.id='t3ov';o.setAttribute('translate','no');o.innerHTML=html;document.body.appendChild(o);const t=T;return new Promise((r,j)=>{o.onclick=e=>{if(!e.target.closest('button'))return;o.remove();K.SND.play('open');t===T&&mine()?r():j(STOP)}})}
async function r2(){const g=K.G;g.deck=[];K.show();say(L('Ronde 2: kartu jadi poin.','Round 2: cards become points.'));
 K.SND.play('yaku',1.6);
 await ov(`<div class="cs">${[24,36,20].map(i=>`<figure><img src="cards/${i}.webp" alt=""><figcaption>${nm(D(i))}</figcaption></figure>`).join('')}</div><div class="yk3">YAKU!</div><em>+5 ${L('poin','points')}</em><p>${L('<b>Yaku</b> = kombinasi kartu yang menghasilkan poin. Makin banyak yaku, makin banyak poin. <b>Poin terbanyak menang!</b>','<b>Yaku</b> = a set of cards that scores points. More yaku, more points. <b>Most points wins!</b>')}</p><button>${L('Kumpulkan 3 kartu ini','Collect these 3 cards')}</button>`);
 const PD=[8,0,17,41,46],SD=[20,44,33,3,42],SM=[12,2,28,18,29];
 await deal(2,[5,22,26,38,45],SM,[6,10,14,24,30,36],[...PD,...SD],L('Ronde 2 · Buat yaku','Round 2 · Make a yaku'));
 for(let n=0;n<5;n++){
  const miss=[24,36,20].filter(i=>!g.cap[0].some(c=>c.id===i)).map(i=>`<b>${nm(D(i))}</b>`);
  const[c,x]=await ask({txt:n===0?L('Kamu butuh <b>Babi, Rusa, Kupu-kupu</b>. Babi dan Rusa sudah di meja. Ambil salah satu!','You need the <b>Boar, Deer and Butterfly</b>. The Boar and Deer are on the table. Take one!'):L(`Giliranmu. Kurang ${miss.join(' dan ')}.`,`Your turn. Still missing: ${miss.join(' and ')}.`)});
  await lay(0,c,x);if(K.score(g.cap[0]))break;
  if(n===0){T.pile=true;T.open=true;paint();place();say(L('Tiap giliran, kamu juga <b>membuka 1 kartu dari tumpukan</b>. Ketuk tumpukan!','Each turn you also <b>turn over 1 card from the deck</b>. Tap the deck!'));idle();const t=T;await new Promise(r=>{T.pileOk=r});clearTimeout(help);ck(t);T.open=false;clear();K.SND.play('open')}
  else say(L('Buka 1 kartu dari tumpukan…','Turning over 1 deck card…'));
  const dc=D(PD[n]),m=await draw(0,PD[n]);if(K.score(g.cap[0]))break;
  if(n===0)await say(L('<b>Sakura</b> dari tumpukan cocok dengan Sakura di meja. <b>Kamu dapat keduanya!</b>','The <b>Cherry blossom</b> from the deck matches the one on the table. <b>You get both!</b>'),next());
  else{say(m?L(`${fl(dc)} cocok, jadi milikmu juga.`,`${fl(dc)} matches, so it’s yours too.`):L(`${fl(dc)} tidak punya pasangan, jadi ditaruh di meja.`,`${fl(dc)} has no match, so it stays on the table.`));await wait(1500)}
  /* Sensei */
  g.turn=1;K.show();const s=D(SM[n]);say(n?L('Giliranku…','My turn…'):L('Giliranku. <b>Aku juga mengambil kartu</b> dari meja.','My turn. <b>I take cards</b> from the table too.'));await wait(n?900:1800);
  await lay(1,s,null);await wait(n?300:700);await draw(1,SD[n]);
  if(n===0)await say(L('Tumpukan membuka <b>Kupu-kupu</b>! Tidak ada pasangannya, jadi tetap di meja. Ambil!','The deck shows the <b>Butterfly</b>! No match, so it stays on the table. Take it!'),next());
  if(n===1)await say(L('<b>Bangau</b> tadi kuambil! Kartu di meja boleh diambil siapa saja.','I took the <b>Crane</b>! Anyone can take the cards on the table.'),next())}
 const y=K.yaku(g.cap[0])[0];say(L('Lengkap! <b>Babi + Rusa + Kupu-kupu</b> jadi yaku.','Complete! <b>Boar + Deer + Butterfly</b> makes a yaku.'));if(K.SND.playYaku)K.SND.playYaku(true,5);
 await K.banner(y[3],`${y[0]} · 5 ${L('poin','points')}`,2200,K.formers(g.cap[0],y[0]));ck(T);
 await say(L('Itu yaku pertamamu: <b>+5 poin</b>. Aku belum punya yaku, jadi <b>kamu menang</b>!','Your first yaku: <b>+5 points</b>. I have none, so <b>you win</b>!'),next());
 await K.banner('勝',L('Ronde 2 selesai · kamu menang','Round 2 done · you win'),1700)}

/* ---------- round 3 ---------- */
const listHTML=()=>`<ul class="t3l">${EASY().map(y=>`<li><div><span><b>${y[1]}</b> · ${y[2]}</span><b>${y[3]} ${L('poin',y[3]>1?'points':'point')}</b></div><div class="cg">${y[4].map(i=>`<img src="cards/${i}.webp" alt="">`).join('')}</div></li>`).join('')}</ul>`;
const wouldYaku=(p,add)=>K.score(K.G.cap[p].concat(add))>K.G.last[p];
/* Sensei holds back until the player has met Stop / Koi-Koi once */
function sensei(free){const g=K.G;if(free)return K.aiMove();const o=[];
 for(const c of g.hands[1]){const m=pairs(c);if(!m.length)o.push([KEYC.includes(c.id)?-6:-3,c,null]);else{const xs=m.length===2?[soft(m)]:m,ad=[c,...xs];o.push([(wouldYaku(1,ad)?-100:0)-ad.filter(z=>KEYC.includes(z.id)).length*8+Math.random()*2,c,m.length===2?xs[0]:null])}}
 o.sort((a,b)=>b[0]-a[0]);return[o[0][1],o[0][2]]}
function nextCard(p,free,n){const g=K.G,d=g.deck;if(free)return d[Math.random()*d.length|0].id;
 const take=c=>{const m=pairs(c);return m.length?[c,...(m.length===2?[p?soft(m):m.slice().sort((a,b)=>K.val(b)-K.val(a))[0]]:m)]:[]};
 if(p){/* never a yaku for Sensei, no key card taken; the sake cup turns up early on the table */
  const sk=d.find(c=>c.id===32);if(sk&&n>=2&&!pairs(sk).length)return 32;
  return d.map(c=>{const t=take(c);return[(wouldYaku(1,t)?-100:0)-t.filter(z=>KEYC.includes(z.id)).length*8-(t.length?0:KEYC.includes(c.id)?3:0)+Math.random(),c.id]}).sort((a,b)=>b[0]-a[0])[0][1]}
 if(n<3)return d.map(c=>{const t=take(c);return[(t.length&&wouldYaku(0,t)?-9:t.length?1:0)+Math.random()-(c.id===32?5:0),c.id]}).sort((a,b)=>b[0]-a[0])[0][1];
 return d.map(c=>{const t=take(c);return[(t.length&&wouldYaku(0,t)?100:0)+(t.length?K.worth(g.cap[0],t):-5),c.id]}).sort((a,b)=>b[0]-a[0])[0][1]}
async function r3(){const g=K.G,t=T;g.last=[0,0];g.koi=[0,0];g.klog=[[],[]];g.lastY=[[],[]];g.deck=[];K.show();
 say(L('Sebelum ronde terakhir, kenali yaku yang gampang dulu.','Before the last round, meet the easy yaku.'));
 await K.modal(`<div translate="no"><h2>${L('Yaku yang gampang','Easy yaku')}</h2><p>${L('Kumpulkan salah satu. Tidak perlu dihafal: tombol <b>Yaku</b> selalu ada di atas.','Collect any one of these. No need to memorise: the <b>Yaku</b> button is always at the top.')}</p>${listHTML()}<div class="row"><button data-act="go" class="pri">${L('Main ronde 3','Play round 3')}</button></div></div>`);ck(t);
 const op=[14,18,26,29,43,46,7,39];
 await deal(3,[2,6,11,22,31,35,38,45],op,[5,9,17,21,28,37,41,47],null,L('Ronde 3 · Main sendiri','Round 3 · On your own'));
 let met=false,free=false;
 /* returns the result once the round is over */
 const got=async p=>{const tot=K.score(g.cap[p]);if(tot<=g.last[p])return null;g.last[p]=tot;K.show();
  for(const y of K.yaku(g.cap[p])){if(K.SND.playYaku)K.SND.playYaku(!p,y[2]);await K.banner(y[3],`${p?'Sensei · ':''}${y[0]} · ${y[2]} ${L('poin','points')}`,1600,K.formers(g.cap[p],y[0]));ck(t)}
  if(p)return{w:1,pts:tot};if(!g.hands[0].length)return{w:0,pts:tot};
  let stop;if(!met){met=true;const fin=tot>=7?tot*2:tot;clear();say(L('Yaku pertamamu di ronde ini! Sekarang kamu harus memilih.','Your first yaku this round! Now you must choose.'));
   const a=await K.modal(`<h2>${L('Kamu punya yaku!','You have a yaku!')}</h2>${K.ycards(g.cap[0])}<div class="t3c" translate="no"><button data-act="stop"><b>Stop</b>${L(`Ronde selesai. Kamu menang dan dapat <strong>${fin} poin</strong>${tot>=7?' (7 poin ke atas dikali 2)':''}.`,`The round ends. You win <strong>${fin} points</strong>${tot>=7?' (7 or more is doubled)':''}.`)}</button><button data-act="koi"><b>Koi-Koi!</b>${L('Lanjut main, cari yaku lagi supaya poinnya lebih banyak. Risikonya: kalau Sensei dapat yaku duluan, <strong>poinmu hilang</strong>.','Keep playing for more yaku and more points. The risk: if Sensei makes a yaku first, <strong>you lose your points</strong>.')}</button></div>`);ck(t);stop=a==='stop'}
  else{stop=await K.askKoi0(g,tot);ck(t)}
  log('tut3_choice',{c:stop?'stop':'koi',pts:tot});if(stop)return{w:0,pts:tot};
  free=true;g.koi[0]++;g.klog[0].push(g.cap[0].slice());K.show();await K.banner('こいこい',L('Kamu melanjutkan!','You keep playing!'),1300);ck(t);return null};
 let res=null;
 for(let n=1;n<=8&&!res;n++){
  const[c,x]=await ask({txt:n===1?L('Sekarang ronde biasa. <b>Buat yaku apa saja!</b> Bingung? Ketuk 💡 di atas.','Now a normal round. <b>Make any yaku!</b> Stuck? Tap 💡 above.'):free?L('Giliranmu. Cepat, sebelum Sensei dapat yaku!','Your turn. Quick, before Sensei makes a yaku!'):L('Giliranmu.','Your turn.')});
  say(L('Lalu buka 1 kartu dari tumpukan…','Then 1 card from the deck…'));
  await lay(0,c,x);await draw(0,nextCard(0,free,n));if(res=await got(0))break;
  g.turn=1;K.show();say(L('Giliran Sensei…','Sensei’s turn…'));await wait(900);const mv=sensei(free);await lay(1,mv[0],mv[1]);await draw(1,nextCard(1,free,n));res=await got(1)}
 K.SND.koi(false);clear();
 if(res&&res.w===0){const fin=res.pts>=7?res.pts*2:res.pts;say(L(`Kamu menang <b>+${fin} poin</b>!`,`You win <b>+${fin} points</b>!`));await K.banner('勝',L(`Kamu menang · ${fin} poin`,`You win · ${fin} points`),1900);return{w:1,pts:fin}}
 if(res){await say(L('Kali ini aku dapat yaku duluan. <b>Itulah risiko Koi-Koi!</b> Kapan berhenti, kamu yang menentukan.','This time I got a yaku first. <b>That is the risk of Koi-Koi!</b> When to stop is up to you.'),next());return{w:0,pts:0}}
 await say(L('Kartu habis, jadi ronde ini <b>tanpa poin</b>. Lain kali, Stop bisa lebih aman.','No cards left, so this round scores <b>nothing</b>. Next time, Stop may be safer.'),next());return{w:0,pts:0}}

/* ---------- end ---------- */
async function fin(res){const t=T;log('tut3_done',{full:res?1:0,win:res&&res.w?1:0});ls.set(0);let gift=false,n=1;
 if(res){if(TRIAL)gift=true;else{let first=true;try{first=!JSON.parse(localStorage.getItem('hpo-tut'));localStorage.setItem('hpo-tut','1')}catch(e){}if(first)K.track('tutorial_done',{mode:'live'});
   gift=first&&!K.story.cards.includes(0)&&!K.dojoDone(0);if(gift){K.story.cards.push(0);K.save();n=K.story.cards.length}}
  K.SND.play('win');
  if(gift&&window.HPO_REWARD){await wait(300);await HPO_REWARD.show([{imgs:['themes/washi/c/0.webp'],tag:['🎁 HADIAH PERTAMA','🎁 FIRST REWARD'],t:['Kartu Ukiyo-e pertamamu','Your first Ukiyo-e card'],s:[`Bangau Pinus · ${n}/48`,`Pine Crane · ${n}/48`]}]);ck(t)}}
 for(;;){const a=await K.modal(`<div translate="no"><div class="tend"><div class="seal">学</div><h2>${res?L('Kamu sudah bisa main!','You can play now!'):L('Siap main?','Ready to play?')}</h2></div><p style="text-align:center;font-size:17px">${L('Makin banyak yaku, makin banyak poin.<br><b>Poin terbanyak menang!</b>','More yaku, more points.<br><b>Most points wins!</b>')}</p><ul class="tlist"><li>${L('Bunga sama: ambil kedua kartu','Same flower: take both cards')}</li><li>${L('Tidak ada yang sama: taruh di meja','No match: put it on the table')}</li><li>${L('Tiap giliran, 1 kartu tumpukan ikut dibuka','Each turn, 1 deck card is turned over too')}</li><li>${L('Punya yaku: Stop atau Koi-Koi','Got a yaku: Stop or Koi-Koi')}</li></ul>${gift?`<div class="tgot"><img src="themes/washi/c/0.webp" alt=""><div><b>${TRIAL?L('Hadiah: Bangau Pinus','Reward: Pine Crane'):L('Bangau Pinus masuk koleksimu','The Pine Crane joins your collection')}</b>${TRIAL?L('Ini versi uji, jadi hadiahnya belum disimpan.','This is a test version, so the reward is not saved yet.'):L(`${n}/48 kartu Ukiyo-e.`,`${n}/48 Ukiyo-e cards.`)}</div></div>`:''}<div class="row col"><button data-act="play" class="pri">${L('Main sekarang','Play now')}</button><button data-act="yaku">${L('Lihat semua yaku','See all yaku')}</button><button data-act="again">${L('Ulangi tutorial','Repeat the tutorial')}</button><button data-act="menu">Menu</button></div></div>`);ck(t);
  if(a==='yaku'){await K.helpBox();ck(t);continue}
  if(a==='again')return go(1);
  off();if(K.EMB)K.toMenu(a==='play'?'storygo':'menu');else{K.goHome();if(a==='play')K.openDojo(K.curDojo())}return}}

/* ---------- running the rounds ---------- */
function frame(r){document.body.classList.add('t3');[1,2,3].forEach(i=>document.body.classList.toggle('t3r'+i,i===r));
 if(!$('#t3css')){const s=document.createElement('style');s.id='t3css';s.textContent=CSS;document.head.appendChild(s)}
 if(!$('#t3say')){$('#opp').insertAdjacentHTML('beforebegin','<div id="t3say" translate="no" role="status" aria-live="polite"></div>');$('#opp').insertAdjacentHTML('afterend','<div id="t3goal" translate="no" hidden></div>');$('#game .tools').insertAdjacentHTML('beforebegin','<div id="t3h" translate="no"></div>');document.body.insertAdjacentHTML('beforeend',`<div id="t3f" hidden aria-hidden="true">${HAND}</div>`);
  document.addEventListener('click',tap,true);iv=setInterval(place,150);
  $('#t3h').onclick=e=>{const b=e.target.closest('button');if(!b||!mine())return;if(b.dataset.t==='help')return T.open?doHelp(false):0;log('tut3_skip');const n=T.r+1;go(n)}}
 $('#t3h').innerHTML=`<b>${L('Ronde','Round')} ${r}/3</b><button data-t="help">💡 ${L('Bantu','Help')}</button><button data-t="skip">${L('Lewati','Skip')}</button>`}
async function go(r,from){run++;clearTimeout(help);const o=$('#t3ov');if(o)o.remove();const skipAll=r>3;if(skipAll)r=3;
 T=Object.assign(T0(),{r,h:null,f:null,fg:false,only:null,open:false,pile:false,id:run});K.G=K.newG(T);K.busy=true;frame(r);const t=T;
 try{if(skipAll){K.show();say('');return await fin(null)}
  ls.set(r);log('tut3_round',{from:from||''});const res=await[r1,r2,r3][r-1]();ck(t);log('tut3_ok');
  return r<3?await go(r+1):await fin(res)}catch(e){if(e!==STOP)throw e}}
async function start(k){K=k;const r=ls.get();
 if(r>1){T=Object.assign(T0(),{r,h:null,f:null,open:false});K.G=K.newG(T);K.busy=true;frame(r);K.show();const t=T;say('');
  const a=await K.modal(`<div translate="no"><h2>${L(`Lanjut dari ronde ${r}?`,`Continue from round ${r}?`)}</h2><p>${L('Terakhir kali kamu berhenti di sini.','You stopped here last time.')}</p><div class="row"><button data-act="new">${L('Dari awal','Start over')}</button><button data-act="go" class="pri">${L('Lanjut','Continue')}</button></div></div>`);
  if(t!==T||!mine())return;return go(a==='go'?r:1,a==='go'?'lanjut':'awal')}
 return go(1,'awal')}
function off(){run++;T=null;clearTimeout(help);clearInterval(iv);document.removeEventListener('click',tap,true);['#t3say','#t3goal','#t3h','#t3f','#t3ov'].forEach(s=>{const e=$(s);if(e)e.remove()});document.body.classList.remove('t3','t3r1','t3r2','t3r3')}
window.HPO_T3={start,off,best:()=>best(),state:()=>T};
})();
