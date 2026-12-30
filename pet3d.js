/* Hanafuda Play — pet rubah 3D yang jalan-jalan (Zaenal 30 Des: "3d dan bisa jalan2", acuan gambar 4 sisi dari Gemini).
   WebGL2 langsung tanpa pustaka. Model: pet/rubah.bin (dibuat tools/pet-mesh.py). Mata & mulut digambar di kanvas 2D per ekspresi.
   Satu kanvas kecil yang digeser dengan transform di sepanjang kotaknya. 30 gambar/detik saat tenang, 12 saat tidur.
   HPO_PET3.make(kotak,{color,play,cam,size,range,fail}) → Promise<{el, mood, react, color, cam, pause, go, destroy}>; mood & react sama dengan pet.js.
     range() → {w: lebar jalan (px), y(u): geser turun, s(u): skala} dengan u 0..1 dari kiri ke kanan.
     fail(alasan): HP tidak kuat / konteks hilang; pemakainya menyembunyikan pet. */
(function(){
if(window.HPO_PET3)return;
const SLOW='hpo-pet-berat',LS=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
/* alasan tidak bisa 3D di HP ini, '' = bisa */
function why(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return'gerak';if(!window.WebGL2RenderingContext)return'webgl';/* iPhone tidak melaporkan RAM dan jumlah intinya disamarkan, jadi hanya dinilai dari kelancaran (SLOW) */if(navigator.deviceMemory&&(navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2))return'lemah';if(LS(SLOW))return'tersendat';return''}
/* f bulu, a tanda, i telinga dalam, r tali, k garis mata */
const COLORS={putih:{f:[.985,.97,.955],a:[.89,.27,.22],i:[.98,.73,.69],r:[.84,.22,.18]},oranye:{f:[.97,.56,.17],a:[.33,.17,.14],i:[.97,.74,.68],r:[.84,.2,.18],k:[.8,.16,.15],w:[1,.95,.87],m:1},
 tanuki:{sp:1,f:[.8,.53,.3],a:[.37,.235,.2],i:[.95,.66,.6],r:[.2,.3,.64],w:[.98,.91,.8],n:[.2,.12,.1],m:1},
 kucing:{sp:2,f:[.985,.97,.955],a:[.95,.6,.26],i:[.98,.66,.7],r:[.84,.2,.18],w:[1,.99,.98],n:[.95,.56,.58],b:[.2,.2,.21]},
 parrot:{sp:3,f:[.42,.7,.2],a:[.98,.72,.16],i:[.6,.56,.54],r:[.2,.3,.64],w:[1,.94,.83],b:[.08,.5,.57],k:[.88,.24,.24]}};
const cam0=()=>{const c=LS('hpo-pet-kamera');return c in CAMS?c:'samping'},CAMS={samping:.05,atas:.44,pas:1.35};
/* ---------- matriks 4x4 (kolom dulu) ---------- */
const I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mul=(a,b)=>{const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const T=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1],SC=(x,y,z)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1];
const RX=a=>{const c=Math.cos(a),s=Math.sin(a);return[1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1]},RY=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]},RZ=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]};
const M=(...a)=>a.reduce(mul),at=(p,...m)=>M(T(...p),...m,T(-p[0],-p[1],-p[2]));
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,R=(a,b)=>a+Math.random()*(b-a);
/* ---------- shader ---------- */
const VS=`#version 300 es
precision highp float;precision highp int;layout(location=0)in vec3 p;layout(location=1)in vec4 w;layout(location=2)in vec3 n;layout(location=3)in vec3 am;
uniform mat4 V,B,L[4];uniform vec3 bend;uniform int part;out vec3 r,N,rn,a;
void main(){vec3 q=p*(32767./3000.),m=n;r=q;rn=n;a=am;
 if(part==4){float t=clamp(length(q-vec3(0.,2.1,-2.3))/3.4,0.,1.);vec3 o=vec3(0.,2.1,-2.3),d=q-o;float b=bend.x*t,c=bend.y*t;mat3 X=mat3(1,0,0,0,cos(b),sin(b),0,-sin(b),cos(b)),Z=mat3(cos(c),sin(c),0,-sin(c),cos(c),0,0,0,1);d=Z*X*d*(1.+bend.z*t);m=Z*X*m;q=o+d;}
 vec4 P=B*vec4(q,1.);vec3 K=mat3(B)*m;
 if(part==0){float s=w.x+w.y+w.z+w.w;P*=1.-s;K*=1.-s;for(int i=0;i<4;i++){P+=w[i]*(L[i]*vec4(q,1.));K+=w[i]*(mat3(L[i])*m);}}
 N=K;gl_Position=V*P;}`;
const FS=`#version 300 es
precision highp float;precision highp int;in vec3 r,N,rn,a;uniform int part;uniform int sp3;uniform vec3 cW,cN,cB,cF,cA,cI,cR,E;uniform float cM;uniform sampler2D F;out vec4 o;
float zig(float x){return abs(fract(x)-.5)*2.;}
float cut(float e){float d=fwidth(e)+.01;return smoothstep(-d,d,e);}
float blob(vec3 p,vec3 c,vec3 s){vec3 q=(p-c)/s;return(1.-length(q))*min(s.x,min(s.y,s.z))+.05*zig(atan(q.y,q.x+q.z)*2.6);}
void main(){vec3 n=normalize(N),c=cF;float sp=.09,g=18.,ed;
 if(part==1){if(sp3==2){float X=abs(r.x),z=.07*zig(r.x*4.+r.z*3.),bk=smoothstep(-.2,-.9,r.z),e=min(X-.05-.4*(6.2-r.y),r.y-mix(3.98,6.3-1.2*X,bk))+z;c=mix(c,cA,cut(e));if(r.x>0.)c=mix(c,cB,cut(min(r.y+.97*X-6.36+.55*bk,X-.2)+z));}
  if(sp3==3)c=mix(c,cW,cut(min(r.z-.15,3.3-r.y)));float f=smoothstep(.05,.25,rn.z)*step(-.1,r.z);if(cM>.5){float X=abs(r.x),b=min((sp3==1?3.5+1.*smoothstep(1.3,2.2,X):3.74+.42*smoothstep(1.,1.9,X))-r.y+.025*zig(r.x*5.),r.z+.5+.5*(3.7-r.y));ed=fwidth(b)+.01;c=mix(c,cW,smoothstep(-ed,ed,b));}vec4 t=texture(F,vec2((r.x+2.3)/4.6,(r.y-2.3)/4.6));c=mix(c,t.rgb/max(t.a,.001),t.a*f);sp+=t.a*f*.25;vec3 q=(r-vec3(0.,3.68,2.05))/vec3(.23,.15,.2);float z=dot(q,q);ed=fwidth(z);z=smoothstep(1.+ed,1.-ed,z);c=mix(c,cN,z);sp+=z*.4;}
 else if(sp3==3&&(part==2||part==3)){float q=.09*(1.-zig(r.z*2.1+r.y*.8));c=mix(cB,cA,cut(r.y-1.7+.38*r.z+q));c=mix(c,cF,cut(r.y-2.2+.29*r.z+q));sp=.11;}
 else if(part==2||part==3){float s=part==2?-1.:1.;vec3 B=vec3(s*1.2,5.2,-.35),u=vec3(s*.66,2.4,-.1);float L=dot(u,u),h=dot(r-B,u)/L;vec3 d=r-B-u*h;float e=h-.55+.15*zig(atan(d.x,d.z+.1)*1.11);ed=fwidth(e);if(sp3==1)c=mix(c,cA,cut(h-.06+.08*zig(atan(d.x,d.z+.1)*2.)));else if(sp3==2)c=s<0.?cA:cB;else c=mix(c,cA,smoothstep(-ed,ed,e)*(1.-a.y));c=mix(c,cI,smoothstep(.42,.58,a.y));c=mix(c,cW,smoothstep(.3,.5,a.z));}
 else if(part==0){if(sp3==3){vec2 q=vec2(r.x/1.0,(r.y-2.15)/1.32);c=mix(c,cW,cut(min((1.-length(q))+.03*zig(atan(q.x,q.y)*4.),r.z-.1)));c=mix(c,cI,cut(.56+.05*zig(atan(abs(r.x)-.62,r.z+.1)*1.6)-r.y));}if(sp3==2){vec3 q=vec3(abs(r.x),r.yz);float o=max(blob(q,vec3(1.05,2.75,-1.05),vec3(.75,.85,.62)),blob(q,vec3(1.1,2.05,-2.35),vec3(.8,.75,.6)));c=mix(c,cA,cut(o));c=mix(c,cB,cut(max(blob(q,vec3(.7,2.9,-1.9),vec3(.85,.75,.5)),blob(r,vec3(1.1,1.1,.1),vec3(.45,.42,.36)))));}if(cM>.5){float A=atan(r.x,r.z+.1),b=min(min(r.z-.35,r.y-1.02-1.*abs(r.x)+.16*zig(r.x*2.6)),.95-abs(r.x)+.12*zig(r.y*2.4));b=max(b,min(-rn.y-.62,r.y-.95));ed=fwidth(b)+.01;c=mix(c,cW,smoothstep(-ed,ed,b));float s=.86+.13*zig(atan(abs(r.x)-.68,r.z<-.9?r.z+2.1:r.z-.08)*1.6)-r.y;ed=fwidth(s)+.005;c=mix(c,cA,smoothstep(-ed,ed,s));}}
 else if(sp3==3&&part==4){float q=.14*zig(r.x*2.4+.5);c=mix(c,cA,cut(-1.7-r.z+q)*step(.2,abs(r.x)));c=mix(c,cB,cut(-1.95-r.z+q));}
 else if(sp3==3&&part>6){if(part>7){c=vec3(.98,.68,.17);if(part==8){c=mix(c,vec3(.9,.86,.8),cut(r.y-4.5+.35*(r.z-1.6)));c=mix(c,vec3(.35,.32,.32),cut(.06-length(vec2(abs(r.x)-.2,r.y-4.62))));}else c*=.88;sp=.25;g=26.;}}
 else if(part==4&&sp3>0){float A=atan(r.x,r.z+3.3);c=sp3==1?mix(c,cA,cut(r.y-3.85+.45*zig(A*1.12))):mix(cB,cA,cut(r.y-.35*r.z-4.12+.3*zig(A*1.3)));}
 else if(part==4){vec3 d=r-vec3(0.,3.8,-3.5);float e=r.y-4.45+.6*zig(atan(d.x,d.z)*1.12);ed=fwidth(e);c=mix(c,cM>.5?cW:cA,smoothstep(-ed,ed,e));}
 else if(part==7){vec3 q=r-vec3(-.12,6.14,.78),U=normalize(vec3(1.05,.5,-.18)),n0=normalize(vec3(0.,.72,.7)-dot(vec3(0.,.72,.7),U)*U),W=cross(n0,U);float u=dot(q,U),v=abs(dot(q,W));c=vec3(.36,.68,.24);float vn=min(v,abs(fract((u-v*.8)*2.6)-.5)*.5+.02);c*=mix(.74,1.,smoothstep(.0,.05,vn));sp=.12;}
 else if(part==5){c=cR;sp=.1;}
 else if(part==6){c=vec3(.95,.68,.2);sp=.9;g=40.;vec3 d=r-(sp3==3?vec3(0.,2.42,1.32):vec3(0.,1.98,1.5));if(d.z>0.&&(length(d.xy-vec2(0.,-.1))<.07||abs(d.x)<.03&&d.y<-.1))c=vec3(.12,.05,.02);}
 vec3 l=normalize(vec3(-.45,.85,.6)),h=normalize(l+E);float df=dot(n,l)*.5+.5,ao=a.x,fr=pow(1.-max(dot(n,E),0.),3.);
 vec3 lit=mix(vec3(.7,.65,.66),vec3(1.05,1.03,1.),df*df*.75+df*.25);c*=lit*mix(vec3(.76,.67,.65),vec3(1.),ao);
 c+=vec3(1.,.97,.92)*sp*pow(max(dot(n,h),0.),g)*ao+fr*.06;o=vec4(min(c,1.),1.);}`;
const SV=`#version 300 es
precision highp float;precision highp int;uniform mat4 V;uniform vec4 S;uniform vec3 D;out vec2 u;void main(){u=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec2 q=u*S.zw;float c=cos(D.x),s=sin(D.x);q=vec2(c*q.x+s*q.y,-s*q.x+c*q.y);gl_Position=V*vec4(S.x+q.x,.0,S.y+q.y,1.);}`;
const SF=`#version 300 es
precision highp float;precision highp int;in vec2 u;uniform vec3 D;out vec4 o;void main(){float d=length(u);o=vec4(.08,.0,.01,1.)*D.y*pow(max(1.-d,0.),1.3);}`;
/* ---------- wajah: x -2.3..2.3, y 2.3..6.9 satuan model ---------- */
const FACES=['','blink','happy','brave','wide','sad','yawn'];
function face(name,C,s){const k=s/4.6,c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d'),A=`rgb(${(C.k||C.a).map(v=>v*255|0)})`,INK='#1b1012';x.setTransform(k,0,0,-k,s/2,s+2.3*k);x.lineCap=x.lineJoin='round';
 const both=f=>[-1,1].forEach(d=>{x.save();x.scale(d,1);f(d);x.restore()}),P=(d,fill,st,w)=>{const p=new Path2D(d);if(fill){x.fillStyle=fill;x.fill(p)}if(st){x.strokeStyle=st;x.lineWidth=w;x.stroke(p)}};
 const Q=C.sp||0,css=v=>`rgb(${v.map(v=>v*255|0)})`;
 const blush=()=>{const g=x.createRadialGradient(1.35,3.4,0,1.35,3.4,.42);g.addColorStop(0,'rgba(255,140,140,.34)');g.addColorStop(1,'rgba(255,140,140,0)');x.fillStyle=g;x.fillRect(.85,2.9,1.1,1)};
 if(Q===1){const W=css(C.w),g=x.createLinearGradient(0,5,0,4);g.addColorStop(0,'rgba(120,66,40,0)');g.addColorStop(1,'rgba(120,66,40,.75)');x.fillStyle=g;x.beginPath();x.moveTo(-.42,4.95);x.lineTo(.42,4.95);x.lineTo(.6,3.9);x.lineTo(-.6,3.9);x.fill();
  both(()=>{P('M.42 4.1L.46 4.95L.62 5.08L.8 5.26L.95 5.2L1.06 5.24C1.4 5.14 1.62 4.92 1.72 4.72L1.86 4.68C2.02 4.5 2.12 4.36 2.3 4.24L2.3 3.2L1 3Z',W);P('M-.02 4.08C.3 4.08 .55 3.92 .72 3.66L1.4 3.3L1 2.6L-.02 2.6Z',W);
   P('M.48 3.94C.44 4.3 .48 4.68 .64 4.84C.86 5.02 1.18 5.0 1.4 4.82C1.56 4.58 1.72 4.32 1.8 4.06L1.96 3.7L1.8 3.74L1.84 3.5L1.66 3.56L1.62 3.34L1.46 3.42L1.34 3.32C1.2 3.42 1.08 3.62 .92 3.74C.76 3.82 .6 3.86 .48 3.94Z',css(C.a))})}
 else if(Q===2)both(()=>{blush();for(const d of['M1.3 3.56Q1.75 3.7 2.12 3.66','M1.3 3.42Q1.7 3.34 2.05 3.12'])P(d,0,'#a08a7c',.045);P('M.86 4.86Q.98 5.2 1.16 5.42M1.0 4.84Q1.2 5.02 1.42 5.08',0,'rgba(255,245,230,.8)',.04)});
 else if(Q===3)both(()=>{P('M-.02 4.4L.2 4.4C.24 4.95 .5 5.36 .9 5.36C1.28 5.36 1.5 5.02 1.47 4.55C1.46 4.4 1.5 4.3 1.62 4.16L1.5 4.12L1.6 3.88L1.45 3.86L1.46 3.58L1.28 3.6L1.2 3.1L-.02 2.7Z',css(C.w));P('M1.06 3.86C1.12 3.7 1.34 3.7 1.46 3.98C1.36 3.96 1.3 3.93 1.24 3.93C1.18 3.93 1.12 3.92 1.06 3.86Z',A,A,.04)});
 else{P('M0 5.64C.17 5.38 .16 5.14 0 4.98C-.16 5.14 -.17 5.38 0 5.64Z',A);
 both(()=>{P('M.4 5.34C.2 5.3 .15 5.16 .2 5.03C.36 5.06 .43 5.18 .4 5.34Z',A);P('M.86 4.96C.58 4.96 .46 4.84 .54 4.66C.72 4.58 .86 4.72 .86 4.96Z',A);
  P('M1.2 3.6C1.42 3.58 1.6 3.68 1.74 3.88C1.56 3.78 1.4 3.7 1.2 3.6ZM1.22 3.4C1.42 3.34 1.58 3.4 1.7 3.52C1.52 3.48 1.4 3.46 1.22 3.4Z',A,A,.06);
  const g=x.createRadialGradient(1.2,3.45,0,1.2,3.45,.42);g.addColorStop(0,'rgba(255,140,130,.34)');g.addColorStop(1,'rgba(255,140,130,0)');x.fillStyle=g;x.fillRect(.7,3,1,.9)});}
 const EY='M.56 4.14C.58 4.44 .78 4.6 1.02 4.59C1.28 4.58 1.45 4.47 1.52 4.36C1.52 4.02 1.4 3.76 1.18 3.7C.84 3.62 .55 3.78 .56 4.14Z';
 const EO=f=>both(()=>{if(Q===3)x.translate(-.12,.34);f()}),eye=()=>{if(Q===3){x.translate(-.03,0);const E=(X,Y,a,b,c)=>{a*=1.08;b*=1.08;x.fillStyle=c;x.beginPath();x.ellipse(X,Y,a,b,0,0,7);x.fill()};E(1.01,4.12,.46,.5,INK);E(1.01,4.12,.4,.44,'#fff');const g=x.createLinearGradient(0,4.5,0,3.7);g.addColorStop(0,'#120a0b');g.addColorStop(.5,'#241312');g.addColorStop(1,'#b05a20');E(.96,4.1,.32,.4,g);E(.96,4.16,.2,.24,'#120a0b');E(.88,4.28,.115,.115,'#fff');return}const O=Q?INK:A;P(EY,O,O,Q===1?.06:.1);if(!Q)P('M1.4 4.5C1.52 4.52 1.62 4.58 1.7 4.66C1.68 4.44 1.62 4.24 1.52 4.08Z',O,O,.03);P(EY,Q===2?'#ffe7b0':'#fff');
  x.save();x.clip(new Path2D(EY));const g=x.createLinearGradient(0,4.6,0,3.65);g.addColorStop(0,'#120a0b');g.addColorStop(Q?.42:.55,'#241312');g.addColorStop(1,['#6a3a2b','#a8501c','#d08a1e','#a8501c'][Q]);x.fillStyle=g;x.beginPath();x.ellipse(.96,4.12,.44,.52,0,0,7);x.fill();x.restore();
  P('M.55 4.2C.62 4.48 .8 4.62 1.03 4.61C1.27 4.6 1.44 4.5 1.56 4.38',0,INK,.1);x.fillStyle='#fff';x.beginPath();x.arc(.84,4.3,.125,0,7);x.fill();x.globalAlpha=.75;x.beginPath();x.arc(1.1,3.9,.06,0,7);x.fill();x.globalAlpha=1};
 const smile=()=>Q===3||P('M-.46 3.32C-.36 3.14 -.1 3.12 0 3.3C.1 3.12 .36 3.14 .46 3.32',0,'#5d3a39',.065),open=(h)=>{if(Q===3)return;P(`M-.36 3.36C-.12 3.28 .12 3.28 .36 3.36C.38 ${3.1-h} .2 ${2.95-h} 0 ${2.95-h}C-.2 ${2.95-h} -.38 ${3.1-h} -.36 3.36Z`,'#7c1518',INK,.07);x.fillStyle='#ff8d88';x.beginPath();x.ellipse(0,3.05-h,.17,.1,0,0,7);x.fill()};
 const arc=(d)=>EO(()=>P(d,0,Q===1?'#ffeccf':INK,.15));
 if(name===''){EO(eye);smile()}
 if(name==='blink'){arc('M.56 4.12C.8 3.88 1.25 3.9 1.5 4.18');smile()}
 if(name==='happy'){arc('M.55 3.98C.75 4.5 1.28 4.5 1.5 4.02');open(.12)}
 if(name==='yawn'){arc('M.56 4.12C.8 3.88 1.25 3.9 1.5 4.18');open(.28)}
 /* brave: semangat (Koi-Koi-mu sendiri). wide: kaget lucu, mata tetap berkilau */
 const brow=d=>EO(()=>P(d,0,Q===1?'#ffeccf':INK,.1));
 if(name==='brave'){EO(eye);brow('M.6 4.72L1.3 5.0');open(.02)}
 if(name==='wide'){EO(()=>{x.translate(1.02,4.15);x.scale(1.1,1.16);x.translate(-1.02,-4.15);eye()});brow('M.74 5.0Q1.02 5.16 1.32 5.04');if(Q!==3){x.fillStyle='#7c1518';x.strokeStyle=INK;x.lineWidth=.06;x.beginPath();x.ellipse(0,3.16,.12,.14,0,0,7);x.fill();x.stroke()}}
 if(name==='sad'){arc('M.56 4.2C.8 3.94 1.25 3.9 1.5 4.05');EO(()=>P('M.6 4.72L1.2 4.5',0,INK,.09));Q===3||P('M-.28 3.16C-.14 3.34 .14 3.34 .28 3.16',0,INK,.08);P('M1.5 3.9C1.36 3.66 1.36 3.5 1.5 3.48C1.64 3.5 1.64 3.66 1.5 3.9Z','#7cc8f2')}
 return c}
/* ---------- berkas model (sekali per halaman) ---------- */
const FILES=['rubah.bin?v=3','tanuki.bin?v=1','kucing.bin?v=1','parrot.bin?v=1'],spOf=c=>(COLORS[c]||COLORS.putih).sp||0,model=sp=>fetch('pet/'+FILES[sp]).then(r=>{if(!r.ok)throw Error(FILES[sp]);return r.arrayBuffer()});
/* satu mesin WebGL untuk semua rubah di halaman: model, gambar wajah, dan kanvas GPU cuma sekali. Tiap rubah punya kanvas 2D kecil sendiri */
let EN=null;
function engine(){
 const cv=document.createElement('canvas');cv.width=cv.height=2;const gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});if(!gl)throw Error('webgl');
 const prog=(v,f)=>{const p=gl.createProgram();[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(([t,s])=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)});gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('shader '+(gl.getProgramInfoLog(p)||'')+[...gl.getAttachedShaders(p)].map(s=>gl.getShaderInfoLog(s)).join());const u={};return{p,u:n=>n in u?u[n]:u[n]=gl.getUniformLocation(p,n)}};
 const PR=prog(VS,FS),PS=prog(SV,SF),MD={};
 /* model diunduh hanya kalau jenisnya dipakai, lalu langsung pindah ke GPU */
 const load=sp=>MD[sp]=MD[sp]||model(sp).then(bin=>{const D=new DataView(bin),PT=[];let q=8;
 for(let i=0,k=D.getUint32(4,true);i<k;i++){const nv=D.getUint32(q,true),ni=D.getUint32(q+4,true);q+=8;const a=gl.createVertexArray();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(bin,q,nv*16),gl.STATIC_DRAW);
  [[0,3,gl.SHORT,0],[1,4,gl.UNSIGNED_BYTE,6],[2,3,gl.BYTE,10],[3,3,gl.UNSIGNED_BYTE,13]].forEach(([l,n,t,f])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,t,true,16,f)});q+=nv*16;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(bin,q,ni*2),gl.STATIC_DRAW);q+=ni*2+(ni%2)*2;PT.push([a,ni])}
  gl.bindVertexArray(null);return PT},e=>{delete MD[sp];throw e});
 const VE=gl.createVertexArray(),TX={},pets=new Set();
 const tex=(n,c,C,z)=>{const K=n+c+z;if(TX[K])return TX[K];const t=TX[K]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,face(n,C,z));gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t};
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();if(EN&&EN.cv===cv)EN=null;[...pets].forEach(f=>f('hilang'))});
 return{cv,gl,PR,PS,load,VE,tex,pets,fit(w,h){if(cv.width<w)cv.width=w;if(cv.height<h)cv.height=h},
  drop(f){pets.delete(f);if(pets.size)return;if(EN&&EN.cv===cv)EN=null;const e=gl.getExtension('WEBGL_lose_context');if(e)e.loseContext()}}}
async function make(box,o={}){HPO_PET.css();const e0=EN=EN||engine(),{gl,PR,PS,VE}=e0,hold=()=>{};e0.pets.add(hold);let PT;try{PT=await e0.load(spOf(o.color))}catch(e){e0.drop(hold);throw e}if(EN!==e0)throw Error('konteks');
 const el=document.createElement('button');el.type='button';el.className='pet pet3';el.setAttribute('aria-label',o.label||'Pet');const cv=document.createElement('canvas');cv.style.cssText='position:absolute;left:0;width:100%;height:135%;top:-35%;pointer-events:none';el.appendChild(cv);const X2=cv.getContext('2d');let want,CN=COLORS[o.color]?o.color:'putih',C=COLORS[CN];
 const SZ=o.size||112,rg=o.range||(()=>({w:Math.max(0,box.clientWidth-SZ),y:()=>0,s:()=>1}));el.style.cssText=`position:absolute;left:0;top:0;width:${SZ}px;height:${SZ}px;will-change:transform;transform-origin:50% 87%;pointer-events:none`;/* yang bisa diketuk hanya badannya, supaya bar nama di belakangnya tetap bisa diketuk */const hit=document.createElement('span');hit.style.cssText='position:absolute;left:14%;right:14%;top:30%;bottom:4%;pointer-events:auto';el.appendChild(hit);
 const dpr=Math.min(o.dpr||2.5,Math.max(2,devicePixelRatio||1)),FS_=SZ*dpr>300?512:256;cv.width=Math.round(SZ*dpr);cv.height=Math.round(SZ*dpr*1.35);/* ruang di atas untuk lompat */box.appendChild(el);e0.fit(cv.width,cv.height);
 /* ---------- keadaan ---------- */
 let tilt=CAMS[o.cam||cam0()],mood='',dead=false,off=false,raf=0,fc='',fU=0,x=o.x==null?.06:o.x,tx=null,run=1,act='sit',aU=0,ph=0,last=0,lastT=performance.now(),spin=0,taps=0,tapT=0,seen=performance.now(),blink=0;
 /* pose sekarang (S) mengejar tujuan (G) */
 const S={sit:1,lie:0,yaw:.35,hp:0,hy:0,hz:0,ear:0,tx:0,puff:0,walk:0,cr:0,pw:0,dr:0,wg:0},G={...S};let jaw=0;let gU=0;let hops=[];
 const W=()=>Math.max(1,rg().w),setF=(f,ms)=>{fc=f;fU=performance.now()+ms};
 const rest=()=>act==='sleep'?'blink':{koi:'brave',sad:'sad'}[mood]||'';
 const go=(u,v=1)=>{tx=cl(u);run=v;act='walk'},stay=(a,ms)=>{act=a;tx=null;aU=performance.now()+ms;G.yaw=cl((.5-x)*.9+R(-.35,.35),-.7,.7)};
 const hop=(h,d,n=1,sp=0)=>{const t=performance.now();hops=[];for(let i=0;i<n;i++)hops.push({t:t+i*d,d,h,sp:i===n-1?sp:0})};
 /* apa berikutnya */
 function next(t){if(mood==='sad'){stay('sad',9e9);G.yaw=x<.5?1.05:-1.05;return}
  /* koi = kamu Koi-Koi: semangat, melompat kecil. waspada = lawan Koi-Koi: siaga, menatap */
  if(mood==='koi'){const r=Math.random();if(r<.5)go(x<.5?R(.6,1):R(0,.4),1.5);else{stay('stand',R(1500,2800));if(r>.75)hop(.7,420,2)}return}
  if(mood==='waspada'){Math.random()<.3?go(cl(x+R(-.3,.3)),1.2):stay('stand',R(2000,4000));return}
  if(t-seen>45000){stay('sleep',9e9);G.yaw=x<.5?1.1:-1.1;return}
  const r=Math.random();if(act!=='walk'&&r<.6){let u=R(0,1);if(Math.abs(u-x)<.2)u=x<.5?x+R(.25,.5):x-R(.25,.5);if(C.sp===3&&PW>90&&Math.random()<.3)return fly(u);go(u,Math.random()<.2?1.8:1)}else if(r<.85)stay('sit',R(4000,8000));else stay('stand',R(1800,3500))}
 function step(t,dt){const w=W();
  if(tx!=null){const d=(tx-x)*w,v=26*run*SZ/112,s=Math.sign(d);G.yaw=s*1.32;const al=Math.abs(S.yaw-G.yaw)<.9?1:.15;if(Math.abs(d)<=v*dt){x=tx;next(t)}else{x+=s*v*dt*al/w;ph+=v*dt*al*.17*112/SZ;S.walk+=(1-S.walk)*Math.min(1,dt*8)}}
  else{S.walk+=(0-S.walk)*Math.min(1,dt*8);if(t>aU)next(t)}
  const busy=hops.length&&t<hops[hops.length-1].t+hops[hops.length-1].d;
  const a=busy&&act!=='walk'?'stand':act;G.sit=a==='sit'?1:0;G.lie=a==='sleep'||a==='sad'?1:0;G.ear=mood==='waspada'?.22:a==='sad'?1:a==='sleep'?.35:0;G.tx=a==='sad'||a==='sleep'?-1:mood==='koi'?.45:0;{const g=t<gU&&(act==='sit'||C.sp===3);G.pw=g&&C.sp===2?1:0;G.dr=g&&C.sp===1?1:0;if(C.sp===3){const w=busy||t<gU||fc==='happy'?1:0;S.wg+=(w-S.wg)*(1-Math.exp(-dt*(w?16:7)));G.wg=S.wg}else G.wg=0;if(!g&&act==='sit'&&!mood&&C.sp&&t>blink&&Math.random()<.25&&aU-t>2600)gU=t+2400}
  if(t>lookU){lookU=t+R(1600,4200);const c=a==='sit'||a==='stand';eye=c&&Math.random()<.6;G.hy=c?R(-.5,.5):0;G.hz=c&&Math.random()<(eye?.5:.25)?R(-.24,.24):0;G.hp=0}
  /* menatap pemain: kepala dan badan menghadap kamera, dagu naik sebanyak kemiringan kamera */
  if(eye&&(a==='sit'||a==='stand')&&fc!=='yawn'){G.yaw=cl(G.yaw,-.55,.55);G.hy=-S.yaw;G.hp=-tilt*.9}
  if(a==='sad'){G.hp=.02;G.hy=-S.yaw*.8;G.hz=S.yaw>0?.14:-.14}if(a==='sleep'){G.hp=.12;G.hy=-S.yaw*.55;G.hz=S.yaw>0?.2:-.2}if(a==='walk')G.hy*=.5;
  const k=1-Math.exp(-dt*7);if(!S.lie&&!eye&&fc!=='yawn'&&a!=='sad'&&a!=='sleep')G.hp=-tilt*.7;for(const n in G)if(n!=='walk')S[n]+=(G[n]-S[n])*(n==='yaw'?1-Math.exp(-dt*6):k);
  if(!fc&&(mood==='koi'||!rest())&&t>blink){blink=t+R(1800,5200);setF('blink',130)}if(fc&&t>fU)fc='';
  if((a==='sit'||a==='stand')&&!mood&&Math.random()<dt*.035){setF('yawn',1500);G.hp=-.28;lookU=t+1500}}
 let lookU=0,eye=false;
 /* ---------- gambar ---------- */
 const E=[0,0,1],legs=[[-.66,1.75,.1],[.66,1.75,.1],[-.72,1.45,-2.05],[.72,1.45,-2.05]];
 /* tempat di layar: rg() memberi lantai {l,w,y,s,k}. k berganti (kartu <-> bar nama) = lompat pindah; l/w berubah (kartu berkurang) = tetap di tempat selama masih ada lantai */
 let DX=null,DY=0,DS=1,DA=0,PK,PL,PW,J=null,pt=0;
 function place(t){const r=rg(),l=r.l||0,dt=Math.min(.1,(t-pt)/1000);pt=t;
  if(DX===null){DX=l+x*r.w;DY=r.y(x);DS=r.s(x);PK=r.k;PL=l;PW=r.w}
  const mv=r.k!==PK;if(mv||l!==PL||r.w!==PW){const u=cl((DX-l)/Math.max(1,r.w)),d=l+u*r.w-DX;PK=r.k;PL=l;PW=r.w;if(mv||Math.abs(d)>12){const D=(mv?760:420)*(C.sp===3?1.45:1);x=mv&&r.w>60?cl(u,.08,.92):u;tx=null;if(act==='walk'||act==='sleep')stay('stand',D+900);hop(mv?.9:.5,D);J={t,D,x:DX,y:DY,s:DS};const q=l+x*r.w-DX;if(Math.abs(q)>8){G.yaw=Math.sign(q)*1.1;eye=false;lookU=t+D}}else x=u}
  const X=l+x*r.w,Y=r.y(x),Z=r.s(x);
  if(J){const u=cl(((t-J.t)/J.D-.18)/.62),e=u*u*(3-2*u);DX=mix(J.x,X,e);DY=mix(J.y,Y,Math.sin(e*Math.PI/2));DS=mix(J.s,Z,e);DA*=.8;if(t-J.t>J.D)J=null}
  else{const k=1-Math.exp(-dt*16);DX+=(X-DX)*(act==='walk'?1:k);DY+=(Y-DY)*k;DS+=(Z-DS)*k;const h=9/Math.max(30,r.w),a=r.w>30?Math.atan2(r.y(cl(x+h))-r.y(cl(x-h)),(cl(x+h)-cl(x-h))*r.w):0;DA+=(cl(a,-.17,.17)-DA)*k}
  el.style.transform=`translate(${DX.toFixed(1)}px,${DY.toFixed(1)}px) rotate(${DA.toFixed(3)}rad) scale(${DS.toFixed(3)})`}
 /* parrot: terbang ke tempat lain di lantai yang sama */
 function fly(u){const D=1300;if(DX===null)return;J={t:performance.now(),D,x:DX,y:DY,s:DS};G.yaw=Math.sign(u-x)*1.1;eye=false;x=u;stay('stand',D+1200);G.yaw=Math.sign(DX-(PL+x*PW))*-1.1;lookU=performance.now()+D;hop(1.5,D)}
 function draw(t){const s=t/1000,j=S.walk,br=Math.sin(s*(act==='sleep'?1.5:mood?3.6:2.6));
  let hy=0,sq=1,sy=0;hops=hops.filter(h=>t<h.t+h.d);const h=hops[0];if(h&&t>=h.t){const u=(t-h.t)/h.d;if(u<.18)sq=1-.2*Math.sin(u/.18*1.57);else if(u<.8){const v=(u-.18)/.62;hy=h.h*4*v*(1-v);sq=1+.1*Math.cos(v*3.14)*(v<.5?1:.4)}else sq=1-.16*Math.sin((u-.8)/.2*3.14);sy=h.sp*6.283*cl((u-.15)/.7)}
  const bob=j*Math.abs(Math.sin(ph))*.14,wide=1/Math.sqrt(sq);
  /* akar: berdiri di titik tengah badan (z -.9) supaya berputar di tempat */
  const root=M(T(0,hy+bob,0),RY(S.yaw+sy),SC(wide,sq,wide),T(0,0,C.sp===3?.1:.9));
  const bird=C.sp===3,si=S.sit,li=S.lie,down=bird?-.26*si-.5*li-.14*S.cr:-.62*si-.92*li-.18*S.cr,pit=bird?0:-.56*si;
  const body=M(root,T(bird?.12*j*Math.sin(ph):0,down,bird?0:.25*si),at([0,1.3,-2],RX(pit+.04*j*Math.sin(ph*2))),at([0,1.9,-.9],SC(1+.012*br,1+.02*br,1)));
  const L=legs.map((p,i)=>{if(bird){if(i>1)return I();const q=ph+(i?0:Math.PI),fl=hy>.1;return M(body,at([i?.6:-.6,1,-.1],RX(fl?.7:-Math.sin(q)*.6*j),SC(1,Math.max(.35,1+down-Math.max(0,Math.cos(q))*.35*j-(fl?.3:0)),1)))}const f=i<2,sg=(i===0||i===3)?1:-1,sw=Math.sin(ph+(sg>0?0:Math.PI)),up=Math.max(0,Math.cos(ph+(sg>0?0:Math.PI)));let a=-sw*.55*j,ly=1-up*.2*j-.1*S.cr;
   if(f){a+=-pit-.12*si-1.35*li;ly*=1+.3*si}else{a+=-pit-1.12*si-1.3*li;ly*=1-.12*si}
   if(f&&S.dr>.01)a+=S.dr*(-1.15+.4*Math.sin(s*17+(i?0:Math.PI)));if(i===1&&S.pw>.01)a+=S.pw*(-2.2+.32*Math.sin(s*7));
   if(hy>.1){a+=f?-.5:.6}
   return M(body,at(p,i===1&&S.pw>.01?RZ(-.5*S.pw):I(),RX(a),SC(1,ly,1)),li&&f?T(0,0,.12*li):I())});
  const nod=(bird?.1:.05)*j*Math.sin(ph*2),neck=M(body,at([0,2.8,-.15],RX(-pit*.95+S.hp+nod+.015*br),RY(S.hy-(act==='walk'?S.yaw*.12:0)),RZ(S.hz)),T(0,-.35*li+.1*si,.25*li));
  const ear=(sd,B)=>M(neck,at(B,RZ(-sd*(S.ear*.95+tw(s,sd)*.16)),RX(-.35*S.ear)));
  const wag=Math.sin(s*(fc==='happy'?13:act==='walk'?5:1.7)+ph*.2)*(li?.06:fc==='happy'?.5:.26);
  gl.viewport(0,0,cv.width,cv.height);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  /* kamera: hampir sejajar, dimiringkan dari atas */
  const c=Math.cos(tilt),n=Math.sin(tilt);E[0]=0;E[1]=n;E[2]=c;const e=2/10.6,oy=-.74*Math.min(1,(c-.2)/.6),V=M(T(0,1/1.35-1,0),SC(1,1/1.35,1),[e,0,0,0,0,e,0,0,0,0,-.045,0,0,oy,0,1],RX(tilt));
  gl.useProgram(PS.p);gl.bindVertexArray(VE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);gl.uniformMatrix4fv(PS.u('V'),false,V);const lf=1-cl(hy/5)*.5;gl.uniform4f(PS.u('S'),0,0,1.75*lf,2.9*lf);gl.uniform3f(PS.u('D'),S.yaw+sy,.75*lf,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.useProgram(PR.p);gl.uniformMatrix4fv(PR.u('V'),false,V);gl.uniform3f(PR.u('cF'),...C.f);gl.uniform3f(PR.u('cA'),...C.a);gl.uniform3f(PR.u('cI'),...C.i);gl.uniform3f(PR.u('cW'),...(C.w||C.f));gl.uniform3f(PR.u('cN'),...(C.n||[.09,.05,.06]));gl.uniform3f(PR.u('cB'),...(C.b||C.f));gl.uniform1i(PR.u('sp3'),C.sp||0);gl.uniform3f(PR.u('cR'),...C.r);gl.uniform1f(PR.u('cM'),C.m||0);gl.uniform3f(PR.u('E'),...E);if(bird)gl.uniform3f(PR.u('bend'),0,0,0);else gl.uniform3f(PR.u('bend'),S.tx*-1.15+.1*br-pit*.35,wag,S.puff);
  gl.uniformMatrix4fv(PR.u('L[0]'),false,L.flat());gl.bindTexture(gl.TEXTURE_2D,e0.tex(fc||rest(),CN,C,FS_));
  const wing=sd=>M(body,at([sd*1.2,2.85,-.1],RZ(sd*(S.wg*(1.15+.62*Math.sin(s*24))+.05+.04*br+.1*j*Math.abs(Math.sin(ph)))),RY(-sd*S.wg*1.45),SC(1,1+.2*S.wg,1+.4*S.wg)));
  const col=M(body,at([0,2.8,-.15],RX(-pit*.55))),bl=M(col,at(bird?[0,2.85,1.25]:[0,2.45,1.4],RX(j*.18*Math.sin(ph*2)-cl(hy/3)*.6)));
  const talk=fc==='yawn'?1:t<jaw?.5+.5*Math.sin(s*30):fc==='happy'?.6+.3*Math.sin(s*20):0;
  (bird?[body,neck,wing(-1),wing(1),M(body,at([0,1.4,-1],RX(.12*br+.25*S.wg-.35*(hy>.1?1:0)),RY(wag*.4))),col,bl,M(neck,at([0,5.95,-.3],RX(-.5*S.ear*1.4+.22*S.wg+.12*tw(s,1)))),neck,M(neck,at([0,3.95,1.1],RX(.42*talk)))]:[body,neck,ear(-1,[-1.2,5.2,-.35]),ear(1,[1.2,5.2,-.35]),body,col,bl,neck]).forEach((m,i)=>{if(!PT[i])return;gl.uniformMatrix4fv(PR.u('B'),false,m);gl.uniform1i(PR.u('part'),i);gl.bindVertexArray(PT[i][0]);gl.drawElements(gl.TRIANGLES,PT[i][1],gl.UNSIGNED_SHORT,0)});
  X2.globalCompositeOperation='copy';X2.drawImage(e0.cv,0,e0.cv.height-cv.height,cv.width,cv.height,0,0,cv.width,cv.height);
  place(t)}
 /* telinga berkedut sesekali */
 const tw=(s,d)=>Math.pow(Math.max(0,Math.sin(s*1.13+d*1.7)),40)*Math.sin(s*30);
 /* HP yang terus tersendat (di bawah ±18 gambar/detik selama ±6 detik): pet disembunyikan */
 let bad=0,prev=0;
 function loop(t){if(dead)return;raf=requestAnimationFrame(loop);if(off||document.hidden||!el.offsetWidth){prev=0;last=0;return}
  if(prev&&!o.force){const g=t-prev;if(g<400)bad=Math.max(0,bad+(g>55?g:-g*1.5));if(bad>6000)return lose('tersendat')}prev=t;
  const fps=act==='sleep'&&!hops.length?12:hops.length||S.walk>.05||fc==='happy'?60:30;if(last&&t-last<1000/fps-4)return;const dt=Math.min(.1,last?(t-last)/1000:.016);last=t;step(performance.now(),dt);draw(performance.now())}
 const lose=w=>{if(dead)return;if(w==='tersendat')try{localStorage.setItem(SLOW,'1')}catch(e){}A.destroy();if(o.fail)o.fail(w)};
 e0.pets.add(lose);e0.pets.delete(hold);
 const say=v=>{el.querySelectorAll('.pt-say').forEach(e=>e.remove());const e=document.createElement('span');e.className='pt-fx pt-say';e.textContent=v;e.setAttribute('translate','no');el.appendChild(e);e.animate([{transform:'scale(.3)',opacity:0},{transform:'scale(1.12)',opacity:1,offset:.2},{transform:'none',opacity:1,offset:.8},{transform:'translateY(-6px)',opacity:0}],{duration:900,fill:'both'});setTimeout(()=>e.remove(),900)};
 const wake=()=>{seen=performance.now();if(act==='sleep'){stay('sit',2500);return true}};
 const front=(ms,soft)=>{stay(act==='sit'&&soft?'sit':'stand',ms);G.yaw=0;G.hy=G.hz=0;eye=true;lookU=performance.now()+ms};
 const RC={yaku(){if(C.sp===1){front(2300);act='sit';gU=performance.now()+2100;setF('happy',2100);if(o.play)o.play('pon',5);return}front(1900);setF('happy',1800);hop(2.1,600,2)},win(){front(2900);setF('happy',2700);hop(2.4,620,4,1)},oops(){front(1500);eye=false;G.yaw=x<.5?.7:-.7;setF('wide',1400);hop(1,360)},
  khas(){front(3000);act='sit';gU=performance.now()+2600;if(o.play&&C.sp)o.play(['','pon','nya','kwa'][C.sp],C.sp===3?5:1);if(C.sp===3){say('コイコイ！');jaw=performance.now()+800}},look(){if(mood||hops.length)return;front(2600,1);G.hz=R(-1,1)<0?-.2:.2},yawn(){front(1700);eye=false;setF('yawn',1600);G.hp=-.28},sleep(){stay('sleep',9e9);G.yaw=x<.5?1.1:-1.1;seen=-1e6},walk(){go(x<.5?R(.7,1):R(0,.3),1.2)},
  tap(){const t=performance.now();if(t-tapT<260)return;tapT=t;taps++;const d=mood==='sad';const V=[['kon','コン！','コンコン♪','くぅん…'],['pon','ポン！','ポンポコ♪','きゅぅ…'],['nya','ニャー！','ニャンニャン♪','にゃぁ…'],['kwa','ピー！','コイコイ♪','ピィ…']][C.sp||0];jaw=performance.now()+(taps%5===0?800:350);if(o.play)o.play(d?'konSad':V[0],taps);say(d?V[3]:taps%5===0?V[2]:V[1]);if(d){S.hp=.05;return}front(1300);setF('happy',900);taps%5===0?hop(2,520,2,1):hop(1,420)}};
 const A={el,mood(m){m=m||'';if(m===mood)return;mood=m;wake();fc='';next(performance.now());if(!off&&m==='koi'){front(1700);hop(1.3,480,2)}if(!off&&m==='waspada'){front(1700);setF('wide',1500)}/* parrot meniru: Koi-Koi! */if(m==='koi'&&C.sp===3&&!off){const t=performance.now();gU=t+900;jaw=t+900;say('コイコイ！');if(o.play)o.play('kwa',5)}},react(r){if(dead||off||!RC[r])return;if(r!=='sleep')wake();RC[r]()},
  color(c){c=COLORS[c]?c:'putih';want=c;const set=p=>{if(dead||want!==c)return;PT=p;CN=c;C=COLORS[c]};if(spOf(c)===(C.sp||0))set(PT);else e0.load(spOf(c)).then(set,()=>{})},cam(c){tilt=CAMS[c]||CAMS.samping},pause(b){off=!!b},wake,
  go,at:()=>x,destroy(){if(dead)return;dead=true;cancelAnimationFrame(raf);el.remove();cv.width=cv.height=0;e0.drop(lose)},
  /* untuk pemeriksaan gambar: pose tetap */
  still(p){cancelAnimationFrame(raf);Object.assign(S,p);act=p.act||act;fc=p.face||'';ph=p.ph||0;draw(p.t||1000)}};
 A.color(o.color);stay('sit',R(2500,4500));el.onclick=()=>A.react('tap');raf=requestAnimationFrame(loop);return A}
window.HPO_PET3={make,why,CAMS,cam:cam0,setCam:c=>{try{localStorage.setItem('hpo-pet-kamera',c)}catch(e){}},lose(){if(EN)EN.gl.getExtension('WEBGL_lose_context').loseContext()},reset(){try{localStorage.removeItem(SLOW)}catch(e){}}};
})();
