/* Hanafuda Play — pet di duel kartu: jurus khas saat yaku jadi, terpental saat lawan dapat yaku, pose menang, KO saat kalah duel.
   Gerakannya dari Hanafuda Fight (tarungpet.js: MOV, TMB), diperkecil supaya tidak menutupi kartu: efek digambar di satu kanvas
   di BELAKANG kartu tangan, tingginya dibatasi range().fx = [px ke atas, px ke bawah] dari kaki pet.
   Dipakai pet3d.js (A.react / A.mood) kalau pemakainya memberi o.jurus. Satuan: K px = 1 unit; koordinat efek = unit dari kaki pet, y ke atas. */
(function(){
if(window.HPO_PETJ)return;
const TAU=6.283,w0=Math.sin,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,u)=>a+(b-a)*u,R=(a,b)=>a+Math.random()*(b-a),out=u=>1-Math.pow(1-cl(u),2.2);
const leap={fl:-1.6,fr:-1.35,bl:1.2,br:1,tl:1},ball={nd:.75,fl:-1.5,fr:-1.5,bl:-1.3,br:-1.3,tl:-1};
/* loncat berbobot & terbang condong: sama dengan tarungpet.js v343–v346 (Zaenal 31 Des 23.18, 23.34) */
const hls=x=>x<=0?0:x>=1?1:x*x*(3-2*x),lrp=(a,b,k)=>a+(b-a)*k;
function loncat(u,h,z){if(u<.24){const k=hls(u/.2);return{jk:k,nd:.22*k,up:-.12*k,tl:-.35*k}}
 if(u<.3){const k=(u-.24)/.06;return{jk:1-1.15*k,up:lrp(-.12,.4,k),nd:lrp(.22,-.15,k),bl:.35*k,br:.35*k,tl:.2*k}}
 if(u<.66){const f=(u-.3)/.36,k=hls(f);return{oy:h*4*f*(1-f),up:lrp(.4,-.3,k),fl:lrp(-1.1,-.35,k),fr:lrp(-.85,-.25,k),bl:lrp(.95,-.35,k),br:lrp(.75,-.2,k),nd:lrp(-.15,.05,k),tl:lrp(-.1,.8,k),...(z?z(f):{})}}
 if(u<.86){const f=(u-.66)/.2,k=Math.sin(Math.min(1,f*1.15)*3.1416);return{jk:.95*Math.max(0,k),up:-.3*(1-hls(f*2.2)),nd:.16*Math.max(0,k),tl:.8*(1-f)}}return{}}
const luncur=(vy,d)=>{const k=hls((1-Math.max(-1,Math.min(1,vy/9)))/2),up=-d*lrp(d>1?.72:.45,1.12,k);return{wg:1,up,nd:up*.72,mg:1}};
/* warna tiap pet */
const W={putih:['#9fe4ff','#4aa8ea','#e9fbff'],oranye:['#ffb45a','#f0641e','#fff0c8'],tanuki:['#cfe77c','#6f9f28','#f8ffe0'],kucing:['#ffb3d2','#ea5590','#fff0f6'],parrot:['#83f0dc','#18a392','#e6fffa'],naga:['#93d2ff','#2f70d4','#eef8ff'],homura:['#ffb27c','#e0322a','#fff0d0'],mikazuki:['#cbc6ff','#6d64cc','#f7f4ff'],kaede:['#ffb560','#d8501f','#fff0d8'],chitose:['#ffc9cd','#d23c48','#ffffff'],shigure:['#a4e2ff','#3a8cc0','#effaff'],shion:['#dcc0ff','#9355d8','#faf2ff'],koki:['#ffe28e','#d3951a','#fffbe6'],mamori:['#a6e4dc','#35898f','#f0fffc']};
/* u 0–1 = siap-siap, 1–2,6 = jurus. Titik sama dengan MOV.jur di tarungpet.js */
const J=(a,b)=>u=>u<1?a(u,w0):b(u,w0);
const JUR={
 putih:u=>u<.8?loncat(u/.8*.86,1.15,f=>({spin:hls(f)*TAU,tl:.7})):{up:.5*cl((u-.8)*6),nd:-1*cl((u-.8)*6),tl:.4,tw:.3*w0(u*5)},
 oranye:J((u,w)=>({up:.9+.25*w(u*16),fl:-.6-.9*w(u*16),fr:-.6+.9*w(u*16),nd:-.7,jk:.35+.35*w(u*25)}),u=>u<2.4?{...ball,r:(u-1)*TAU*3,sq:.92}:{up:.4,fl:-1,fr:-1}),
 tanuki:J(u=>({up:1.2*u,sq:1+.12*u}),()=>({sit:1,dr:1,oy:.04})),
 kucing:J((u,w)=>({up:-.35*Math.min(1,u*2),sq:.8,tl:1,tw:w(u*30)*.7,ox:-.3*u}),(u,w)=>({up:.8,fl:-1.2-.9*w(u*46),fr:-1.2+.9*w(u*46),ox:.15,spin:.3*w(u*46)})),
 parrot:J(u=>({wg:1,oy:Math.min(1,u*1.5)*1.1,up:.2-.5*u,nd:-.3,mg:1,spin:hls(u)*TAU}),(u,w)=>({wg:.75+.25*w(u*40),mg:1,oy:.8,up:-.55,nd:-.2})),
 naga:J(u=>({up:1.1*u,nd:-.9*u,sq:1+.14*u,oy:.3*u}),(u,w)=>({up:-.1,nd:-.2+.05*w(u*50),fl:-.6,fr:-.6,oy:.12,ox:-.1})),
 homura:J(u=>({wg:1,oy:1.2*Math.min(1,u*1.5),spin:hls(u)*TAU,up:.2}),(u,w)=>({wg:1,up:-.6+.1*w(u*20),oy:.7,nd:.2})),
 mikazuki:J((u,w)=>({up:1.15*Math.min(1,u*2),fl:-2.6,fr:-2.6,nd:-.6,jk:.4*Math.max(0,w(u*12))}),u=>u<1.5?{up:1.1,fl:-2.6,fr:-2.6,nd:-.5}:{up:-.2,fl:.2,fr:.2,sq:.8}),
 kaede:J((u,w)=>({nd:.8,up:-.25,ox:-.4*u,fr:.6*w(u*24),sq:.92}),(u,w)=>u<2.3?{nd:.85,fl:-1.2*w(u*26),fr:-1.2*w(u*26+.6),bl:1.1*w(u*26),br:1.1*w(u*26+.6),oy:.15}:{up:.6,nd:-.4,fl:-1.1,fr:-.8}),
 chitose:J(u=>({wg:1,oy:Math.min(1,u*1.6)*.9,spin:u*TAU,nd:-.6,up:.3}),(u,w)=>({wg:1,oy:.8+.1*w(u*12),up:-.2,nd:-.1,spin:TAU})),
 shigure:J((u,w)=>({um:1,us:30,up:.15,nd:-.4*u,oy:.3*w(u*3)}),(u,w)=>({um:1,us:22,nd:-.4,spin:.3*w(u*8)})),
 shion:J(u=>({wg:1,oy:Math.min(1,u*1.4),mg:1,spin:hls(u)*TAU,up:-1.1*Math.min(1,u*2),nd:-.75*Math.min(1,u*2)}),(u,w)=>({wg:1,mg:1,oy:.9+.1*w(u*9),up:-1.35,nd:-.95,hz:.12*w(u*7)})),
 koki:J(u=>({up:.9*u,nd:-.7*u,oy:.7*u,fl:-1.2,fr:-1.5}),(u,w)=>({up:.95,nd:-.8,oy:.75+.06*w(u*12),fl:-1.4,fr:-1.7})),
 mamori:J((u,w)=>({sit:1,nd:.3-.2*u,sq:1-.04*w(u*18)}),(u,w)=>({nd:-.8,up:.35,sq:1.08+.03*w(u*40)}))};
/* menang: satu putaran = 1,5 detik (u 0–1), T = detik */
const WIN={
 putih:(u,T,w)=>T%4.5<3?{...loncat(u/.8,T%4.5<1.5?.75:1.05),tw:.5*w(T*9)}:{sit:1,tw:.9*w(T*11),hz:.14*w(T*3)},
 oranye:(u,T,w)=>u<.66?loncat(u/.66,1.25,f=>({...leap,up:0,r:hls(f)*TAU})):{jk:.35,up:-.12,tw:w(T*20)*.8},
 tanuki:(u,T,w)=>u<.5?{sit:1,dr:1}:{...loncat((u-.5)*2,.55),hz:.12*w(T*7)},
 kucing:(u,T,w)=>u<.62?loncat(u/.62,1.25,f=>({...leap,up:0,r:-hls(f)*TAU})):{sit:1,fr:-1.7+.45*w(T*13),nd:-.05,hz:.15,tw:.5*w(T*6)},
 parrot:(u,T,w)=>u<.66?loncat(u/.66,1.1,()=>({wg:1})):{wg:.8,up:.1,nd:-.3,hz:.2*w(T*9)},
 naga:(u,T,w)=>u<.6?{...loncat(u/.6,1),hz:.2*w(u*10.5)}:{up:.55*w((u-.6)/.4*3.14),nd:-.45*w((u-.6)/.4*3.14),tw:.6*w(T*7)},
 homura:(u,T,w)=>({wg:1,oy:.65+.15*w(T*5),up:.2,nd:-.3,hz:.12*w(T*2.5)}),
 mikazuki:(u,T,w)=>loncat(u*2%1,1.05),
 kaede:(u,T,w)=>{if(u<.5)return loncat(u*2,.7);const z=w((u-.5)*6.28);return{up:.7*z,fl:(-1.1+.3*w(T*10))*z,fr:(-1.1-.3*w(T*10))*z,nd:-.3*z}},
 chitose:(u,T,w)=>({...loncat(u,.8),wg:1,hz:.15*w(T*4)}),
 shigure:(u,T,w)=>({...loncat(u*2%1,.8),um:1,us:14}),
 shion:(u,T,w)=>u<.7?loncat(u/.7,1.05,f=>luncur(9-18*f,1.25*Math.min(1,f*5,(1-f)*4))):{wg:.3,hz:.25*w(T*9),nd:-.1},
 koki:(u,T,w)=>{if(u<.45)return loncat(u/.45,.6);const z=w((u-.45)/.55*3.14);return{up:.95*z,fl:(-1+.3*w(T*9))*z,fr:(-1.2-.3*w(T*9))*z,nd:-.5*z}},
 mamori:(u,T,w)=>{if(u<.5)return loncat(u*2,.6);const z=w((u-.5)*6.28);return{nd:-.5*z,up:.2*z,sq:1+.03*w(T*30)*z}}};
/* terpental: loncat mundur kaget, mendarat, menggeleng */
const kaget=t=>t<.5?{r:-.5*w0(t/.5*3.14),ox:-1.1*out(t/.5),oy:.95*w0(t/.5*3.14),fl:-1+.6*w0(t*34),fr:-1-.6*w0(t*34),bl:.8,br:.6,wg:1}:t<1.25?{ox:-1.1,nd:.12,hz:.3*w0((t-.5)*17)*(1.25-t)/.75,sq:t<.62?.8:1}:{ox:-1.1*(1-out((t-1.25)/.4)),oy:.12*Math.abs(w0((t-1.25)*16))};
/* KO: lutut lemas, jatuh ke samping, memantul, terkapar dengan badan, kepala, dan kaki menempel tanah (sama dengan Hanafuda Fight v343; ln = rebah, dihitung pet3d.js) */
const KN=.16,KJ=.34,ko=v=>{const u=v-KN,q=cl(u/KJ),t=u-KJ;if(u<0)return{jk:.8*(1+u/KN),nd:.5*(1+u/KN),hz:.15,ln:0};if(t<0)return{ln:1.5708*q*q,jk:.8*(1-q),nd:.3-.2*q,fl:-.7*q,fr:-.4*q,bl:.5*q,br:.3*q,kl:.1};
 const e=Math.exp(-t*6.5),y=w0(t*24)*e,d=hls(t/.45);return{ln:1.5708-.16*Math.abs(w0(t*11))*Math.exp(-t*7),oy:t<.5?.2*Math.abs(w0(t*12.6))*Math.exp(-t*8):0,sq:1+.012*w0(v*2.1),nd:.1+.35*y,fl:-.5+.5*y,fr:-.25-.6*y,bl:.42-.5*y,br:.18+.55*y,kl:.12+.38*d,tl:-.45*d}};
const SUARA={putih:'kon',oranye:'kon',tanuki:'pon',kucing:'nya',parrot:'kwa',naga:'ryu',homura:'hoo',mikazuki:'usa',kaede:'sika',chitose:'tsuru',shigure:'kero',koki:'kirin',mamori:'koma',shion:'momo'};
const MB=new Image();
/* ---------- efek. e: {X,K,T (detik),dir,far (unit ke depan yang masih di layar),kiri,kanan (unit),lantai(x),c,add,A} ; q = 0–1 selama jurus ---------- */
const petal=(X,x,y,s,a,c,q=1)=>{X.save();X.translate(x,y);X.rotate(a);X.scale(1,q);X.fillStyle=c;X.beginPath();X.moveTo(0,-s);X.quadraticCurveTo(s,-s*.2,s*.25,s);X.lineTo(0,s*.7);X.lineTo(-s*.25,s);X.quadraticCurveTo(-s,-s*.2,0,-s);X.fill();X.restore()};
const pilar=(e,x,u,c)=>{if(u<=0||u>=1)return;const{X,K}=e,w=K*1.05*(u<.25?u*4:1-Math.max(0,u-.7)*3.3),g=X.createLinearGradient(x*K-w,0,x*K+w,0),y=-e.lantai(x)*K;g.addColorStop(0,c[1]+'00');g.addColorStop(.28,c[0]+'bb');g.addColorStop(.5,'#fffef4');g.addColorStop(.72,c[0]+'bb');g.addColorStop(1,c[1]+'00');X.save();X.globalCompositeOperation='lighter';X.fillStyle=g;X.fillRect(x*K-w,y-K*9,w*2,K*9);X.beginPath();X.ellipse(x*K,y,w,w*.2,0,0,3.1416);X.fill();X.restore();if(Math.random()<.5)e.add('spark',{x:x+R(-.6,.6),y:e.lantai(x)+R(0,1),vy:R(3,7),l:.35,c:c[0]})};
const api=(e,x,u,h0=3.4)=>{if(u<=0||u>=1)return;const{X,K,T}=e,h=K*h0*w0(Math.min(1,u*1.25)*2.7+.1),y=-e.lantai(x)*K,g=x*K;X.save();X.globalCompositeOperation='lighter';[[.8,'#e5301c99',1],[.55,'#ff8a1fbb',.82],[.28,'#fff0a8',.6]].forEach(([w,f,t],n)=>{X.fillStyle=f;X.beginPath();X.moveTo(g-K*w*.8,y);for(let i=1;i<=7;i++){const k=i/7;X.lineTo(g-K*w*(1-k*k)+w0(i*1.9-T*30+n)*K*.12,y-h*t*k)}for(let i=6;i>=0;i--){const k=i/7;X.lineTo(g+K*w*(1-k*k)+w0(i*2.3-T*27+n)*K*.12,y-h*t*k)}X.fill()});X.restore();if(Math.random()<.5)e.add('spark',{x:x+R(-.5,.5),y:e.lantai(x)+R(.3,2),vx:R(-1,1),vy:R(3,6),l:.4,c:Math.random()<.5?'#ffd45e':'#ff6a2c'})};
const FXJ={
 putih(e,q){const n=5;for(let i=0;i<n;i++)pilar(e,e.dir*(1.1+(e.far-1.4)*i/(n-1)),(q-i*.12)/.42,e.c)},
 oranye(e,q,s){const{X,K,T,c}=e,x=e.ax,y=-e.lantai(x)*K-K*.8,r=K*1.2;X.save();for(let i=0;i<9;i++){const a=i*.698+T*22*e.dir,l=1.05+.35*w0(i*2.3+T*30);X.fillStyle=(i%3?c[1]:'#ffc23c')+'e6';X.beginPath();X.moveTo(x*K+Math.cos(a)*r*.6,y+w0(a)*r*.6);X.quadraticCurveTo(x*K+Math.cos(a+.1)*r*1.2,y+w0(a+.1)*r*1.2,x*K+Math.cos(a-.55*e.dir)*r*l*1.15,y+w0(a-.55*e.dir)*r*l*1.15);X.quadraticCurveTo(x*K+Math.cos(a-.3)*r*.9,y+w0(a-.3)*r*.9,x*K+Math.cos(a-.45)*r*.6,y+w0(a-.45)*r*.6);X.fill()}X.restore();for(let i=0;i<2;i++)e.add('spark',{x:x+R(-.5,.5),y:e.lantai(x)+R(.1,.9),vx:R(-4,4),vy:R(.5,4),g:-6,l:.4,c:c[i]})},
 tanuki(e,q){const{X,K,T,c}=e;for(let n=0;n<3;n++){const u=(q-n*.24)/.5;if(u<=0||u>=1)continue;const z=out(u);X.lineCap='round';for(let k=0;k<3;k++){const r=5*K*Math.max(.05,z-k*.17);X.strokeStyle=[c[2],c[0],'#e9b84c'][k];X.globalAlpha=(1-u)*(1-k*.2);X.lineWidth=K*(.22-.05*k);X.beginPath();for(let i=0;i<=40;i++){const a=i*.15708,s=r*(1+.045*w0(a*10+T*30));X.lineTo(Math.cos(a)*s,-K*.9+w0(a)*s*.62)}X.stroke()}X.globalAlpha=1}},
 kucing(e,q){const{X,K,c}=e;for(let n=0;n<5;n++){const u=(q-n*.15)/.34;if(u<=0||u>=1)continue;const a=[-.7,.75,-.2,2.5,-1.1][n],l=K*1.5*Math.min(1,u*2.4),w=K*.2*(1-u*.7);X.save();X.translate(e.dir*(1.3+(e.far-2.2)*n/4)*K,-K*(1.1+.35*(n%2)));X.rotate(a);X.globalCompositeOperation='lighter';for(let k=-1;k<2;k++)for(const[z,f]of[[1.7,c[1]],[1,'#fff']]){X.fillStyle=f;X.beginPath();X.moveTo(-l,k*K*.42);X.quadraticCurveTo(0,k*K*.42-w*z-K*.12,l,k*K*.42);X.quadraticCurveTo(0,k*K*.42+w*z-K*.12,-l,k*K*.42);X.fill()}X.restore()}},
 parrot(e,q){const{X,K,T,c}=e,x=e.dir*mix(1.2,e.far-1,q),y=-e.lantai(x)*K,a=Math.min(1,q*7,(1-q)*6);X.save();X.globalAlpha=a;X.lineCap='round';for(let i=0;i<10;i++){const k=i/9,rx=K*1.25*(.28+1.05*k),s=T*(20-k*6)+i*1.3;X.lineWidth=K*(.18-.05*k);X.strokeStyle=[c[0],c[2],c[1]][i%3]+'d8';X.beginPath();X.ellipse(x*K+w0(T*7-k*4)*K*.2*k,y-k*K*3.3,rx,rx*.24,0,s,s+4.3);X.stroke()}X.restore();if(Math.random()<.8)e.add('petal',{x:x+R(-1,1),y:R(0,3),vx:R(-5,5),vy:R(2,5),l:.5,s:.16,c:['#4fb53a','#f6c02c',c[0]][Math.random()*3|0]})},
 naga(e,q){const{X,K,T}=e,l=(e.far+1)*K*Math.min(1,q*4.5),a=q>.82?(1-q)/.18:1;X.save();X.translate(e.dir*K*.85,-K*1.25);X.scale(e.dir,1);X.globalCompositeOperation='lighter';X.globalAlpha=a;[[1.05,'#e2401c88'],[.75,'#ff8c1fbb'],[.4,'#ffe27a']].forEach(([z,f],n)=>{X.fillStyle=f;X.beginPath();X.moveTo(0,-K*.1);for(let i=0;i<=14;i++){const k=i/14;X.lineTo(l*k,-K*z*(.14+.86*Math.sqrt(k))*(1+.13*w0(i*1.9-T*38+n)))}for(let i=14;i>=0;i--){const k=i/14;X.lineTo(l*k,K*z*(.14+.86*Math.sqrt(k))*(1+.13*w0(i*2.3-T*34+n)))}X.fill()});X.restore();if(q<.85)for(let i=0;i<2;i++)e.add('spark',{x:e.dir*R(1,e.far),y:1.2+R(-.7,.7),vx:e.dir*R(3,8),vy:R(-1,4),l:.35,c:i?'#ffd45e':'#ff7a2c'})},
 homura(e,q){const n=5;for(let i=0;i<n;i++)api(e,e.dir*(1.4+(e.far-1.9)*i/(n-1)),(q-i*.13)/.44)},
 mikazuki(e,q,s){const{X,K}=e,x=e.dir*Math.min(3.2,e.far-1.3),r=K*1.25,g0=-e.lantai(x)*K,f=cl(q/.42),yy=mix(g0-K*7,g0-r*.75,f*f*f),a=q>.7?(1-q)/.3:1;X.save();X.globalAlpha=a;X.shadowColor='#fff2b0';X.shadowBlur=K*.6;const g=X.createRadialGradient(x*K-r*.3,yy-r*.3,r*.1,x*K,yy,r);g.addColorStop(0,'#fffdf0');g.addColorStop(.7,'#ffe9a0');g.addColorStop(1,'#e8bd55');X.fillStyle=g;X.beginPath();X.arc(x*K,yy,r,0,7);X.fill();X.shadowBlur=0;X.fillStyle='#d9ae4e66';for(const[a,b,z]of[[-.35,-.2,.2],[.3,.25,.26],[.15,-.45,.13],[-.2,.45,.15]]){X.beginPath();X.arc(x*K+a*r,yy+b*r,z*r,0,7);X.fill()}X.restore();if(f>=1&&!s.dus){s.dus=1;const y=e.lantai(x);for(let i=0;i<14;i++)e.add('puff',{x:x+R(-1,1),y:y+.1,vx:R(-4,4),vy:R(.3,1.6),l:.45,s:R(.14,.28),c:'#ffe3cf'});e.burst(x,y+.5,18,['#ffe9a0','#fff',e.c[0]],7);e.add('ring',{x,y:y+.5,s:2.6,l:.45,c:'#ffe9a0'})}},
 kaede(e,q){const{X,K,c}=e,x=e.ax,y=-e.lantai(x)*K-K*.8,d=e.adir;if(e.lari){X.save();X.globalCompositeOperation='lighter';for(let i=0;i<4;i++){const l=K*(1.5+i*.55),g=X.createLinearGradient(x*K-d*l,0,x*K+d*K*.9,0);g.addColorStop(0,c[1]+'00');g.addColorStop(1,(i%2?c[2]:c[1])+'99');X.fillStyle=g;X.beginPath();X.moveTo(x*K+d*K*(1.05-i*.1),y);X.quadraticCurveTo(x*K,y-K*(.9-i*.17),x*K-d*l,y+(i-1.5)*K*.24);X.quadraticCurveTo(x*K,y+K*(.9-i*.17),x*K+d*K*(1.05-i*.1),y);X.fill()}X.restore()}if(Math.random()<.75)e.add('daun',{x:x-d*.6,y:e.lantai(x)+R(.3,2),vx:-d*R(0,2.5),vy:R(.5,3),g:-3,l:R(.7,1.2),s:R(.24,.4),c:Math.random()<.5?'#e8472a':'#f59a2c'})},
 chitose(e,q){const{X,K,T}=e;for(let i=0;i<7;i++){const u=(q-i*.075)/.55;if(u<=0||u>=1)continue;const p=v=>[e.dir*(-.4+v*(e.far+1.4)),1.1+w0(v*3.1+i*1.9)*1.15+(i%3)*.35],[x,y]=p(u),[x2,y2]=p(u+.02),a=Math.atan2(-(y2-y),x2-x),z=K*.62,w=w0(T*26+i*3)*.5;X.save();X.translate(x*K,-y*K);X.rotate(a);X.scale(1,e.dir);X.globalAlpha=Math.min(1,(1-u)*5);X.strokeStyle='#b8303a';X.lineWidth=K*.035;X.lineJoin='round';const tri=(f,...v)=>{X.fillStyle=f;X.beginPath();v.forEach(p=>X.lineTo(p[0]*z,p[1]*z));X.closePath();X.fill();X.stroke()};tri('#ffd9dc',[-.2,0],[.1,-1.05*(.6+w)],[.45,0]);tri('#fff',[-.5,-.05],[.5,-.12],[0,.4]);tri('#d23c48',[-.4,.05],[-1.15,-.5],[-.2,.15]);tri('#fff',[.35,0],[.95,-.62],[.55,.08]);tri('#d23c48',[.95,-.62],[1.25,-.42],[.88,-.45]);tri('#ffeef0',[-.35,0],[-.05,-1.1*(.6+w)],[.25,.05]);X.restore()}},
 shigure(e,q){const{X,K,T}=e,x=e.dir*Math.min(3.3,e.far-1.6),f=cl(q*4),a=f*(q>.86?(1-q)/.14:1),yy=-Math.min(3.1,e.atas-.75)*K,L=-e.lantai(x)*K;X.save();X.globalAlpha=a;if(q>.14){X.strokeStyle='#bfe8ff';X.lineCap='round';for(let i=0;i<26;i++){const xx=x*K+((i*.618%1)*2-1)*1.9*K,o=(T*2.6+i*.37)%1,y=mix(yy,L,o);X.lineWidth=K*(.05+.03*(i%3));X.beginPath();X.moveTo(xx,y);X.lineTo(xx-K*.05,Math.min(L,y+K*.6));X.stroke()}e.add('spark',{x:x+R(-1.9,1.9),y:e.lantai(x)+.1,vx:R(-2,2),vy:R(2,4),g:-12,l:.25,c:'#cfeeff'})}X.fillStyle='#5d6f8c';const z0=.62*(.6+.4*f);for(const[ox,oy,z]of[[-2.1,.1,.85],[-1.1,-.35,1],[.1,-.45,1.1],[1.2,-.2,.95],[2.1,.15,.75],[0,.2,1.1]]){X.beginPath();X.arc(x*K+ox*K*.8,yy+oy*K*.6,z*K*z0,0,7);X.fill()}X.fillStyle='#8fa3c0';for(const[ox,oy,z]of[[-1,-.6,.7],[.15,-.75,.8],[1.1,-.45,.6]]){X.beginPath();X.arc(x*K+ox*K*.8,yy+oy*K*.6,z*K*z0,0,7);X.fill()}X.restore()},
 shion(e,q){const{X,K,T}=e,x=e.dir*mix(1.2,e.far-1.2,q),y=-K*1.35,a=q>.85?(1-q)/.15:Math.min(1,q*7),r=1.35*K;X.save();X.globalAlpha=a*.45;X.fillStyle='#b98af0';X.beginPath();X.arc(x*K,y,r*.95,0,7);X.fill();X.globalAlpha=a;for(let i=0;i<30;i++){const k=(i%10)/10,b=i*2.1+T*(9-4*k),z=r*(.3+.85*k);petal(X,x*K+Math.cos(b)*z,y+w0(b)*z*.85,K*(.14+.05*(i%3)),b*2,['#a06be6','#dcc0ff','#7d3fc8'][i%3])}X.restore();if(Math.random()<.5)e.add('petal',{x:x+R(-1,1),y:1.3+R(-1,1),vx:R(-2,2),vy:R(0,3),g:-5,l:.7,s:.16,c:'#c79cf5'})},
 koki(e,q){const c=['#ffe9a0','#ffb52e'],A=[e.dir*(e.far-.6),e.dir*1.6,e.dir*(e.far*.75),e.dir*(e.far*.35+.6),e.dir*(e.far*.55)];A.forEach((x,i)=>pilar(e,x,(q-i*.13)/(i>3?.48:.34),c))},
 mamori(e,q){const{X,K,T}=e,z=K*2.5,a=.85*Math.min(1,q*6,(1-q)*5);if(!MB.complete||!MB.naturalWidth)return;for(const d of[1,-1]){const x=d>0?mix(-e.kiri-1.4,e.kanan+1.4,q):mix(e.kanan+1.4,-e.kiri-1.4,q),y=-e.lantai(x)*K-z*.36-Math.abs(w0(T*13+d))*K*.25;X.save();X.globalAlpha=a;X.translate(x*K,y);X.scale(d,1);X.rotate(.08*w0(T*13));X.shadowColor=e.c[0];X.shadowBlur=K*.5;X.drawImage(MB,-z/2,-z/2,z,z);X.restore();e.add('petal',{x:x-d*R(.4,1.2),y:e.lantai(x)+R(.2,1.8),vx:-d*3,l:.35,s:.16,c:e.c[d>0?0:1]})}}};
const JM=1.7;/* lama jurus (detik) sesudah siap-siap .8 */
/* ---------- satu pertunjukan ---------- */
/* o: {box, K, range(): {x (px kaki pet di box), y (px lantai), lantai(X) px, fx:[atas,bawah]}, dir} → {d (detik, 9e9 = sampai dihentikan), f(t,dt) → keadaan untuk stepD pet3d.js, end()} */
function show(kind,key,o){const c=W[key]||W.putih,cv=document.createElement('canvas'),X=cv.getContext('2d');cv.setAttribute('aria-hidden','true');const dir=kind==='oops'||kind==='ko'?-o.dir:o.dir;let P=[],done=false,T0=0,cw=0,ch=0,st={},q=null;if(kind==='yaku'&&key==='mamori'&&!MB.src)MB.src='pet/mamori.webp';
 const dpr=Math.min(2,window.devicePixelRatio||1);o.box.insertBefore(cv,o.before||null);
 const add=(k,p)=>{if(P.length<120)P.push({k,t:0,l:.6,vx:0,vy:0,g:0,s:.1,r:R(0,6),...p})},burst=(x,y,n,c,v=5)=>{for(let i=0;i<n;i++){const a=R(0,TAU),z=R(.3,1)*v;add(i%3?'petal':'spark',{x,y,vx:Math.cos(a)*z,vy:w0(a)*z+1.4,g:-9,l:R(.35,.8),s:R(.1,.2),c:c[i%c.length]})}};
 function part(dt,K){for(const p of P){p.t+=dt;const u=p.t/p.l;if(u>=1)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;const x=p.x*K,y=-p.y*K,s=p.s*K;X.globalAlpha=Math.min(1,(1-u)*2.2);
   if(p.k==='petal')petal(X,x,y,s,p.r+p.t*7,p.c,.55+.4*w0(p.t*9+p.r));
   else if(p.k==='daun'){X.save();X.translate(x,y);X.rotate(p.r+p.t*6);X.fillStyle=p.c;X.beginPath();for(let i=0;i<14;i++){const a=i*Math.PI/7-1.571,z=i%2?s*.38:s*[1.15,1,.95,.6,.95,1,1.1][i/2|0];X.lineTo(Math.cos(a)*z,w0(a)*z)}X.fill();X.restore()}
   else if(p.k==='spark'){X.strokeStyle=p.c;X.lineWidth=2;X.lineCap='round';X.beginPath();X.moveTo(x,y);X.lineTo(x-p.vx*K*.05,y+p.vy*K*.05);X.stroke()}
   else if(p.k==='ring'){X.strokeStyle=p.c;X.lineWidth=6*(1-u);X.beginPath();X.arc(x,y,s*(1-Math.pow(1-u,3)),0,7);X.stroke()}
   else{X.globalAlpha*=.6;X.fillStyle=p.c;X.beginPath();X.arc(x,y,s*(1+u),0,7);X.fill()}}
  X.globalAlpha=1;P=P.filter(p=>p.t<p.l)}
 const bintang=(x,y,K,T)=>{for(let i=0;i<4;i++){const a=T*5+i*1.571,px=x+Math.cos(a)*K*.62,py=y+w0(a)*K*.17;X.fillStyle='#ffd95a';X.strokeStyle='#7a4a08';X.lineWidth=1;X.beginPath();for(let k=0;k<10;k++){const r=(k%2?.42:1)*K*.2,b=k*.628-1.57;X.lineTo(px+Math.cos(b)*r,py+w0(b)*r)}X.closePath();X.fill();X.stroke()}};
 const d=kind==='yaku'?.8+JM+.25:kind==='oops'?1.7:kind==='win'?3:kind==='juara'?6:9e9;
 function f(t,dt){const r=o.range(),K=o.K(),w=o.box.clientWidth,up=r.fx[0],dn=r.fx[1],T=t,g=x=>(r.y-r.lantai(r.x+x*K))/K;
  const kiri=r.x/K,kanan=(w-r.x)/K,far=Math.max(2.4,Math.min(7,(dir>0?kanan:kiri)-.3));let p,yaw=dir*1.22,face='brave',env={X,K,T,dir,c,far,kiri,kanan,lantai:g,atas:up/K,add,burst,ax:0,adir:dir,lari:0},qj=cl((t-.8)/JM),jalan=0;
  if(kind==='yaku'){const u=t<.8?t/.8:1+(t-.8);p={...JUR[key](u)};if(t>.8+JM){p=null;yaw=0;face='happy'}
   /* Mikan & Kaede ikut menyerbu: ke depan lalu kembali ke tempatnya */
   if(t>.8&&t<.8+JM&&(key==='oranye'||key==='kaede')){const m=Math.min(far-1,5),z=qj<.5?qj*2:2-qj*2,e=z*z*(3-2*z);jalan=e*m;env.ax=dir*jalan;env.adir=qj<.5?dir:-dir;env.lari=qj<.94;yaw=env.adir*1.22;if(p.r)p.r=w0(qj*3.1416)*TAU*2;p.ox=0}}
  else if(kind==='oops'){p=kaget(t);face='wide';if(t>1.25)face='';if(t>.5&&!st.debu){st.debu=1;for(let i=0;i<6;i++)add('puff',{x:-dir*1.1+R(-.4,.4),y:.08,vx:R(-2.4,2.4),vy:R(.3,1.3),l:R(.25,.5),s:R(.1,.24),c:'#ffe3cf'})}}
  else if(kind==='ko'){p=ko(t);face=t<KN?'':'blink';yaw=dir*-.6;if(t>=KN+KJ&&!st.debu){st.debu=1;for(let i=0;i<9;i++)add('puff',{x:R(-.6,.6),y:.08,vx:R(-3,3),vy:R(.3,1.4),l:R(.3,.55),s:R(.12,.26),c:'#ffe3cf'})}}
  else{const u=(T%1.5)/1.5;p=t>d-.3?null:WIN[key](u,T,w0);face='happy';yaw=dir*(key==='oranye'?.9:.45);if(Math.random()<dt*(kind==='juara'?26:14)&&t<d-.8)add(key==='kaede'?'daun':'petal',{x:R(-2.2,2.2),y:R(1.8,3.2),vx:R(-1.2,1.2),vy:R(0,1.5),g:-4,l:R(.7,1.2),s:R(.13,.22),c:['#ffd45e',...c][Math.random()*4|0]})}
  p=p||{};
  /* pose mengejar supaya tidak patah; putaran penuh langsung */
  const k=1-Math.exp(-dt*(kind==='ko'?60:30)),N=['up','nd','hy','hz','fl','fr','bl','br','tl','tw','ox','oy','sq','wg','dr','sit','um','us','jk','kl','mg'];if(!q){q={r:0,spin:0};for(const n of N)q[n]=n==='sq'?1:0}
  for(const n of N)q[n]+=((p[n]!=null?p[n]:n==='sq'?1:0)-q[n])*k;for(const n of['r','spin'])q[n]=p[n]!=null?p[n]:0;q.ln=(p.ln||0)*dir;
  /* kanvas efek */
  const W0=Math.round((w+24)*dpr),H0=Math.round((up+dn)*dpr);if(cw!==W0||ch!==H0){cw=cv.width=W0;ch=cv.height=H0;cv.style.cssText=`position:absolute;left:-12px;width:${w+24}px;height:${up+dn}px;pointer-events:none;-webkit-mask-image:linear-gradient(#0000,#000 26%);mask-image:linear-gradient(#0000,#000 26%)`}
  cv.style.top=(r.y-up).toFixed(1)+'px';X.setTransform(dpr,0,0,dpr,0,0);X.clearRect(0,0,w+24,up+dn);X.translate(r.x+12,up);
  if(kind==='yaku'&&t>.8&&qj<1)FXJ[key](env,qj,st);else if(kind==='yaku'&&t<.8&&Math.random()<.6){const a=R(0,TAU);add('spark',{x:Math.cos(a)*1.9,y:1+w0(a)*1.3,vx:-Math.cos(a)*5,vy:-w0(a)*3.5,l:.3,c:c[Math.random()*3|0]})}
  part(dt,K);if(kind==='ko'&&t>.6)bintang(-dir*K*.35,-K*1.65,K,T);
  const ox=(env.ax+q.ox*dir)*K,rot=q.r*(env.adir);
  return{ox,oy:-q.oy*K*(up<50?.3:1)/* di bar nama: loncat rendah, angka tangkapan tidak tertutup */-(jalan?g(env.ax)*K:0),rot,yaw,run:0,act:q.sit>.5?'sit':'stand',face,sq:q.sq,air:false,p:{...q,spin:q.spin*dir},wg:q.wg,dr:q.dr,um:q.um,us:q.us,ear:kind==='ko'?1:null,crouch:0,gl:kind==='yaku'?1:0}}
 return{kind,d,f,end(){if(done)return;done=true;cv.remove()}}}
window.HPO_PETJ={show,SUARA,ada:k=>!!JUR[k]};
})();
