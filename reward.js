/* Hanafuda Play — reward scene: a full-screen moment when the player gets something new
   (Ukiyo-e cards, a card back, a title, an Arena skin or theme, a purchase).
   HPO_REWARD.show(items) → Promise, resolved after the last item is tapped away.
   item: {imgs:[src…], seal:'称', t:['judul','title'], s:['keterangan','note'], back:'backs/3.webp', big:true}
   Cards fly in face down, flip with a glow, sparks and petals; tap to go on (a tap mid-animation skips to the end). */
(function(){
const CSS=`
#rwd{position:fixed;inset:0;z-index:90;display:grid;place-items:center;overflow:hidden;cursor:pointer;background:radial-gradient(circle at 50% 44%,#6b1a1c,#14060a 72%);-webkit-tap-highlight-color:transparent;font-family:Inter,system-ui,sans-serif}
#rwd[hidden]{display:none}
#rwd .rw-rays{position:absolute;left:50%;top:44%;width:180vmax;height:180vmax;margin:-90vmax 0 0 -90vmax;border-radius:50%;background:repeating-conic-gradient(#ffe08a2e 0 7deg,transparent 7deg 20deg);-webkit-mask:radial-gradient(circle,#000 8%,transparent 46%);mask:radial-gradient(circle,#000 8%,transparent 46%);pointer-events:none}
#rwd .rw-glow{position:absolute;left:50%;top:44%;width:70vmin;height:70vmin;margin:-35vmin 0 0 -35vmin;border-radius:50%;background:radial-gradient(circle,#ffd86a66,#ffd86a00 65%);pointer-events:none}
#rwd .rw-c{position:relative;z-index:2;text-align:center;width:min(94vw,520px);padding:0 12px;box-sizing:border-box}
#rwd .rw-tag{display:inline-block;padding:6px 16px;border-radius:999px;background:linear-gradient(90deg,#d4a017,#f6d36b,#d4a017);color:#3a2300;font:800 14px/1.2 Inter,system-ui,sans-serif;letter-spacing:.12em;box-shadow:0 4px 14px #0008,0 0 24px #f2c94c66}
#rwd .rw-stage{position:relative;height:var(--h);margin:22px auto 18px;perspective:900px}
#rwd .rw-card{position:absolute;left:50%;top:50%;width:var(--w);aspect-ratio:var(--ar,.62);margin:calc(var(--w)/var(--ar,.62)/-2) 0 0 calc(var(--w)/-2);transform-style:preserve-3d}
#rwd .rw-in{position:absolute;inset:0;transform-style:preserve-3d}
#rwd .rw-f,#rwd .rw-b{position:absolute;inset:0;width:100%;height:100%;border-radius:7%;-webkit-backface-visibility:hidden;backface-visibility:hidden;box-sizing:border-box}
#rwd .rw-f{object-fit:cover;background:#f5ecd8;box-shadow:0 0 0 2px #fff3c4,0 0 18px 4px #ffd86acc,0 14px 30px #000a}
#rwd .rw-b{transform:rotateY(180deg);background:repeating-linear-gradient(45deg,#8e1b1f 0 6px,#a3262a 6px 12px);border:3px solid #e9c46a;display:grid;place-items:center;color:#f6d36b;font:800 calc(var(--w)*.34)/1 "Shippori Mincho B1",serif;box-shadow:0 14px 30px #000a}
#rwd .rw-b.img{background-size:cover;background-position:center;border:0;color:transparent}
#rwd .rw-shine{position:absolute;inset:0;border-radius:7%;overflow:hidden;pointer-events:none;-webkit-backface-visibility:hidden;backface-visibility:hidden}
#rwd .rw-shine b{position:absolute;top:-20%;bottom:-20%;left:-60%;width:40%;background:linear-gradient(100deg,transparent,#fffbe8cc,transparent);opacity:0}
#rwd .rw-seal{position:absolute;left:50%;top:50%;width:var(--w);aspect-ratio:1;margin:calc(var(--w)/-2) 0 0 calc(var(--w)/-2);border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,#fff3c4,#e9b84c 55%,#a8741c);color:#7a1215;font:800 calc(var(--w)*.46)/1 "Shippori Mincho B1",serif;box-shadow:0 0 0 6px #fbe7a6,0 0 60px #e9b84c99,0 20px 40px #0009}
#rwd h2{margin:0;font:800 clamp(24px,6.6vw,38px)/1.15 "Shippori Mincho B1",serif;color:#ffe08a;text-shadow:0 3px 0 #0008,0 0 22px #e9b84c88}
#rwd .rw-s{margin:10px auto 0;max-width:34ch;color:#f8efe0d9;font-size:15.5px;line-height:1.45}
#rwd .rw-tap{position:absolute;left:0;right:0;bottom:max(22px,env(safe-area-inset-bottom));text-align:center;color:#f8efe0aa;font-size:14px;z-index:2;opacity:0;transition:opacity .3s}
#rwd .rw-tap.on{opacity:1;animation:rwb 1.4s ease-in-out infinite}
#rwd .rw-n{position:absolute;top:max(16px,env(safe-area-inset-top));right:16px;color:#f8efe099;font:700 13px/1 Inter,system-ui,sans-serif;z-index:2}
#rwd .rw-sp{position:fixed;z-index:3;width:5px;height:5px;margin:-2.5px;border-radius:50%;background:#fff6c8;box-shadow:0 0 8px 2px #ffe58a;pointer-events:none}
#rwd .rw-pt{position:absolute;top:-30px;z-index:1;pointer-events:none;width:14px;height:11px;background:#ffb7c8;border-radius:80% 0 80% 0;box-shadow:inset -2px -2px 0 #f48fa9}
#rwd .rw-pt.g{width:9px;height:9px;border-radius:2px;background:#f2c94c;box-shadow:none}
@keyframes rwb{50%{opacity:.45}}
@keyframes rwf{to{transform:translate(var(--dx),115vh) rotate(var(--rot))}}
@media (prefers-reduced-motion:reduce){#rwd .rw-tap.on{animation:none}}`;
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const EN=()=>!!(window.HPO_I18N&&HPO_I18N.get&&HPO_I18N.get()==='en');
const T=x=>Array.isArray(x)?(EN()&&x[1]!=null?x[1]:x[0]):(x||'');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const snd=(n,d)=>{try{window.SND&&SND.play(n,d)}catch(e){}},vib=p=>{try{window.SND&&SND.vib&&SND.vib(p)}catch(e){}};
let el=null;
function root(){if(el&&el.isConnected)return el;if(!document.getElementById('rwdcss')){const s=document.createElement('style');s.id='rwdcss';s.textContent=CSS;document.head.appendChild(s)}
 el=document.createElement('div');el.id='rwd';el.hidden=true;el.setAttribute('aria-live','assertive');el.setAttribute('translate','no');document.body.appendChild(el);return el}
/* card size and fan spot for card i of n */
function lay(n,big){const vw=Math.min(innerWidth,560),vh=innerHeight;
 let w=n===1?Math.min(vw*.46,200,vh*.28):n<=3?Math.min(vw*.28,128,vh*.22):n<=5?Math.min(vw*.22,104,vh*.2):Math.min(vw*.15,80);if(big&&n>1)w*=1.08;
 return{w,h:w/.62*1.18+(n>5?w*1.1:n>1?w*.35:0)}}
function spot(i,n,w){const m=(n-1)/2,d=i-m,step=n<=3?w*.82:n<=5?w*.62:w*.5;return{x:d*step,y:d*d*(n>5?3:n>3?5:7),r:d*(n>5?7:n>3?9:7)}}
function sparks(x,y,k){if(RM.matches)return;for(let j=0;j<k;j++){const p=document.createElement('i');p.className='rw-sp';p.style.left=x+'px';p.style.top=y+'px';el.appendChild(p);
 const a=Math.random()*Math.PI*2,r=60+Math.random()*110;p.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${Math.cos(a)*r}px,${Math.sin(a)*r}px) scale(.2)`,opacity:0}],{duration:650+Math.random()*450,easing:'cubic-bezier(.2,.7,.3,1)',fill:'forwards'}).finished.then(()=>p.remove()).catch(()=>p.remove())}}
function petals(delay){if(RM.matches)return;for(let i=0;i<34;i++){const p=document.createElement('i');p.className='rw-pt'+(i%3===0?' g':'');
 p.style.left=Math.random()*100+'vw';p.style.setProperty('--dx',(Math.random()*30-15)+'vw');p.style.setProperty('--rot',(Math.random()*720-360)+'deg');
 p.style.animation=`rwf ${2.4+Math.random()*2}s linear ${delay/1000+Math.random()*1.8}s forwards`;el.appendChild(p)}}
/* one item: resolves when tapped after the animation (an early tap finishes the animation first) */
function one(it,idx,total){return new Promise(res=>{const imgs=it.imgs||[],n=imgs.length,{w,h}=lay(n||1,it.big);
 el.innerHTML=`<i class="rw-glow"></i><i class="rw-rays"></i>${total>1?`<span class="rw-n">${idx+1}/${total}</span>`:''}<div class="rw-c"><span class="rw-tag">${esc(T(it.tag||['🎁 HADIAH BARU','🎁 NEW REWARD']))}</span>
 <div class="rw-stage" style="--h:${Math.round(it.seal&&!n?w*1.25:h)}px;--w:${Math.round(w)}px">${n?imgs.map((src,i)=>`<div class="rw-card" data-i="${i}"><div class="rw-in"><img class="rw-f" src="${esc(src)}" alt="" draggable="false"><span class="rw-b${it.back?' img':''}"${it.back?` style="background-image:url('${esc(it.back)}')"`:''}>花</span><i class="rw-shine"><b></b></i></div></div>`).join(''):`<div class="rw-seal">${esc(it.seal||'賞')}</div>`}</div>
 <h2>${esc(T(it.t))}</h2>${it.s?`<p class="rw-s">${esc(T(it.s))}</p>`:''}</div><div class="rw-tap">${esc(T(['Ketuk untuk lanjut','Tap to continue']))}</div>`;
 el.hidden=false;const A=[],an=(e,k,o)=>{const a=e.animate(k,o);A.push(a);return a};
 const tag=el.querySelector('.rw-tag'),txt=[...el.querySelectorAll('.rw-c h2,.rw-s')],tap=el.querySelector('.rw-tap'),rays=el.querySelector('.rw-rays'),glow=el.querySelector('.rw-glow');
 const cards=[...el.querySelectorAll('.rw-card')],seal=el.querySelector('.rw-seal');
 cards.forEach((c,i)=>{const p=spot(i,n,w);c.style.transform=`translate(${p.x}px,${p.y}px) rotate(${p.r}deg)`});
 const FLY=260,GAP=n>4?110:150,flipAt=i=>FLY+520+i*GAP,end=n?flipAt(n-1)+620:FLY+700;
 if(!RM.matches){
  an(tag,[{transform:'scale(2.4) rotate(-8deg)',opacity:0},{transform:'scale(.92) rotate(2deg)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:440,easing:'cubic-bezier(.5,0,.75,0)',fill:'both'});
  an(rays,[{opacity:0,transform:'rotate(0)'},{opacity:1,transform:'rotate(30deg)',offset:.12},{opacity:1,transform:'rotate(300deg)'}],{duration:12000,delay:FLY,fill:'both'});
  an(glow,[{opacity:0,transform:'scale(.5)'},{opacity:1,transform:'scale(1)'}],{duration:700,delay:FLY,fill:'both'});
  cards.forEach((c,i)=>{const p=spot(i,n,w),inn=c.querySelector('.rw-in'),sh=c.querySelector('.rw-shine b');
   an(c,[{transform:`translate(${p.x*.2}px,${innerHeight*.7}px) rotate(${p.r*3-20}deg) scale(.6)`,opacity:0},{transform:`translate(${p.x}px,${p.y-14}px) rotate(${p.r}deg) scale(1.04)`,opacity:1,offset:.8},{transform:`translate(${p.x}px,${p.y}px) rotate(${p.r}deg)`,opacity:1}],{duration:520,delay:FLY+i*70,easing:'cubic-bezier(.2,.8,.3,1)',fill:'both'});
   an(inn,[{transform:'rotateY(180deg) scale(1)'},{transform:'rotateY(90deg) scale(1.14)',offset:.5},{transform:'rotateY(0) scale(1)'}],{duration:460,delay:flipAt(i),easing:'ease-in-out',fill:'both'});
   an(sh,[{transform:'skewX(-18deg) translateX(-50%)',opacity:0},{opacity:1,offset:.2},{transform:'skewX(-18deg) translateX(420%)',opacity:0}],{duration:900,delay:flipAt(i)+380,fill:'both'});
   setTimeout(()=>{if(!c.isConnected)return;const r=c.getBoundingClientRect();sparks(r.left+r.width/2,r.top+r.height/2,n>4?10:16);snd('pachi')},flipAt(i)+230)});
  if(seal){an(seal,[{transform:'scale(2.8) rotate(-14deg)',opacity:0},{transform:'scale(.9) rotate(3deg)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:520,delay:FLY+200,easing:'cubic-bezier(.5,0,.75,0)',fill:'both'});
   setTimeout(()=>{if(!seal.isConnected)return;const r=seal.getBoundingClientRect();sparks(r.left+r.width/2,r.top+r.height/2,22);snd('pachi')},FLY+560)}
  txt.forEach((e,i)=>an(e,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:380,delay:end-250+i*140,fill:'both'}));
  petals(end-300)}
 else cards.forEach(c=>{c.querySelector('.rw-in').style.transform='none'});
 setTimeout(()=>{snd('win');vib([30,50,30,50,70])},RM.matches?0:end-200);
 let ready=false,done=false;const ok=()=>{ready=true;tap.classList.add('on')};const tm=setTimeout(ok,RM.matches?300:end+200);
 el.onclick=()=>{if(done)return;if(!ready){A.forEach(a=>{try{if(a.effect&&a.effect.getTiming().duration<5000)a.finish()}catch(e){}});clearTimeout(tm);ok();return}
  done=true;el.onclick=null;A.forEach(a=>{try{a.cancel()}catch(e){}});res()}})}
async function show(items){items=(items||[]).filter(Boolean);if(!items.length)return;root();
 for(let i=0;i<items.length;i++)await one(items[i],i,items.length);
 const e=el;if(!RM.matches){try{await e.animate([{opacity:1},{opacity:0}],{duration:220,fill:'forwards'}).finished}catch(x){}}
 e.hidden=true;e.innerHTML='';e.getAnimations&&e.getAnimations().forEach(a=>a.cancel())}
function hide(){if(el){el.hidden=true;el.innerHTML='';el.onclick=null}}
window.HPO_REWARD={show,hide};
})();
