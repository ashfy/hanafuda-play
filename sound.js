/* Hanafuda Play Online — settings + original synthesized sound (no audio files, no licences).
   Loaded by index.html (which owns the audio) and game.html (which uses the parent's engine when embedded). */
(function(){
if(window.HPO_SND)return;
/* ---------- settings ---------- */
const DEF={bgmStyle:'random',sfx:.7,bgm:.35,sfxOn:true,bgmOn:true,speed:'normal',vib:true,hint:true,place:true,y3d:true,pet:true,chatOff:false};
const KEY='hpo-set';let S=load(),subs=[];
function load(){let o;try{o=Object.assign({},DEF,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){o={...DEF}}if((o.bgmV||0)<3){o.bgmStyle='random';o.bgmV=3}return o}
addEventListener('storage',e=>{if(e.key===KEY){S=load();apply();subs.forEach(f=>f(S))}});
let saveT=0;const saveNow=()=>{clearTimeout(saveT);saveT=0;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
addEventListener('pagehide',()=>{if(saveT)saveNow()});
/* lazy=true (slider drag): apply at once, write storage once the drag settles */
const SET={get:()=>S,set(p,lazy){S=Object.assign({},S,p);if(lazy){clearTimeout(saveT);saveT=setTimeout(saveNow,250)}else saveNow();apply();subs.forEach(f=>f(S))},on(f){subs.push(f)},
 speed:()=>S.speed==='fast'?.55:1};

/* ---------- audio graph ---------- */
let ctx=null,mSfx,mBgm,comp,noiseBuf,bgmOn=false,bgmTimer=0,nextT=0,step=0,phrase=[];
function ac(){if(ctx)return ctx;const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ctx=new C();
 comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.connect(ctx.destination);
 mSfx=ctx.createGain();mSfx.connect(comp);mBgm=ctx.createGain();mBgm.connect(comp);
 noiseBuf=ctx.createBuffer(1,ctx.sampleRate*.5,ctx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 apply();return ctx}
function apply(){if(!ctx)return;const t=ctx.currentTime;mSfx.gain.setTargetAtTime(S.sfxOn?S.sfx*S.sfx:0,t,.03);mBgm.gain.setTargetAtTime(S.bgmOn?S.bgm*S.bgm*.6*((STYLES[S.bgmStyle]&&STYLES[S.bgmStyle].gain)||1):0,t,.15);if(!S.bgmOn||S.bgm<=0)stopLoop();
 if(bgmOn&&S.bgmOn&&S.bgm>0)startLoop();}
/* iOS: Web Audio follows the silent switch and needs unlocking inside a tap.
   - audioSession 'playback' (iOS 17+) makes it play like music, even in silent mode
   - older iOS: a tiny silent <audio> loop puts the page in the media category
   - a silent buffer played inside the tap unlocks the AudioContext */
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
let tag=null;
function silentTag(){if(!IOS||navigator.audioSession||tag)return;try{
 const sr=8000,n=sr/2,b=new ArrayBuffer(44+n*2),v=new DataView(b),w=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};
 w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
 tag=document.createElement('audio');tag.setAttribute('playsinline','');tag.setAttribute('x-webkit-airplay','deny');tag.loop=true;tag.preload='auto';tag.volume=.01;
 tag.src=URL.createObjectURL(new Blob([b],{type:'audio/wav'}));tag.play().catch(()=>{tag=null})}catch(e){tag=null}}
function unlock(){const c=ac();if(!c)return;
 if(c.state!=='running'){try{c.resume()}catch(e){}}
 try{const b=c.createBuffer(1,1,22050),src=c.createBufferSource();src.buffer=b;src.connect(c.destination);src.start(0)}catch(e){}
 silentTag();if(bgmOn)startLoop()}
['touchstart','touchend','pointerdown','mousedown','keydown','click'].forEach(ev=>addEventListener(ev,unlock,{passive:true,capture:true}));
document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden){ctx.suspend();if(tag)tag.pause()}else{const p=ctx.resume();if(p&&p.then)p.then(()=>{if(bgmOn)startLoop()},()=>{});if(tag)tag.play().catch(()=>{})}});

/* ---------- building blocks ---------- */
function env(g,t,a,peak,d){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d)}
function tone(freq,t,{type='sine',a=.005,d=.3,v=.3,out=mSfx,det=0}={}){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(det)o.detune.value=det;o.connect(g);g.connect(out);env(g,t,a,v,d);o.start(t);o.stop(t+a+d+.05);return o}
function noise(t,{f=2000,q=1,d=.06,v=.3,type='bandpass',out=mSfx,sweep=0,a=.002}={}){const s=ctx.createBufferSource(),bf=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noiseBuf;bf.type=type;bf.frequency.setValueAtTime(f,t);if(sweep)bf.frequency.exponentialRampToValueAtTime(sweep,t+d);bf.Q.value=q;s.connect(bf);bf.connect(g);g.connect(out);env(g,t,a,v,d);s.start(t);s.stop(t+d+a+.05)}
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
 coinA(t,i=0){const f=2600*Math.pow(1.03,i);tone(f,t,{d:.16,v:.10});tone(f*1.51,t,{d:.09,v:.05});noise(t,{f:7000,q:4,d:.012,v:.08})},
 // coins changing hands: one ting per coin as it lands (rising), then a short closing sting
 coins(t,o={}){const k=Math.max(1,Math.min(14,o.k||1));for(let i=0;i<k;i++)FX.coinA(t+.7+i*.07,i);if(o.sting!==false)(o.win?FX.coinWin:FX.coinLose)(t+.7+(k-1)*.07+.25)},
 coinWin(t){[0,.08,.16].forEach((dt,k)=>tone([1568,1976,2637][k],t+dt,{d:.35,v:.1,type:'triangle'}));noise(t+.16,{f:8000,q:1,d:.25,v:.05,type:'highpass'})},
 coinLose(t){[0,.12].forEach((dt,k)=>tone([660,494][k],t+dt,{d:.4,v:.09,type:'triangle'}))},
 /* Ninja: heartbeat (last 3 seconds) and a shuriken cutting the air */
 heart(t){[[0,120,.75],[.13,95,.5]].forEach(([dt,f,v])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(f*1.5,t+dt);o.frequency.exponentialRampToValueAtTime(f*.6,t+dt+.1);o.connect(g);g.connect(mSfx);env(g,t+dt,.004,v,.12);o.start(t+dt);o.stop(t+dt+.18)})},
 shuriken(t){[0,.07,.14].forEach(dt=>noise(t+dt,{f:3000,sweep:7000,q:3,d:.06,v:.22}));noise(t+.24,{f:1800,q:2,d:.05,v:.4});tone(2350,t+.24,{d:.5,v:.09,type:'triangle'});tone(3520,t+.24,{d:.35,v:.05})},
 tick(t){tone(1320,t,{d:.05,v:.18});noise(t,{f:5000,q:3,d:.015,v:.12})},
 place(t){noise(t,{f:1800,q:1.4,d:.05,v:.45});tone(150,t,{d:.08,v:.25})},
 /* card capture candidates */
 pachi(t){/* sharp hanafuda clack: transient + wooden body + thud */
  noise(t,{f:4200,q:.9,d:.018,v:.55,type:'highpass'});noise(t,{f:950,q:7,d:.07,v:.5});noise(t+.004,{f:1900,q:9,d:.05,v:.25});
  const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(190,t);o.frequency.exponentialRampToValueAtTime(90,t+.06);o.connect(g);g.connect(mSfx);env(g,t,.002,.45,.08);o.start(t);o.stop(t+.12)},
 pachiSoft(t){noise(t,{f:3600,q:.9,d:.014,v:.22,type:'highpass'});noise(t,{f:900,q:6,d:.05,v:.22});tone(150,t,{d:.06,v:.14})},
 pachiChime(t){FX.pachi(t);pluck(N(deg(9)),t+.05,.12,mSfx,.7);pluck(N(deg(12)),t+.11,.1,mSfx,.8)},
 take(t){FX.pachiChime(t)},

 flip(){/* drawing from the deck is silent on purpose */},
 deal(t){noise(t,{f:2600,q:1.2,d:.03,v:.22})},
 yaku(t){[0,2,4,7].forEach((s,i)=>{pluck(N(deg(s+5)),t+i*.09,.2,mSfx,1.2);tone(N(deg(s+10)),t+i*.09,{d:.9,v:.05})})},
 koi(t){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(55,t+.35);o.connect(g);g.connect(mSfx);env(g,t,.004,.7,.45);o.start(t);o.stop(t+.5);noise(t,{f:300,q:.7,d:.18,v:.4,type:'lowpass'});
  const o2=ctx.createOscillator(),g2=ctx.createGain();o2.frequency.setValueAtTime(140,t+.22);o2.frequency.exponentialRampToValueAtTime(60,t+.5);o2.connect(g2);g2.connect(mSfx);env(g2,t+.22,.004,.5,.4);o2.start(t+.22);o2.stop(t+.7)},
 /* yaku formed: koto glissando up + bell chord + taiko accent; big = 5+ points */
 yakuMe(t,big){const g=[0,2,4,5,7,9,10,12];g.forEach((d,i)=>pluck(N(deg(d+(big?3:0))),t+i*.035,.16,mSfx,.9));
  const tt=t+g.length*.035;[0,4,7].forEach(d=>{tone(N(deg(d+10)),tt,{d:1.6,v:.07});tone(N(deg(d+10))*2.01,tt,{d:1.1,v:.025})});
  const o=ctx.createOscillator(),gg=ctx.createGain();o.frequency.setValueAtTime(120,tt);o.frequency.exponentialRampToValueAtTime(50,tt+.3);o.connect(gg);gg.connect(mSfx);env(gg,tt,.003,.55,.38);o.start(tt);o.stop(tt+.45);
  if(big){[0,.12,.24].forEach((dt,i)=>tone(N(deg(14+i*2)),tt+.25+dt,{d:.7,v:.06,type:'triangle'}));noise(tt+.25,{f:6000,q:.5,d:.5,v:.06,type:'highpass'})}},
 yakuOpp(t){[7,5,3,0].forEach((d,i)=>pluck(N(deg(d,57)),t+i*.06,.15,mSfx,.8));
  const o=ctx.createOscillator(),gg=ctx.createGain();o.frequency.setValueAtTime(90,t+.26);o.frequency.exponentialRampToValueAtTime(42,t+.6);o.connect(gg);gg.connect(mSfx);env(gg,t+.26,.003,.6,.45);o.start(t+.26);o.stop(t+.8)},
 /* adegan 3D: tersedot, dunia terbuka, tenaga terkumpul, hantaman besar, hentakan taiko per huruf */
 riser(t,d,f0,f1,v,b0,b1,w){const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),o=ctx.createOscillator(),h=ctx.createGain();n.buffer=noiseBuf;n.loop=true;f.type='bandpass';f.Q.value=1.6;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);n.connect(f);f.connect(g);g.connect(mSfx);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+d);g.gain.exponentialRampToValueAtTime(.0001,t+d+.05);n.start(t);n.stop(t+d+.08);o.type='sawtooth';o.frequency.setValueAtTime(b0,t);o.frequency.exponentialRampToValueAtTime(b1,t+d);o.connect(h);h.connect(mSfx);h.gain.setValueAtTime(.0001,t);h.gain.exponentialRampToValueAtTime(w,t+d);h.gain.exponentialRampToValueAtTime(.0001,t+d+.05);o.start(t);o.stop(t+d+.08)},
 suck(t){FX.riser(t+.2,.6,300,5200,.24,70,280,.05)},
 charge(t){FX.riser(t,.5,260,3600,.34,55,220,.09)},
 burst(t){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(38,t+.3);o.connect(g);g.connect(mSfx);env(g,t,.004,.6,.6);o.start(t);o.stop(t+.7);noise(t,{f:900,sweep:6000,q:.6,d:.4,v:.22});[0,2,4,7,9].forEach((d,i)=>pluck(N(deg(d+7)),t+.03+i*.035,.1,mSfx,1))},
 boom(t){[[0,150,30,.95,1.1],[.17,95,34,.5,.7]].forEach(([dt,a,b,v,d])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(a,t+dt);o.frequency.exponentialRampToValueAtTime(b,t+dt+.28);o.connect(g);g.connect(mSfx);env(g,t+dt,.003,v,d);o.start(t+dt);o.stop(t+dt+d+.05)});
  noise(t,{f:420,q:.6,d:.4,v:.7,type:'lowpass'});noise(t,{f:5200,q:.6,d:.09,v:.4,type:'highpass'});noise(t+.03,{f:2400,sweep:300,q:.7,d:.45,v:.22})},
 don(t){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(165,t);o.frequency.exponentialRampToValueAtTime(58,t+.16);o.connect(g);g.connect(mSfx);env(g,t,.003,.6,.3);o.start(t);o.stop(t+.36);noise(t,{f:900,q:.8,d:.05,v:.3,type:'lowpass'})},
 /* versi kalah: geram dari bawah, dentum tanpa nada, lonceng berat sumbang */
 dread(t){FX.riser(t,.6,140,1500,.3,44,104,.14)},
 thud(t){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(96,t);o.frequency.exponentialRampToValueAtTime(30,t+.35);o.connect(g);g.connect(mSfx);env(g,t,.004,.7,.7);o.start(t);o.stop(t+.8);noise(t,{f:1400,sweep:180,q:.6,d:.45,v:.26})},
 doom(t){[[65.4,.3],[69.3,.2],[98,.16],[155.6,.1],[233,.05]].forEach(([f,v],i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=i<2?'triangle':'sine';o.frequency.setValueAtTime(f,t);o.frequency.linearRampToValueAtTime(f*.97,t+2);o.connect(g);g.connect(mSfx);env(g,t+.02,.006,v,2-i*.25);o.start(t);o.stop(t+2.2)})},
 /* pet rubah diketuk: "kon!" pendek (n = ketukan ke-, tiap kelima dua kali), dan rengekan saat lemas */
 kon(t,n=1){const k=n%5===0?2:1,b=1+(n*7%5)*.03;for(let i=0;i<k;i++){const u=t+i*.15;[[1,.32,'triangle'],[2.02,.08,'sine']].forEach(([m,v,y])=>{const o=ctx.createOscillator(),g=ctx.createGain(),f=720*b*m*(i?1.12:1);o.type=y;o.frequency.setValueAtTime(f*.8,u);o.frequency.exponentialRampToValueAtTime(f*1.55,u+.045);o.frequency.exponentialRampToValueAtTime(f*.85,u+.15);o.connect(g);g.connect(mSfx);env(g,u,.008,v,.13);o.start(u);o.stop(u+.2)});noise(u,{f:2200,q:2,d:.03,v:.06})}},
 /* tanuki: tabuhan perut "pon" (n kelipatan 5 = pon-poko-pon) */
 pon(t,n=1){(n%5===0?[[0,1],[.17,1.2],[.29,1.2],[.46,1]]:[[0,1]]).forEach(([d,m])=>{const u=t+d,o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(330*m,u);o.frequency.exponentialRampToValueAtTime(150*m,u+.12);o.connect(g);g.connect(mSfx);env(g,u,.004,.5,.2);o.start(u);o.stop(u+.3);noise(u,{f:900,q:1.2,d:.03,v:.12})})},
 /* kucing: "nya" */
 nya(t,n=1){for(let i=0;i<(n%5===0?2:1);i++){const u=t+i*.32,b=1+(n*7%5)*.03+i*.08;const f=ctx.createBiquadFilter();f.type='bandpass';f.Q.value=1.6;f.frequency.setValueAtTime(900,u);f.frequency.linearRampToValueAtTime(2300,u+.1);f.frequency.linearRampToValueAtTime(1300,u+.3);f.connect(mSfx);[['sawtooth',1,.3],['triangle',2,.14]].forEach(([y,m,v])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=y;o.frequency.setValueAtTime(520*b*m,u);o.frequency.linearRampToValueAtTime(790*b*m,u+.09);o.frequency.exponentialRampToValueAtTime(500*b*m,u+.3);o.connect(g);g.connect(f);env(g,u,.03,v,.26);o.start(u);o.stop(u+.4)})}},
 /* parrot: cicit pendek; n kelipatan 5 = menirukan "koi-koi" (dua kali: vokal o lalu i) */
 /* naga: geraman kecil, n kelipatan 5 = napas api panjang */
 ryu(t,n=1){const L=n%5===0?1.5:.38;[[1,.34],[1.5,.16]].forEach(([m,v])=>{const o=ctx.createOscillator(),l=ctx.createOscillator(),lg=ctx.createGain(),f=ctx.createBiquadFilter(),g=ctx.createGain();o.type='sawtooth';o.frequency.setValueAtTime(190*m,t);o.frequency.linearRampToValueAtTime(290*m,t+.12);o.frequency.exponentialRampToValueAtTime(150*m,t+.38);l.frequency.value=31;lg.gain.value=34;l.connect(lg);lg.connect(o.frequency);f.type='lowpass';f.frequency.setValueAtTime(700,t);f.frequency.linearRampToValueAtTime(2100,t+.12);f.frequency.linearRampToValueAtTime(600,t+.38);o.connect(f);f.connect(g);g.connect(mSfx);env(g,t,.03,v,.34);o.start(t);l.start(t);o.stop(t+.5);l.stop(t+.5)});if(L>1){noise(t+.35,{f:700,sweep:1500,q:.7,d:1.3,v:.3});noise(t+.35,{f:2600,sweep:900,q:.6,d:1.1,v:.1})}},
 /* homura: siulan bening naik, n kelipatan 5 = tiga nada */
 hoo(t,n=1){(n%5===0?[[0,1],[.2,1.26],[.42,1.5]]:[[0,1]]).forEach(([d,m])=>{const u=t+d;[[1,.26],[2,.07],[3,.03]].forEach(([h,v])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(980*m*h,u);o.frequency.exponentialRampToValueAtTime(1560*m*h,u+.12);o.frequency.exponentialRampToValueAtTime(1320*m*h,u+.34);o.connect(g);g.connect(mSfx);env(g,u,.025,v,.34);o.start(u);o.stop(u+.5)})})},
 /* mikazuki: cicit lompat, n kelipatan 5 = tumbuk mochi (irama sama dengan ayunan di pet3d.js: 1,5 kali per detik) */
 usa(t,n=1){if(n%5===0){const w=2/3,s=performance.now()/1000,a=Math.ceil((s+.2)/w)*w-s-.43;for(let i=0;i<6;i++){const u=t+Math.max(0,a+w*(i+(a<0?1:0)));const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(260,u);o.frequency.exponentialRampToValueAtTime(110,u+.09);o.connect(g);g.connect(mSfx);env(g,u,.004,.42,.13);o.start(u);o.stop(u+.25);noise(u,{f:1500,q:1,d:.04,v:.16})}return}
  const b=1+(n*7%5)*.03;[0,.13].forEach((d,i)=>{const u=t+d,o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(900*b*(i?1.25:1),u);o.frequency.exponentialRampToValueAtTime(1700*b*(i?1.25:1),u+.07);o.connect(g);g.connect(mSfx);env(g,u,.008,.26,.09);o.start(u);o.stop(u+.18)})},
 /* kaede: siulan rusa "piii", n kelipatan 5 = dua kali */
/* Chitose: bangau, 'kuru-ru' bergetar. Shigure: katak, 'kero' pendek dua kali */
 tsuru(t,n=1){for(let i=0;i<(n%5===0?3:1);i++){const u=t+i*.3,b=1+(n*7%5)*.02+i*.07,o=ctx.createOscillator(),g=ctx.createGain(),l=ctx.createOscillator(),k=ctx.createGain(),f=ctx.createBiquadFilter();o.type='triangle';o.frequency.setValueAtTime(820*b,u);o.frequency.linearRampToValueAtTime(1180*b,u+.08);o.frequency.exponentialRampToValueAtTime(900*b,u+.34);l.frequency.value=34;k.gain.value=95;l.connect(k);k.connect(o.frequency);f.type='bandpass';f.frequency.value=1500;f.Q.value=.8;o.connect(f);f.connect(g);g.connect(mSfx);env(g,u,.02,.42,.32);o.start(u);l.start(u);o.stop(u+.42);l.stop(u+.42)}},
 kero(t,n=1){for(let i=0;i<(n%5===0?4:2);i++){const u=t+i*.17,b=1+(n*7%5)*.03+(i%2)*.12,o=ctx.createOscillator(),g=ctx.createGain(),l=ctx.createOscillator(),k=ctx.createGain(),f=ctx.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(260*b,u);o.frequency.linearRampToValueAtTime(400*b,u+.1);l.type='square';l.frequency.value=46;k.gain.value=.12;l.connect(k);k.connect(g.gain);f.type='bandpass';f.frequency.setValueAtTime(700,u);f.frequency.linearRampToValueAtTime(1500,u+.1);f.Q.value=2.2;o.connect(f);f.connect(g);g.connect(mSfx);env(g,u,.012,.34,.12);o.start(u);l.start(u);o.stop(u+.15);l.stop(u+.15)}},
 sika(t,n=1){for(let i=0;i<(n%5===0?2:1);i++){const u=t+i*.36,b=1+(n*7%5)*.02+i*.1;[[1,.24],[2,.05]].forEach(([m,v])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(1150*b*m,u);o.frequency.linearRampToValueAtTime(1720*b*m,u+.1);o.frequency.exponentialRampToValueAtTime(1050*b*m,u+.32);o.connect(g);g.connect(mSfx);env(g,u,.02,v,.3);o.start(u);o.stop(u+.42)})}},
 kwa(t,n=1){const k=n%5===0?2:1;for(let i=0;i<k;i++){const u=t+i*.34,L=k>1?.27:.16,b=1+(n*7%5)*.03;[[k>1?620:1500,k>1?2700:2900,.5],[k>1?1000:2300,k>1?3400:2000,.35]].forEach(([a,z,v])=>{const o=ctx.createOscillator(),m=ctx.createOscillator(),mg=ctx.createGain(),f=ctx.createBiquadFilter(),g=ctx.createGain();o.type='sawtooth';o.frequency.setValueAtTime(430*b,u);o.frequency.linearRampToValueAtTime(640*b,u+L*.55);o.frequency.linearRampToValueAtTime(520*b,u+L);m.frequency.value=62;mg.gain.value=45;m.connect(mg);mg.connect(o.frequency);f.type='bandpass';f.Q.value=5;f.frequency.setValueAtTime(a,u);f.frequency.setValueAtTime(a,u+L*.35);f.frequency.exponentialRampToValueAtTime(z,u+L*.7);o.connect(f);f.connect(g);g.connect(mSfx);env(g,u,.015,v,L);o.start(u);m.start(u);o.stop(u+L+.1);m.stop(u+L+.1)})}},
 /* Kōki: genta bening berurutan, n kelipatan 5 = lebih panjang. Mamori: gonggong pendek, n kelipatan 5 = auman */
 kirin(t,n=1){(n%5===0?[0,4,7,12,16,19]:[0,7,12]).forEach((d,i)=>{const f=1046*Math.pow(2,d/12),u=t+i*.075;tone(f,u,{d:.7,v:.1});tone(f*2.76,u,{d:.35,v:.03})})},
 koma(t,n=1){const L=n%5===0?.55:.17,b=1+(n*7%5)*.03;[[1,.36],[1.5,.16]].forEach(([m,v])=>{const o=ctx.createOscillator(),l=ctx.createOscillator(),lg=ctx.createGain(),f=ctx.createBiquadFilter(),g=ctx.createGain();o.type='sawtooth';o.frequency.setValueAtTime(230*m*b,t);o.frequency.linearRampToValueAtTime(400*m*b,t+L*.3);o.frequency.exponentialRampToValueAtTime(190*m*b,t+L);l.frequency.value=L>.3?27:0;lg.gain.value=L>.3?28:0;l.connect(lg);lg.connect(o.frequency);f.type='bandpass';f.Q.value=1.1;f.frequency.setValueAtTime(600,t);f.frequency.linearRampToValueAtTime(1500,t+L*.35);f.frequency.linearRampToValueAtTime(600,t+L);o.connect(f);f.connect(g);g.connect(mSfx);env(g,t,.012,v,L);o.start(t);l.start(t);o.stop(t+L+.1);l.stop(t+L+.1)});noise(t,{f:900,q:.8,d:.04,v:.12})},
 /* Shion: decit kecil, n kelipatan 5 = desir melayang */
 momo(t,n=1){const b=1+(n*7%5)*.03;[0,.09].forEach((d,i)=>{const u=t+d,o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(2300*b,u);o.frequency.exponentialRampToValueAtTime((i?3300:2900)*b,u+.05);o.connect(g);g.connect(mSfx);env(g,u,.006,.16,.06);o.start(u);o.stop(u+.12)});if(n%5===0){noise(t+.15,{f:700,sweep:2400,q:.8,d:.9,v:.16,a:.25});[0,4,7,11,14].forEach((d,i)=>tone(784*Math.pow(2,d/12),t+.2+i*.11,{d:.5,v:.07}))}},
 konSad(t){const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(780,t);o.frequency.linearRampToValueAtTime(860,t+.1);o.frequency.exponentialRampToValueAtTime(430,t+.5);o.connect(g);g.connect(mSfx);env(g,t,.05,.22,.45);o.start(t);o.stop(t+.6)},
 win(t){[0,2,4,5,7,10].forEach((s,i)=>pluck(N(deg(s)),t+i*.1,.22,mSfx,1.4));tone(N(deg(10)),t+.55,{d:1.4,v:.08,type:'sine'})},
 lose(t){[7,5,4,2,0].forEach((s,i)=>pluck(N(deg(s,57)),t+i*.14,.18,mSfx,1.2))},
 coin(t){[0,.07,.13].forEach((dt,i)=>{tone(2093+i*180,t+dt,{d:.25,v:.12,type:'square'});tone(3136+i*120,t+dt,{d:.18,v:.06})})},
 open(t){pluck(N(deg(4)),t,.12,mSfx,.5);pluck(N(deg(7)),t+.06,.1,mSfx,.5)}
};
let lastAt={};
function play(name,delay=0){const c=ac();if(!c||!S.sfxOn||S.sfx<=0)return;if(c.state!=='running'){try{c.resume()}catch(e){}if(c.state==='closed')return}const f=FX[name];if(!f)return;const arg=play._arg;play._arg=undefined;
 const now=performance.now();if(name!=='deal'&&name!=='don'&&lastAt[name]&&now-lastAt[name]<45)return;lastAt[name]=now;
 try{f(c.currentTime+.01+delay,arg)}catch(e){}}
/* bunyi buatan berkas lain (suarapet.js): f(ctx, keluaran efek, waktu) */
function raw(f){const c=ac();if(!c||!S.sfxOn||S.sfx<=0)return;if(c.state!=='running'){try{c.resume()}catch(e){}if(c.state==='closed')return}try{f(c,mSfx,c.currentTime+.01)}catch(e){}}
function playYaku(mine,pts){play._arg=pts>=5;play(mine?'yakuMe':'yakuOpp')}
function vib(p){if(S.vib&&navigator.vibrate)try{navigator.vibrate(p)}catch(e){}}

/* ---------- BGM: several upbeat styles, all generated (original, no samples) ---------- */
const YO=[0,2,5,7,9],IN=[0,1,5,7,8];
const sc=(S0,i,base)=>base+S0[((i%5)+5)%5]+12*Math.floor(i/5);
const pick=a=>a[Math.floor(Math.random()*a.length)];
/* instruments (all route to mBgm) */
function drum(t,f0,f1,d,v){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d*.6);o.connect(g);g.connect(mBgm);env(g,t,.003,v,d);o.start(t);o.stop(t+d+.05)}
function taiko(t,big=1){drum(t,big?110:150,big?48:70,big?.32:.16,big?.9:.45);noise(t,{f:big?240:420,q:.8,d:.06,v:big?.35:.2,type:'lowpass',out:mBgm})}
function kick(t,v=.8){drum(t,150,45,.22,v)}
function snare(t,v=.25){noise(t,{f:1800,q:.6,d:.14,v,out:mBgm});drum(t,220,160,.08,v*.6)}
function hat(t,v=.07,open=0){noise(t,{f:8000,q:.8,d:open?.12:.03,v,type:'highpass',out:mBgm})}
function clack(t,v=.18){noise(t,{f:3200,q:9,d:.035,v,out:mBgm});tone(1650,t,{type:'square',d:.025,v:v*.25,out:mBgm})}
function shami(f,t,v=.22,d=.22){const o=ctx.createOscillator(),lp=ctx.createBiquadFilter(),g=ctx.createGain();o.type='sawtooth';o.frequency.value=f;lp.type='lowpass';lp.frequency.setValueAtTime(f*6,t);lp.frequency.exponentialRampToValueAtTime(f*1.2,t+.18);lp.Q.value=4;o.connect(lp);lp.connect(g);g.connect(mBgm);env(g,t,.002,v,d);o.start(t);o.stop(t+d+.05)}
function flute(f,t,len,v=.07){const o=ctx.createOscillator(),vb=ctx.createOscillator(),vg=ctx.createGain(),g=ctx.createGain(),lp=ctx.createBiquadFilter();
 o.type='triangle';o.frequency.value=f;vb.frequency.value=5.5;vg.gain.value=f*.006;vb.connect(vg);vg.connect(o.frequency);lp.type='lowpass';lp.frequency.value=f*3;o.connect(lp);lp.connect(g);g.connect(mBgm);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.04);g.gain.setValueAtTime(v,t+len*.7);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.start(t);vb.start(t);o.stop(t+len+.05);vb.stop(t+len+.05)}
function sq(f,t,d,v=.08,type='square'){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=f;o.connect(g);g.connect(mBgm);g.gain.setValueAtTime(v,t);g.gain.setValueAtTime(v,t+d*.85);g.gain.linearRampToValueAtTime(0,t+d);o.start(t);o.stop(t+d+.02)}
function synthBass(f,t,d,v=.22){const o=ctx.createOscillator(),lp=ctx.createBiquadFilter(),g=ctx.createGain();o.type='sawtooth';o.frequency.value=f;lp.type='lowpass';lp.Q.value=8;lp.frequency.setValueAtTime(f*8,t);lp.frequency.exponentialRampToValueAtTime(f*1.5,t+d);o.connect(lp);lp.connect(g);g.connect(mBgm);env(g,t,.004,v,d);o.start(t);o.stop(t+d+.05)}


/* sustained lead (flute / synth-lead hybrid) with vibrato and breath */
function lead(f,t,len,v=.09,bright=1){const o1=ctx.createOscillator(),o2=ctx.createOscillator(),vb=ctx.createOscillator(),vg=ctx.createGain(),lp=ctx.createBiquadFilter(),g=ctx.createGain();
 o1.type='sawtooth';o2.type='triangle';o1.frequency.value=f;o2.frequency.value=f;o1.detune.value=-7;o2.detune.value=5;vb.frequency.value=5.2;vg.gain.value=0;vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(f*.008,t+Math.min(len,.5));
 vb.connect(vg);vg.connect(o1.frequency);vg.connect(o2.frequency);lp.type='lowpass';lp.frequency.value=f*2.2*bright;lp.Q.value=1;
 const m=ctx.createGain();m.gain.value=.35;o1.connect(m);m.connect(lp);o2.connect(lp);lp.connect(g);g.connect(mBgm);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.03);g.gain.setValueAtTime(v,t+Math.max(.05,len-.06));g.gain.exponentialRampToValueAtTime(.0001,t+len+.08);
 [o1,o2,vb].forEach(o=>{o.start(t);o.stop(t+len+.12)});noise(t,{f:f*2,q:2,d:.08,v:v*.4,out:mBgm})}
function ebass(f,t,d,v=.3){const o=ctx.createOscillator(),o2=ctx.createOscillator(),lp=ctx.createBiquadFilter(),g=ctx.createGain();o.type='sawtooth';o2.type='sine';o.frequency.value=f;o2.frequency.value=f;
 lp.type='lowpass';lp.Q.value=3;lp.frequency.setValueAtTime(f*10,t);lp.frequency.exponentialRampToValueAtTime(f*2.5,t+.12);const m=ctx.createGain();m.gain.value=.5;o.connect(m);m.connect(lp);o2.connect(lp);lp.connect(g);g.connect(mBgm);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(v*.5,t+d*.6);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.start(t);o2.start(t);o.stop(t+d+.05);o2.stop(t+d+.05)}
function pad(fs,t,len,v=.035,cut=1400){const g=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=cut;lp.connect(g);g.connect(mBgm);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.25);g.gain.setValueAtTime(v,t+len-.3);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 fs.forEach((f,k)=>[-6,6].forEach(dt=>{const o=ctx.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dt+k;o.connect(lp);o.start(t);o.stop(t+len+.05)}))}
/* phrase of sustained notes: [startStep,lenSteps,degree] over 16 steps */
function longPhrase(lo,hi,end){const ev=[];let st=0,d=lo+Math.floor(Math.random()*(hi-lo));
 while(st<16){const len=pick(end?[2,2,4]:[1,1,2,2,3,4]);d+=pick([-2,-1,-1,1,1,2,3,-3]);d=Math.max(lo,Math.min(hi,d));if(Math.random()<.07&&st>0){st+=1;continue}ev.push([st,Math.min(len,16-st),d]);st+=len}
 return ev}
const MIN=[0,2,3,5,7,8,10];const mi=(i,base)=>base+MIN[((i%7)+7)%7]+12*Math.floor(i/7);
const MAJP=[0,2,4,7,9];

/* melody phrase maker: 8-step motifs arranged A B A C, re-rolled every 8 bars */
function motifs(n,lo,hi){const out=[];for(let k=0;k<n;k++){let d=lo+Math.floor(Math.random()*(hi-lo));const m=[];for(let i=0;i<8;i++){if(i>0&&Math.random()<.28){m.push(null);continue}d+=pick([-2,-1,-1,0,1,1,2]);d=Math.max(lo,Math.min(hi,d));m.push(d)}out.push(m)}return out}
function form8(lo,hi,end){const[A,B,C]=motifs(3,lo,hi);const v=m=>m.map((x,i)=>x!==null&&i>4&&Math.random()<.4?x+pick([-1,1,2]):x);return[A,B,A,v(C),A,B,v(A),end]}

const STYLES={

 /* 5 — Groove: bouncy octave bass + singing lead over Dm–C–B♭–A (inspired by the user's reference 1) */
 groove:{name:'Groove',gain:1.1,bpm:136,init(){this.ph=[longPhrase(4,11),longPhrase(5,12),longPhrase(4,11),longPhrase(2,9,1)]},
  step(i,fb,t,E){if(fb===0&&i===0&&this.bar>0)this.init();const R=[0,6,5,4,0,6,5,4][fb],root=mi(R,38),pi=Math.floor(fb/2)%4,half=(fb%2)*8;
   if(i===0)pad([mi(R,50),mi(R+2,50),mi(R+4,50)].map(N),t,E*8,.05,1800);
   const bp=[[0,0],[3,0],[4,7],[6,4],[7,0]];const b=bp.find(x=>x[0]===i);if(b){const nx=bp.find(x=>x[0]>i);ebass(N(root+(b[1]===7?12:b[1]===4?7:0)),t,E*((nx?nx[0]:8)-i)*.95,i===0?.32:.25)}
   if(i%2)hat(t,.045);if(i===2||i===6)noise(t,{f:2600,q:3,d:.05,v:.09,out:mBgm});if(i===0)kick(t,.45);if(i===5&&Math.random()<.5)kick(t,.3);
   for(const[st,len,d]of this.ph[pi])if(st===half+i)lead(N(mi(d,62+12)),t,E*len*1.02,.075)}},
 /* 6 — Taiko Drive: big taiko groove, ka clicks, sustained drone & breathy lead (inspired by reference 2) */
 taikod:{name:'Taiko Drive',gain:1.05,bpm:160,init(){this.ph=[longPhrase(3,9),longPhrase(4,10),longPhrase(3,9),longPhrase(1,7,1)]},
  step(i,fb,t,E){if(fb===0&&i===0&&this.bar>0)this.init();const RT=[2,2,4,4,2,2,4,7][fb],pi=Math.floor(fb/2)%4,half=(fb%2)*8;
   if(i===0&&fb%2===0){const r=N(33+RT);pad([r*2,r*3,r*4],t,E*16,.045,1100);const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.value=r;o.connect(g);g.connect(mBgm);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.22,t+.05);g.gain.setValueAtTime(.22,t+E*15.5);g.gain.exponentialRampToValueAtTime(.0001,t+E*16);o.start(t);o.stop(t+E*16+.05)}
   if(i===0||i===5)taiko(t,1);if(i===3||i===7)taiko(t,0);if(fb%4===3&&i>=4){taiko(t,0);taiko(t+E/2,0)}
   if(i===2||i===6)clack(t,.2);if(i%2)hat(t,.04);
   for(const[st,len,d]of this.ph[pi])if(st===half+i){const f=N(sc(MAJP,d,57+12));lead(f,t,E*len,.075,.8)}}},
 /* 1 — Matsuri: festival taiko, clackers, shamisen bass, bright yo-scale melody */
 matsuriSynth:{name:'Matsuri (synth)',bpm:112,gain:1.3,init(){this.f=form8(2,9,[0,null,2,4,5,null,4,null])},
  step(i,fb,t,E){const sw=i%2?E*.08:0,fill=fb===7;if(fb===0&&i===0&&this.bar>0)this.init();
   if(i===0||i===4)taiko(t,1);if(i===3&&!fill)taiko(t+sw,0);if(i===6&&Math.random()<.5)taiko(t,0);if(fill&&i>=4){taiko(t,0);taiko(t+E/2,0)}
   if(i%2)clack(t+sw,i===7?.22:.16);hat(t+sw,i%2?.05:.03);
   const r=[0,0,3,4,0,0,3,4][fb];if(i%2===0)shami(N(sc(YO,i===2||i===6?r+2:r,38)),t,i===0?.26:.18);
   const m=this.f[fb][i];if(m!=null){const f=N(sc(YO,m,62));pluck(f,t+sw,i%4===0?.2:.15,mBgm,.5);if(this.f[fb][i+1]==null)flute(f*2,t+sw,E*1.8,.045)}}},
 /* 2 — Neo Edo: modern dance beat, four-on-the-floor, synth bass, koto arpeggios */
 neoedo:{name:'Neo Edo',bpm:124,gain:1.1,init(){this.f=form8(4,11,[7,null,5,4,2,null,0,null])},
  step(i,fb,t,E){if(fb===0&&i===0&&this.bar>0)this.init();
   if(i%2===0)kick(t,.75);if(i===2||i===6)snare(t,.2);hat(t+E/2*(i%2?0:0),i%2?.08:.04,i%2);
   const R=[0,0,3,2,0,0,4,3][fb];if(i%2===1||i===0)synthBass(N(sc(YO,R+(i===5?2:0),38)),t,E*.9,.2);
   const arp=[0,2,4,7][i%4];pluck(N(sc(YO,R+arp,62)),t,.07,mBgm,.35);
   const m=this.f[fb][i];if(m!=null)pluck(N(sc(YO,m,62+12)),t,.15,mBgm,.6)}},
 /* 3 — Arcade: chiptune, square-wave lead, triangle bass, noise drums */
 arcade:{name:'Arcade',bpm:140,gain:.45,init(){this.f=form8(3,11,[4,4,5,7,null,9,null,null])},
  step(i,fb,t,E){if(fb===0&&i===0&&this.bar>0)this.init();
   if(i===0||i===4)noise(t,{f:180,q:.7,d:.09,v:.45,type:'lowpass',out:mBgm});if(i===2||i===6)noise(t,{f:2500,q:.4,d:.08,v:.22,out:mBgm});if(i%2)noise(t,{f:9000,q:1,d:.02,v:.05,type:'highpass',out:mBgm});
   const R=[0,0,3,4,0,0,2,4][fb];sq(N(sc(YO,i%2?R+5:R,38)),t,E*.9,.16,'triangle');
   const m=this.f[fb][i];if(m!=null){sq(N(sc(YO,m,62+12)),t,E*.85,.05);sq(N(sc(YO,m,62+12))*1.004,t,E*.85,.025)}}},
 /* 4 — Dojo Battle: tense "in" scale, driving 16th taiko, shamisen riffs */
 battle:{name:'Dojo Battle',bpm:128,gain:1.05,init(){this.f=form8(0,8,[0,null,1,null,0,-1,0,null])},
  step(i,fb,t,E){if(fb===0&&i===0&&this.bar>0)this.init();
   taiko(t,i%4===0?1:0);if(i%2===1)taiko(t+E/2,0);if(fb%4===3&&i>=6){taiko(t+E/4,0);taiko(t+E*.75,0)}
   if(i===2||i===6)clack(t,.2);
   const R=[0,0,0,1,0,0,3,4][fb];shami(N(sc(IN,i%4===3?R+2:R,38)),t,i%4===0?.28:.16,.15);
   const m=this.f[fb][i];if(m!=null){shami(N(sc(IN,m,62)),t,.17,.3);if(i%4===0)flute(N(sc(IN,m,74)),t,E*1.6,.04)}}}
};
let style=null;
/* BGM: PeriTune (peritune.com), CC BY 4.0 / PeriTune terms. Paid-store game => files must not be directly downloadable:
 bgm/*.bin = AES-GCM(iv[12]+data) of a 128k mp3, decrypted in memory only. Each track plays in full (Zaenal: no cut loops), then the next one */
const FILES={hanagoyomi:{name:'Hanagoyomi',src:'bgm/hanagoyomi-full.bin',gain:1.45},
 sakuya2:{name:'Sakuya2',src:'bgm/sakuya2-full.bin',gain:1.45},
 hanabi:{name:'Hanabi',src:'bgm/hanabi-full.bin',gain:1.3}};/* Hanabi = lagu Suno milik Zaenal (bukan PeriTune), -9 LUFS */
/* Yatta (lagu Suno milik Zaenal): BGM tegang, main sejak Koi-Koi pertama di ronde sampai ronde selesai (loop kalau ronde masih lama) */
const YATTA={name:'Yatta',src:'bgm/yatta-full.bin',gain:1.8,koi:1/* 25 dtk awalnya lebih pelan dari bagian tengah lagu lain, jadi gain dinaikkan */};let koiMode=false;
const BK=['PllQ==','C2uODZ','jHs/KQ','8DrZoY'];let bkey=null;
function bgmKey(){return bkey||(bkey=crypto.subtle.importKey('raw',Uint8Array.from(atob(BK.slice().reverse().join('')),c=>c.charCodeAt(0)),'AES-GCM',false,['decrypt']))}
async function unlockBgm(ab){const b=new Uint8Array(ab);return crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},await bgmKey(),b.slice(12))}
/* random playlist: pick a track (not the same as last time), play it twice through, then crossfade to another */
/* firstKey: track that must open this match (Kaisar duel = Hanabi); kept until it really starts, then random as usual */
let lastPick=null,nextTimer=0,firstKey=null;
function pickFile(){const ks=firstKey?[firstKey]:Object.keys(FILES).filter(k=>k!==lastPick);const ks2=ks.length?ks:Object.keys(FILES),k=ks2[Math.floor(Math.random()*ks2.length)];lastPick=k;try{sessionStorage.setItem('hpo-bgm-last',k)}catch(e){}return FILES[k]}
try{lastPick=sessionStorage.getItem('hpo-bgm-last')}catch(e){}
let fileSrc=null;const fileBufs={};
function loadFile(F){if(fileBufs[F.src])return fileBufs[F.src];
 return fileBufs[F.src]=fetch(F.src).then(r=>{if(!r.ok)throw new Error('bgm');return r.arrayBuffer()}).then(unlockBgm).then(ab=>new Promise((res,rej)=>{const p=ctx.decodeAudioData(ab,res,rej);if(p&&p.then)p.then(res,rej)})).catch(e=>{delete fileBufs[F.src];throw e})}
function startFile(F,xfade,fi=1.2){if(fileSrc&&!xfade)return;loadFile(F).then(buf=>{if(!ctx||!bgmOn||!S.bgmOn||gapT||(fileSrc&&!xfade)||!!F.koi!==koiMode||(fileSrc&&fileSrc.F===F)||(firstKey&&!F.koi&&F!==FILES[firstKey]))return;if(!F.koi)firstKey=null;if(xfade)stopFile(2.5);
 const src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=buf;src.loop=true;/* whole song repeats if only one track / timer is late */
 const t=ctx.currentTime;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(F.gain||1,t+fi);src.connect(g);g.connect(mBgm);src.start(t,0);fileSrc={src,g,F};/* a decoded track is ~40MB: keep only the one playing */for(const k in fileBufs)if(k!==F.src)setTimeout(()=>{if(!fileSrc||fileSrc.F.src!==k)delete fileBufs[k]},4000);clearTimeout(nextTimer);if(!F.koi&&S.bgmStyle==='random'&&Object.keys(FILES).length>1)nextTimer=setTimeout(()=>{if(bgmOn&&S.bgmOn&&ctx&&ctx.state==='running')startFile(pickFile(),true)},Math.max(5,buf.duration-.8)*1000)}).catch(()=>{if(firstKey&&F===FILES[firstKey]){firstKey=null;if(bgmOn&&S.bgmOn&&!fileSrc)startLoop()}})}
/* smooth=true: even S-curve down to silence (song change); otherwise a quick drop */
function stopFile(fd=.6,smooth){clearTimeout(nextTimer);if(!fileSrc)return;const{src,g}=fileSrc;fileSrc=null;try{const t=ctx.currentTime;const v=g.gain.value||1;g.gain.cancelScheduledValues(t);if(smooth)g.gain.setValueCurveAtTime(Float32Array.from({length:65},(_,i)=>v*(1+Math.cos(Math.PI*i/64))/2),t,fd);else{g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+fd)}src.stop(t+fd+.1)}catch(e){}}
let gapT=0;/* song change running (fade + short silence): nothing may start until it ends */
function startLoop(fi){if(!ctx||ctx.state!=='running'||gapT)return;if(koiMode){clearInterval(bgmTimer);bgmTimer=0;if(!fileSrc||!fileSrc.F.koi)startFile(YATTA,true,fi);return}const rnd=S.bgmStyle==='random'||(!FILES[S.bgmStyle]&&!STYLES[S.bgmStyle]);const F=rnd?null:FILES[S.bgmStyle];if(rnd||F){if(fileSrc&&F&&fileSrc.F!==F)stopFile();if(!fileSrc)startFile(F||pickFile(),false,fi);return}stopFile();if(bgmTimer)return;style=STYLES[S.bgmStyle];nextT=ctx.currentTime+.15;step=0;style.bar=0;style.init();bgmTimer=setInterval(sched,100)}
function stopLoop(){clearTimeout(gapT);gapT=0;clearInterval(bgmTimer);bgmTimer=0;stopFile()}
function fill(until){const E=60/style.bpm/2;while(nextT<until){const i=step%8,bar=Math.floor(step/8);style.bar=bar;style.step(i,bar%8,nextT,E);nextT+=E;step++}}
function sched(){if(!ctx||!bgmOn||!S.bgmOn||S.bgm<=0){stopLoop();return}if(style!==STYLES[S.bgmStyle]){stopLoop();startLoop();return}fill(ctx.currentTime+.5)}
/* Koi-Koi BGM: on = Yatta for the rest of the round, off = round over, back to a normal track.
   Both ways like an ordinary song change (Zaenal): old song fades 2 s, .5 s of silence, new song from its start */
function koiBgm(on){on=!!on;if(on===koiMode)return;koiMode=on;if(!bgmOn||!S.bgmOn||S.bgm<=0||!ctx||ctx.state!=='running')return;
 if(on)loadFile(YATTA).catch(()=>{});/* ready before the silence ends */
 if(gapT)return;/* already between songs: startLoop picks the right one when the gap ends */
 if(!fileSrc&&!bgmTimer)return startLoop();
 clearInterval(bgmTimer);bgmTimer=0;stopFile(2,true);gapT=setTimeout(()=>{gapT=0;if(bgmOn&&S.bgmOn&&S.bgm>0)startLoop(.05)},2500)}
function bgmFirst(k){firstKey=k&&FILES[k]&&S.bgmStyle==='random'?k:null;if(!firstKey||!fileSrc||fileSrc.F.koi)return;
 if(fileSrc.F===FILES[firstKey])firstKey=null;else if(bgmOn&&S.bgmOn)startFile(pickFile(),true)}
function bgm(on){bgmOn=!!on;if(!bgmOn)koiMode=false;if(bgmOn){ac();if(ctx&&ctx.state==='running')startLoop()}else stopLoop()}
/* offline render (for previews): returns an AudioBuffer of `sec` seconds of the given style */
async function renderFx(seq,sec=6){const O=new OfflineAudioContext(2,44100*sec,44100);const keep=[ctx,mBgm,mSfx,noiseBuf];
 ctx=O;const c=O.createDynamicsCompressor();c.threshold.value=-14;c.connect(O.destination);mSfx=O.createGain();mSfx.gain.value=.6;mSfx.connect(c);mBgm=mSfx;
 noiseBuf=O.createBuffer(1,O.sampleRate*.5,O.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 for(const[t,n,a]of seq)FX[n](t,a);[ctx,mBgm,mSfx,noiseBuf]=keep;return O.startRendering()}
async function render(name,sec=25){const O=new OfflineAudioContext(2,44100*sec,44100);const keep=[ctx,mBgm,mSfx,noiseBuf,nextT,step,style];
 ctx=O;const c=O.createDynamicsCompressor();c.threshold.value=-14;c.connect(O.destination);mBgm=O.createGain();mBgm.gain.value=.5;mBgm.connect(c);mSfx=mBgm;
 noiseBuf=O.createBuffer(1,O.sampleRate*.5,O.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 style=STYLES[name];style.bar=0;style.init();nextT=.05;step=0;fill(sec-.3);
 const fo=O.createGain();/* fade out */mBgm.gain.setValueAtTime(.5,sec-1.5);mBgm.gain.linearRampToValueAtTime(0,sec-.1);
 [ctx,mBgm,mSfx,noiseBuf,nextT,step,style]=keep;return O.startRendering()}
/* ---------- shared settings panel ---------- */
const SPCSS='.sp-h{margin:12px 0 0;font-size:14px;line-height:1.3;opacity:.7}\n.sp-cr small{opacity:.7;font-size:12px;line-height:1.4}.sp-cr a{color:inherit}\n.sp{display:flex;flex-direction:column;gap:4px}\n.sp-row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #1c141014}\n.sp-row:last-child{border-bottom:0}\n.sp-row label,.sp-row>span{flex:1;min-width:0}\n.sp-row b{display:block;font-size:16px}.sp-row small{display:block;font-size:13px;opacity:.7;line-height:1.3}\n.sp-row input[type=range]{flex:0 1 150px;min-width:90px;accent-color:#b3262b;height:28px}\n.sp-row output{width:30px;text-align:right;font-variant-numeric:tabular-nums;font-size:14px;opacity:.8}\n.sp-mute{flex:none;width:38px;height:38px;border-radius:50%;border:1.5px solid #1c141030;background:none;font-size:17px;cursor:pointer;color:inherit}\n.sp-mute.off{opacity:.55}\n.sp-seg{display:flex;gap:6px}.sp-seg button{min-height:38px;padding:0 14px;border-radius:10px;border:2px solid #1c141026;background:none;color:inherit;font:inherit;font-weight:700;cursor:pointer}\n.sp-seg button.on{background:#b3262b;border-color:#b3262b;color:#fff}\n.sp-tg{flex:none;position:relative;width:50px;height:30px;border-radius:15px;border:0;background:#1c141033;cursor:pointer;transition:background .2s}\n.sp-tg i{position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0004;transition:left .2s}\n.sp-tg.on{background:#22a35a}.sp-tg.on i{left:23px}\n@media (prefers-color-scheme:dark){.sp-row{border-color:#ffffff1a}.sp-mute,.sp-seg button{border-color:#ffffff33}.sp-tg{background:#ffffff33}}\n';
function panel(root,{lang=true,dark=false}={}){const doc=root.ownerDocument;if(!doc.getElementById('spcss')){const st=doc.createElement('style');st.id='spcss';st.textContent=SPCSS;doc.head.appendChild(st)}const L=(window.top&&window.top.HPO_I18N)||window.HPO_I18N;
 const draw=()=>{const s=S,cur=(L&&L.get&&L.get())||'id';
  root.innerHTML=`<div class="sp">
  <div class="sp-g"><h3 class="sp-h">Suara</h3>
  <div class="sp-row"><label for="spSfx"><b>SFX</b><small>Efek suara</small></label><button class="sp-mute${s.sfxOn?'':' off'}" data-s="sfxOn" aria-label="Bisukan SFX">${s.sfxOn?'🔊':'🔇'}</button><input id="spSfx" type="range" min="0" max="100" value="${Math.round(s.sfx*100)}" data-r="sfx"><output>${Math.round(s.sfx*100)}</output></div>
  <div class="sp-row"><label for="spBgm"><b>BGM</b><small>Musik latar</small></label><button class="sp-mute${s.bgmOn?'':' off'}" data-s="bgmOn" aria-label="Bisukan BGM">${s.bgmOn?'🔊':'🔇'}</button><input id="spBgm" type="range" min="0" max="100" value="${Math.round(s.bgm*100)}" data-r="bgm"><output>${Math.round(s.bgm*100)}</output></div>
  <div class="sp-row sp-cr"><small>${cur==='en'?'Music':'Musik'}: PeriTune (<a href="https://peritune.com/" target="_blank" rel="noopener">peritune.com</a>): Hanagoyomi, Sakuya2</small></div>
  </div><div class="sp-g"><h3 class="sp-h">Saat duel</h3>
  <div class="sp-row"><span><b>Kecepatan animasi</b></span><div class="sp-seg"><button data-sp="normal" class="${s.speed!=='fast'?'on':''}">Normal</button><button data-sp="fast" class="${s.speed==='fast'?'on':''}">Cepat</button></div></div>
  <div class="sp-row"><span><b>Getar</b><small>Saat yaku & menang (Android)</small></span><button class="sp-tg${s.vib?' on':''}" data-t="vib" role="switch" aria-checked="${s.vib}"><i></i></button></div>
  <div class="sp-row"><span><b>Bantuan pasangan</b><small>Kedipan kuning pada kartu yang punya pasangan</small></span><button class="sp-tg${s.hint?' on':''}" data-t="hint" role="switch" aria-checked="${s.hint}"><i></i></button></div>
  <div class="sp-row"><span><b>Kotak “Taruh di sini”</b><small>Muncul di meja saat kartu pilihanmu tidak punya pasangan. Kalau mati, ketuk kartu dua kali</small></span><button class="sp-tg${s.place?' on':''}" data-t="place" role="switch" aria-checked="${s.place}"><i></i></button></div>
  <div class="sp-row"><span><b>Adegan 3D</b><small>Saat yaku membuat lawan atau kamu bangkrut</small></span><button class="sp-tg${s.y3d!==false?' on':''}" data-t="y3d" role="switch" aria-checked="${s.y3d!==false}"><i></i></button></div>
  <div class="sp-row"><span><b>Pet di meja</b><small>Hewan kecil yang menemanimu saat duel</small></span><button class="sp-tg${s.pet!==false?' on':''}" data-t="pet" role="switch" aria-checked="${s.pet!==false}"><i></i></button></div>
  <div class="sp-row"><span><b>Bisukan chat lawan</b><small>Emote, pesan & voice note di duel online</small></span><button class="sp-tg${s.chatOff?' on':''}" data-t="chatOff" role="switch" aria-checked="${!!s.chatOff}"><i></i></button></div>
  </div>${lang?`<div class="sp-row"><span><b>Bahasa</b></span><div class="sp-seg"><button data-lg="id" class="${cur==='id'?'on':''}">ID</button><button data-lg="en" class="${cur==='en'?'on':''}">EN</button></div></div>`:''}
  </div>`;
  root.querySelectorAll('input[type=range]').forEach(r=>{r.oninput=()=>{r.nextElementSibling.textContent=r.value;const k=r.dataset.r,p={[k]:r.value/100};if(r.value>0)p[k+'On']=true;SET.set(p,true);const m=r.previousElementSibling;m.classList.toggle('off',!S[k+'On']);m.textContent=S[k+'On']?'🔊':'🔇'};r.onchange=()=>{if(r.dataset.r==='sfx')play('place')}})};
 root.onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.s){SET.set({[b.dataset.s]:!S[b.dataset.s]});play('tap');draw()}
  else if(b.dataset.sp){SET.set({speed:b.dataset.sp});play('tap');draw()}
  else if(b.dataset.t){SET.set({[b.dataset.t]:!S[b.dataset.t]});play('tap');if(b.dataset.t==='vib'&&S.vib)vib(30);draw()}
  else if(b.dataset.lg){[window.top&&window.top.HPO_I18N,window.HPO_I18N].forEach(x=>{try{x&&x.set(b.dataset.lg)}catch(err){}});play('tap');setTimeout(draw,30)}};
 draw();return draw}

window.HPO_SET=SET;window.HPO_SND={raw,running:()=>!!ctx&&ctx.state==='running',play,playArg:(n,a)=>{play._arg=a;play(n)},playYaku,vib,bgm,first:bgmFirst,koi:koiBgm,unlock,panel,render,renderFx,styles:()=>Object.entries({...FILES,...STYLES}).map(([k,v])=>[k,v.name])};
})();
