/* Undian Oya: sebelum ronde 1 tiap pemain mengambil satu kartu; bulan paling awal jadi Oya.
   Siapa Oya sudah ditentukan pemanggil (acak 50:50; online: oleh server). Dua kartunya diturunkan dari `seed`,
   jadi kedua layar online menampilkan kartu yang sama tanpa data tambahan dari server.
   HPO_OYA.draw({seed,winner,names,you,auto,face,back,speed,play,alive}) → Promise (selesai saat adegan tertutup)
   winner: 0 = pemain bawah, 1 = lawan · auto: tanpa ketuk · wait: hitung mundur (ms), habis = kartu acak
   peer: {send(i), on(cb)} = lawan orang di layar lain, tiap orang ambil sendiri (lawan diam: diambilkan wait + 3,5 dtk)
   both: dua pemain di satu layar, bergantian ambil. Tanpa peer/both, kartu lawan (bot) diambil otomatis. */
(()=>{
const MI=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'],
 ME=['January','February','March','April','May','June','July','August','September','October','November','December'],N=6;
const CSS=`#oyad{position:fixed;inset:0;z-index:9;background:radial-gradient(circle at 50% 42%,#5a1418,#1a0507 75%);display:grid;place-items:center;align-content:center;gap:14px;padding:16px;color:#f8efe0;text-align:center;overflow:hidden;animation:oyf .2s ease-out;--w:clamp(54px,min(15vw,15vh),84px)}
@keyframes oyf{from{opacity:0}}
#oyad h2{margin:0;font:800 26px/1.2 "Shippori Mincho B1",serif;color:#f8efe0}#oyad p{margin:0;font-size:15px;line-height:1.4;min-height:2.8em;max-width:340px}
#oyad p b{color:#ffd66b}
#oyad .oysl{position:relative;display:flex;gap:28px;justify-content:center}#oyad .oys{display:flex;flex-direction:column;align-items:center;gap:6px;width:130px}
#oyad .oys em{font-style:normal;font-weight:700;font-size:14px;max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#oyad .oys small{font-size:14px;min-height:22px;line-height:22px}
#oyad .oyh{width:calc(var(--w)*1.25);aspect-ratio:var(--ar,.612);border-radius:8px;border:2px dashed #f8efe055;position:relative}
#oyad .oyh.f{border-color:transparent}#oyad .oyh img{position:absolute;inset:0;width:100%;height:100%;border-radius:7px;display:block}
#oyad .oys.w .oyh{box-shadow:0 0 0 3px #ffd66b,0 0 26px #ffd66b88}#oyad .oys.l .oyh{opacity:.55}
#oyad .oys.w small::before{content:"親";background:#fbf5e8;color:#b3262b;font:800 14px/1 "Shippori Mincho B1",serif;padding:3px 5px;border-radius:4px;margin-right:6px}
#oyad .oycd{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:44px;height:44px;border-radius:50%;display:grid;place-items:center;border:3px solid #ffd66b;background:#2a090c;color:#ffd66b;font:800 22px/1 system-ui,sans-serif;font-variant-numeric:tabular-nums}
#oyad .oycd.low{border-color:#ff6b5e;color:#ff8a7e}#oyad .oycd[hidden]{display:none}
#oyad .oyfan{display:flex;justify-content:center;gap:6px;flex-wrap:nowrap}
#oyad .oyfan button{all:unset;box-sizing:border-box;width:min(var(--w),calc((100vw - 66px)/6));cursor:pointer;border-radius:6px;transition:transform .15s,opacity .25s;-webkit-tap-highlight-color:transparent}
#oyad .oyfan img{width:100%;display:block;border-radius:6px;box-shadow:0 0 0 1px #f8efe04d,0 3px 8px #0008}
#oyad .oyfan button:focus-visible{outline:3px solid #ffd66b;outline-offset:2px}@media(hover:hover){#oyad .oyfan:not(.done) button:hover{transform:translateY(-8px)}}
#oyad .oyfan.done button{cursor:default}#oyad .oyfan.end button{opacity:.25}#oyad .oyfan button.t{visibility:hidden}
@media(max-height:430px){#oyad{gap:8px;padding:8px;--w:54px}#oyad h2{display:none}#oyad p{min-height:0;max-width:none}}`;
const rng=str=>{let h=2166136261;for(const c of String(str)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
/* dua kartu yang selalu beda bulan: [bulan lebih awal, bulan lebih akhir] */
const pair=seed=>{const r=rng(seed),a=Math.floor(r()*12),b=(a+1+Math.floor(r()*11))%12,id=m=>m*4+Math.floor(r()*4);return a<b?[id(a),id(b)]:[id(b),id(a)]};
let cur=null;const hide=()=>{if(cur)cur()};
function draw(o){hide();
 if(!document.getElementById('oycss')){const s=document.createElement('style');s.id='oycss';s.textContent=CSS;document.head.appendChild(s)}
 const en=!!(window.HPO_I18N&&HPO_I18N.get()==='en'),L=(a,b)=>en?b:a,esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),
  K=o.speed||1,calm=matchMedia('(prefers-reduced-motion: reduce)').matches,play=o.play||(()=>{}),alive=o.alive||(()=>true),
  [lo,hi]=pair(o.seed),cards=o.winner===0?[lo,hi]:[hi,lo],nm=o.names.map(x=>esc(en?String(x).replace(/^Pemain ([12])$/,'Player $1').replace(/^Kaisar Hanafuda$/,'Hanafuda Emperor').replace(/^Pengawal (.+)$/,'Guard $1').replace(/^Lawan \((.*)\)$/,(_,l)=>`Opponent (${({Mudah:'Easy',Sedang:'Medium',Sulit:'Hard'})[l]||l})`):x)),you=o.you!==false;
 const el=document.createElement('div');el.id='oyad';el.setAttribute('role','dialog');el.setAttribute('aria-label',L('Undian Oya','Oya draw'));el.setAttribute('translate','no');
 const slot=i=>`<div class="oys"><em>${nm[i]}</em><div class="oyh"></div><small></small></div>`;
 el.innerHTML=`<h2>${L('Undian Oya','Oya draw')}</h2><div class="oysl">${slot(0)}${slot(1)}<div class="oycd" role="timer" hidden></div></div><p aria-live="polite">${o.auto?'':(you?L('Ambil satu kartu.','Pick a card.'):L(`<b>${nm[0]}</b>, ambil satu kartu.`,`<b>${nm[0]}</b>, pick a card.`))+' '}${L('Bulan paling awal jadi Oya dan jalan duluan.','The earliest month becomes the Oya and goes first.')}</p>
 <div class="oyfan">${Array.from({length:N},(_,i)=>`<button type="button" aria-label="${L('Kartu','Card')} ${i+1}"><img src="${o.back}" alt="" draggable="false"></button>`).join('')}</div>`;
 return new Promise(res=>{let over=false,T=[];
  const end=()=>{if(over)return;over=true;T.forEach(clearTimeout);clearInterval(iv);if(cur===end)cur=null;el.remove();res()};
  const at=(f,ms)=>T.push(setTimeout(()=>{if(!over)f()},ms)),iv=setInterval(()=>{if(!alive())end()},200);cur=end;
  document.body.appendChild(el);const im=el.querySelector('.oyfan img'),ar=()=>{if(im.naturalWidth)el.style.setProperty('--ar',im.naturalWidth/im.naturalHeight)};im.complete?ar():im.onload=ar;
  cards.forEach(c=>{const i=new Image;i.src=o.face(c)});
  const S=[...el.querySelectorAll('.oys')],F=[...el.querySelectorAll('.oyfan button')],fan=el.querySelector('.oyfan');
  /* countdown between the two slots; at 0 the card is picked at random */
  const cd=el.querySelector('.oycd');let ct=0;
  const count=(ms,f)=>{clearInterval(ct);const t1=Date.now()+ms;let was=-1;const tk=()=>{if(over||(P[0]&&P[1])){clearInterval(ct);cd.hidden=true;return}
    const l=t1-Date.now(),n=Math.max(0,Math.ceil(l/1000));if(n!==was){was=n;cd.hidden=false;cd.textContent=n;cd.classList.toggle('low',n<=3);if(n&&n<=3)play('tick')}
    if(l<=0){clearInterval(ct);cd.hidden=true;f()}};ct=setInterval(tk,100);tk()};
  const P=[null,null],fig=[null,null],say=h=>el.querySelector('p').innerHTML=h,free=()=>F.filter(x=>!x.disabled),any=()=>{const x=free();return x[Math.floor(Math.random()*x.length)]};
  /* a picked card flies face down to its player's slot; once both are there they are turned over together */
  const put=(i,b)=>{if(P[i]||over)return;P[i]=b;const h=S[i].querySelector('.oyh'),A=b.getBoundingClientRect(),B=h.getBoundingClientRect();b.classList.add('t');b.disabled=true;h.classList.add('f');
   const g=fig[i]=document.createElement('img');g.src=o.back;g.alt='';h.appendChild(g);play('place');
   if(!calm)g.animate([{transform:`translate(${A.left+A.width/2-B.left-B.width/2}px,${A.top+A.height/2-B.top-B.height/2}px) scale(${A.width/B.width})`},{transform:'none'}],{duration:340*K,easing:'cubic-bezier(.2,.8,.2,1)'});
   if(P[0]&&P[1]){cd.hidden=true;fan.classList.add('done');at(reveal,(o.auto?380:520)*K)}};
  const flip=i=>{const g=fig[i],m=Math.floor(cards[i]/4),up=()=>{g.src=o.face(cards[i]);g.alt=(en?ME:MI)[m];S[i].querySelector('small').textContent=(en?ME:MI)[m]};
   if(calm)return up();g.animate([{transform:'perspective(500px) rotateY(0)'},{transform:'perspective(500px) rotateY(90deg)'}],{duration:130*K,easing:'ease-in'});
   at(()=>{up();g.animate([{transform:'perspective(500px) rotateY(-90deg)'},{transform:'none'}],{duration:170*K,easing:'ease-out'})},130*K)};
  const reveal=()=>{play('pachi');flip(0);flip(1);
   at(()=>{const w=o.winner;S[w].classList.add('w');S[1-w].classList.add('l');fan.classList.add('end');play(w===0&&you?'yaku':'open');
    say(w===0&&you?L('<b>Kamu jadi Oya</b> dan jalan duluan!','<b>You are the Oya</b> and go first!'):L(`<b>${nm[w]} jadi Oya</b> dan jalan duluan.`,`<b>${nm[w]} is the Oya</b> and goes first.`));
    at(()=>{el.onclick=end},250);at(end,o.auto?950:1500)},360*K)};
  /* the bottom player's pick: tell the other screen (repeated, in case it is still loading), or let the bot / player 2 pick */
  const mine=b=>{if(P[0]||over)return;const i=F.indexOf(b);put(0,b);
   if(o.peer){o.peer.send(i);const r=setInterval(()=>over?clearInterval(r):o.peer.send(i),900)}
   if(P[1])return;
   if(o.both)say(L(`<b>${nm[1]}</b>, ambil satu kartu.`,`<b>${nm[1]}</b>, pick a card.`)),count(o.wait||5000,()=>put(1,any()));
   else if(o.peer&&!o.auto){fan.classList.add('done');say(L(`Menunggu <b>${nm[1]}</b> ambil kartu…`,`Waiting for <b>${nm[1]}</b> to pick a card…`))}
   else{fan.classList.add('done');at(()=>put(1,any()),(o.auto?180:420)*K)}};
  F.forEach(b=>b.onclick=()=>{if(b.disabled||o.auto)return;if(!P[0])mine(b);else if(o.both&&!P[1])put(1,b)});
  if(o.peer&&!o.auto){
   /* both reached for the same card at the same moment: here the other player's card comes from another spot */
   o.peer.on(i=>{if(over||P[1]||!Number.isInteger(i)||i<0||i>=N)return;put(1,F[i].disabled?any():F[i]);if(!P[0])say(L(`<b>${nm[1]}</b> sudah ambil. Sekarang kamu.`,`<b>${nm[1]}</b> has picked. Your turn.`))});
   at(()=>{if(!P[1])put(1,any())},(o.wait||5000)+3500)}
  if(o.auto)at(()=>mine(any()),250*K);else count(o.wait||5000,()=>{if(!P[0])mine(any())});
 })}
window.HPO_OYA={draw,pair,hide};
})();
