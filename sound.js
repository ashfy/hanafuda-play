/* Hanafuda Play Online — settings + original synthesized sound (no audio files, no licences).
   Loaded by index.html (which owns the audio) and game.html (which uses the parent's engine when embedded). */
(function(){
if(window.HPO_SND)return;
/* ---------- settings ---------- */
const DEF={sfx:.7,bgm:.35,sfxOn:true,bgmOn:true,speed:'normal',vib:true,hint:true};
const KEY='hpo-set';let S=load(),subs=[];
function load(){try{return Object.assign({},DEF,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){return{...DEF}}}
addEventListener('storage',e=>{if(e.key===KEY){S=load();apply();subs.forEach(f=>f(S))}});
const SET={get:()=>S,set(p){S=Object.assign({},S,p);try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}apply();subs.forEach(f=>f(S))},on(f){subs.push(f)},
 speed:()=>S.speed==='fast'?.55:1};

/* ---------- audio graph ---------- */
let ctx=null,mSfx,mBgm,comp,noiseBuf,bgmOn=false,bgmTimer=0,nextT=0,step=0,phrase=[];
function ac(){if(ctx)return ctx;const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ctx=new C();
 comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.connect(ctx.destination);
 mSfx=ctx.createGain();mSfx.connect(comp);mBgm=ctx.createGain();mBgm.connect(comp);
 noiseBuf=ctx.createBuffer(1,ctx.sampleRate*.5,ctx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 apply();return ctx}
function apply(){if(!ctx)return;const t=ctx.currentTime;mSfx.gain.setTargetAtTime(S.sfxOn?S.sfx*S.sfx:0,t,.03);mBgm.gain.setTargetAtTime(S.bgmOn?S.bgm*S.bgm*.6:0,t,.15);
 if(bgmOn&&S.bgmOn&&S.bgm>0)startLoop();}
function unlock(){const c=ac();if(c&&c.state==='suspended')c.resume();if(bgmOn)startLoop()}
['pointerdown','keydown','touchend'].forEach(ev=>addEventListener(ev,unlock,{passive:true}));
document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend();else ctx.resume()});

/* ---------- building blocks ---------- */
function env(g,t,a,peak,d){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d)}
function tone(freq,t,{type='sine',a=.005,d=.3,v=.3,out=mSfx,det=0}={}){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(det)o.detune.value=det;o.connect(g);g.connect(out);env(g,t,a,v,d);o.start(t);o.stop(t+a+d+.05);return o}
function noise(t,{f=2000,q=1,d=.06,v=.3,type='bandpass',out=mSfx,sweep=0}={}){const s=ctx.createBufferSource(),bf=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noiseBuf;bf.type=type;bf.frequency.setValueAtTime(f,t);if(sweep)bf.frequency.exponentialRampToValueAtTime(sweep,t+d);bf.Q.value=q;s.connect(bf);bf.connect(g);g.connect(out);env(g,t,.002,v,d);s.start(t);s.stop(t+d+.05)}
/* koto-ish pluck: bright attack, fast decay, slight pitch settle */
function pluck(freq,t,v=.25,out=mSfx,d=1.1){const o=ctx.createOscillator(),o2=ctx.createOscillator(),lp=ctx.createBiquadFilter(),g=ctx.createGain();
 o.type='triangle';o2.type='sawtooth';o.frequency.setValueAtTime(freq*1.01,t);o.frequency.exponentialRampToValueAtTime(freq,t+.04);o2.frequency.value=freq*2;
 const g2=ctx.createGain();g2.gain.value=.12;o2.connect(g2);g2.connect(lp);o.connect(lp);
 lp.type='lowpass';lp.frequency.setValueAtTime(freq*7,t);lp.frequency.exponentialRampToValueAtTime(freq*1.5,t+d*.6);lp.connect(g);g.connect(out);env(g,t,.003,v,d);
 o.start(t);o2.start(t);o.stop(t+d+.1);o2.stop(t+d+.1)}
const N=s=>440*Math.pow(2,(s-69)/12);
/* "In" scale (miyako-bushi) on D: D Eb G A Bb */
const SCALE=[0,1,5,7,8];const deg=(i,base=62)=>base+SCALE[((i%5)+5)%5]+12*Math.floor(i/5);

/* ---------- sound effects ---------- */
const FX={
 tap(t){noise(t,{f:3200,q:2,d:.03,v:.12})},
 place(t){noise(t,{f:1800,q:1.4,d:.05,v:.45});tone(150,t,{d:.08,v:.25})},
 take(t){noise(t,{f:2200,q:1.6,d:.04,v:.4});noise(t+.07,{f:2600,q:1.6,d:.04,v:.32});pluck(N(deg(7)),t+.09,.12,mSfx,.6)},
 flip(t){noise(t,{f:900,q:.8,d:.16,v:.22,sweep:4500})},
 deal(t){noise(t,{f:2600,q:1.2,d:.03,v:.22})},
 yaku(t){[0,2,4,7].forEach((s,i)=>{pluck(N(deg(s+5)),t+i*.09,.2,mSfx,1.2);tone(N(deg(s+10)),t+i*.09,{d:.9,v:.05})})},
 koi(t){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(55,t+.35);o.connect(g);g.connect(mSfx);env(g,t,.004,.7,.45);o.start(t);o.stop(t+.5);noise(t,{f:300,q:.7,d:.18,v:.4,type:'lowpass'});
  const o2=ctx.createOscillator(),g2=ctx.createGain();o2.frequency.setValueAtTime(140,t+.22);o2.frequency.exponentialRampToValueAtTime(60,t+.5);o2.connect(g2);g2.connect(mSfx);env(g2,t+.22,.004,.5,.4);o2.start(t+.22);o2.stop(t+.7)},
 win(t){[0,2,4,5,7,10].forEach((s,i)=>pluck(N(deg(s)),t+i*.1,.22,mSfx,1.4));tone(N(deg(10)),t+.55,{d:1.4,v:.08,type:'sine'})},
 lose(t){[7,5,4,2,0].forEach((s,i)=>pluck(N(deg(s,57)),t+i*.14,.18,mSfx,1.2))},
 coin(t){[0,.07,.13].forEach((dt,i)=>{tone(2093+i*180,t+dt,{d:.25,v:.12,type:'square'});tone(3136+i*120,t+dt,{d:.18,v:.06})})},
 open(t){pluck(N(deg(4)),t,.12,mSfx,.5);pluck(N(deg(7)),t+.06,.1,mSfx,.5)}
};
let lastAt={};
function play(name,delay=0){const c=ac();if(!c||!S.sfxOn||S.sfx<=0||c.state!=='running')return;const f=FX[name];if(!f)return;
 const now=performance.now();if(name!=='deal'&&lastAt[name]&&now-lastAt[name]<45)return;lastAt[name]=now;
 try{f(c.currentTime+.01+delay)}catch(e){}}
function vib(p){if(S.vib&&navigator.vibrate)try{navigator.vibrate(p)}catch(e){}}

/* ---------- generative BGM: slow koto melody over a soft drone ---------- */
function newPhrase(){const p=[];let d=Math.floor(Math.random()*5)+3;for(let i=0;i<16;i++){if(Math.random()<.3){p.push(null);continue}d+=[-2,-1,-1,1,1,2,0][Math.floor(Math.random()*7)];d=Math.max(0,Math.min(11,d));p.push(d)}return p}
function startLoop(){if(!ctx||ctx.state!=='running'||bgmTimer)return;nextT=ctx.currentTime+.2;step=0;phrase=newPhrase();bgmTimer=setInterval(sched,120)}
function stopLoop(){clearInterval(bgmTimer);bgmTimer=0}
const BEAT=60/66/2; /* eighth notes at 66 bpm */
function sched(){if(!ctx||!bgmOn||!S.bgmOn||S.bgm<=0){stopLoop();return}
 while(nextT<ctx.currentTime+.6){const i=step%16,bar=Math.floor(step/16);
  if(i===0){if(bar%2===0)phrase=newPhrase();const root=[0,3,2,0][bar%4];
   [N(deg(root,38)),N(deg(root+2,38))].forEach((f,k)=>tone(f,nextT,{type:'sine',a:1.2,d:BEAT*16-0.4,v:.05,out:mBgm,det:k?6:-6}))}
  const n=phrase[i];if(n!==null&&n!==undefined)pluck(N(deg(n,62)),nextT+(Math.random()*.02),i%4===0?.2:.13,mBgm,1.6);
  if(i===8&&Math.random()<.5)noise(nextT,{f:1200,q:6,d:.05,v:.06,out:mBgm});
  nextT+=BEAT;step++}}
function bgm(on){bgmOn=!!on;if(bgmOn){ac();if(ctx&&ctx.state==='running')startLoop()}else stopLoop()}

/* ---------- shared settings panel ---------- */
const SPCSS='.sp{display:flex;flex-direction:column;gap:4px}\n.sp-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #1c141014}\n.sp-row:last-child{border-bottom:0}\n.sp-row label,.sp-row>span{flex:1;min-width:0}\n.sp-row b{display:block;font-size:16px}.sp-row small{display:block;font-size:13px;opacity:.7;line-height:1.3}\n.sp-row input[type=range]{flex:0 1 150px;min-width:90px;accent-color:#b3262b;height:28px}\n.sp-row output{width:30px;text-align:right;font-variant-numeric:tabular-nums;font-size:14px;opacity:.8}\n.sp-mute{flex:none;width:38px;height:38px;border-radius:50%;border:1.5px solid #1c141030;background:none;font-size:17px;cursor:pointer;color:inherit}\n.sp-mute.off{opacity:.55}\n.sp-seg{display:flex;gap:6px}.sp-seg button{min-height:38px;padding:0 14px;border-radius:10px;border:2px solid #1c141026;background:none;color:inherit;font:inherit;font-weight:700;cursor:pointer}\n.sp-seg button.on{background:#b3262b;border-color:#b3262b;color:#fff}\n.sp-tg{flex:none;position:relative;width:50px;height:30px;border-radius:15px;border:0;background:#1c141033;cursor:pointer;transition:background .2s}\n.sp-tg i{position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0004;transition:left .2s}\n.sp-tg.on{background:#22a35a}.sp-tg.on i{left:23px}\n@media (prefers-color-scheme:dark){.sp-row{border-color:#ffffff1a}.sp-mute,.sp-seg button{border-color:#ffffff33}.sp-tg{background:#ffffff33}}\n';
function panel(root,{lang=true,dark=false}={}){const doc=root.ownerDocument;if(!doc.getElementById('spcss')){const st=doc.createElement('style');st.id='spcss';st.textContent=SPCSS;doc.head.appendChild(st)}const L=(window.top&&window.top.HPO_I18N)||window.HPO_I18N;
 const draw=()=>{const s=S,cur=(L&&L.get&&L.get())||'id';
  root.innerHTML=`<div class="sp">
  <div class="sp-row"><label for="spSfx"><b>SFX</b><small>Efek suara</small></label><button class="sp-mute${s.sfxOn?'':' off'}" data-s="sfxOn" aria-label="Bisukan SFX">${s.sfxOn?'🔊':'🔇'}</button><input id="spSfx" type="range" min="0" max="100" value="${Math.round(s.sfx*100)}" data-r="sfx"><output>${Math.round(s.sfx*100)}</output></div>
  <div class="sp-row"><label for="spBgm"><b>BGM</b><small>Musik latar</small></label><button class="sp-mute${s.bgmOn?'':' off'}" data-s="bgmOn" aria-label="Bisukan BGM">${s.bgmOn?'🔊':'🔇'}</button><input id="spBgm" type="range" min="0" max="100" value="${Math.round(s.bgm*100)}" data-r="bgm"><output>${Math.round(s.bgm*100)}</output></div>
  <div class="sp-row"><span><b>Kecepatan animasi</b></span><div class="sp-seg"><button data-sp="normal" class="${s.speed!=='fast'?'on':''}">Normal</button><button data-sp="fast" class="${s.speed==='fast'?'on':''}">Cepat</button></div></div>
  <div class="sp-row"><span><b>Getar</b><small>Saat yaku & menang (Android)</small></span><button class="sp-tg${s.vib?' on':''}" data-t="vib" role="switch" aria-checked="${s.vib}"><i></i></button></div>
  <div class="sp-row"><span><b>Bantuan pasangan</b><small>Kedipan kuning pada kartu yang punya pasangan</small></span><button class="sp-tg${s.hint?' on':''}" data-t="hint" role="switch" aria-checked="${s.hint}"><i></i></button></div>
  ${lang?`<div class="sp-row"><span><b>Bahasa</b></span><div class="sp-seg"><button data-lg="id" class="${cur==='id'?'on':''}">ID</button><button data-lg="en" class="${cur==='en'?'on':''}">EN</button></div></div>`:''}
  </div>`;
  root.querySelectorAll('input[type=range]').forEach(r=>{r.oninput=()=>{r.nextElementSibling.textContent=r.value;const k=r.dataset.r,p={[k]:r.value/100};if(r.value>0)p[k+'On']=true;SET.set(p);const m=r.previousElementSibling;m.classList.toggle('off',!S[k+'On']);m.textContent=S[k+'On']?'🔊':'🔇'};r.onchange=()=>{if(r.dataset.r==='sfx')play('place')}})};
 root.onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.s){SET.set({[b.dataset.s]:!S[b.dataset.s]});play('tap');draw()}
  else if(b.dataset.sp){SET.set({speed:b.dataset.sp});play('tap');draw()}
  else if(b.dataset.t){SET.set({[b.dataset.t]:!S[b.dataset.t]});play('tap');if(b.dataset.t==='vib'&&S.vib)vib(30);draw()}
  else if(b.dataset.lg){[window.top&&window.top.HPO_I18N,window.HPO_I18N].forEach(x=>{try{x&&x.set(b.dataset.lg)}catch(err){}});play('tap');setTimeout(draw,30)}};
 draw();return draw}

window.HPO_SET=SET;window.HPO_SND={play,vib,bgm,unlock,panel};
})();
