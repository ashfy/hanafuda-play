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
 parrot:{sp:3,f:[.42,.7,.2],a:[.98,.72,.16],i:[.6,.56,.54],r:[.2,.3,.64],w:[1,.94,.83],b:[.08,.5,.57],k:[.88,.24,.24]},
 naga:{sp:4,f:[.29,.54,.82],a:[.95,.74,.37],i:[.93,.55,.55],r:[.96,.71,.26],w:[1,.93,.8],k:[.9,.24,.2]},
 homura:{sp:5,f:[.985,.965,.95],a:[.87,.66,.29],i:[.87,.66,.29],r:[.84,.2,.18],w:[.97,.87,.66],b:[.54,.33,.75],k:[.88,.25,.24]},
 mikazuki:{sp:6,f:[.74,.72,.87],a:[.27,.29,.57],i:[.95,.65,.66],r:[.84,.2,.18],w:[1,.96,.91],n:[.94,.6,.63],k:[.88,.66,.26],m:1},
 kaede:{sp:7,f:[.83,.53,.26],a:[.3,.19,.16],i:[.98,.8,.71],r:[.22,.34,.66],w:[1,.93,.8],n:[.2,.12,.1],k:[.85,.22,.22]},
 chitose:{sp:8,f:[.985,.975,.96],a:[.17,.165,.18],i:[.36,.32,.31],r:[.84,.2,.18],w:[.86,.64,.27],k:[.87,.2,.17]},
 shigure:{sp:9,f:[.5,.78,.22],a:[.3,.56,.17],i:[.2,.2,.47],r:[.84,.2,.18],w:[.97,.92,.77],b:[.21,.38,.66],n:[.42,.17,.47]},
 koki:{sp:10,f:[.95,.835,.6],a:[.5,.38,.22],i:[.98,.78,.68],r:[.4,.25,.66],w:[1,.94,.85],b:[.985,.97,.955],n:[.52,.41,.2],k:[.88,.33,.32]},
 mamori:{sp:11,f:[.765,.715,.655],a:[.92,.7,.27],i:[.8,.62,.56],r:[.84,.2,.18],w:[.93,.89,.81],b:[.18,.48,.55],n:[.3,.17,.18]},
 shion:{sp:12,f:[.76,.69,.83],a:[.5,.38,.67],i:[.98,.7,.69],r:[.86,.67,.18],w:[1,.965,.91],n:[.96,.6,.61],k:[.6,.43,.85]}};
const burung=n=>n===3||n===5||n===8,layang=n=>burung(n)||n===12,rusa=n=>n===7||n===10;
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
uniform mat4 V,B,L[4];uniform vec3 bend;uniform int part;uniform float fold;out vec3 r,N,rn,a;
void main(){vec3 q=p*(32767./3000.),m=n;r=q;rn=n;a=am;
 if(part==4){float t=clamp(length(q-vec3(0.,2.1,-2.3))/3.4,0.,1.);vec3 o=vec3(0.,2.1,-2.3),d=q-o;float b=bend.x*t,c=bend.y*t;mat3 X=mat3(1,0,0,0,cos(b),sin(b),0,-sin(b),cos(b)),Z=mat3(cos(c),sin(c),0,-sin(c),cos(c),0,0,0,1);d=Z*X*d*(1.+bend.z*t);m=Z*X*m;q=o+d;}
 if(fold>0.){float d=length(q.xz);if(d>.13&&q.y>-3.){float t=(d-.13)/2.6;vec2 e=q.xz/d;q=mix(q,vec3(e.x*(.1+.2*t),-2.75*t-.05,e.y*(.1+.2*t)),fold);}}
 vec4 P=B*vec4(q,1.);vec3 K=mat3(B)*m;
 if(part==0){float s=w.x+w.y+w.z+w.w;P*=1.-s;K*=1.-s;for(int i=0;i<4;i++){P+=w[i]*(L[i]*vec4(q,1.));K+=w[i]*(mat3(L[i])*m);}}
 N=K;gl_Position=V*P;}`;
const FS=`#version 300 es
precision highp float;precision highp int;in vec3 r,N,rn,a;uniform int part;uniform int sp3;uniform vec3 cW,cN,cB,cF,cA,cI,cR,E;uniform float cM,glow,cine;uniform vec3 lK,lD,lF,lU,lR,lQ;uniform sampler2D F;out vec4 o;
float zig(float x){return abs(fract(x)-.5)*2.;}
float cut(float e){float d=fwidth(e)+.01;return smoothstep(-d,d,e);}
float blob(vec3 p,vec3 c,vec3 s){vec3 q=(p-c)/s;return(1.-length(q))*min(s.x,min(s.y,s.z))+.05*zig(atan(q.y,q.x+q.z)*2.6);}
float star(vec2 p){vec2 i=floor(p),f=fract(p)-.5;float h=fract(sin(dot(i,vec2(12.99,78.23)))*43758.5);vec2 o=(vec2(fract(h*7.),fract(h*13.))-.5)*.5;f-=o;float s=.08+.14*fract(h*31.);return step(.58,h)*smoothstep(s,s*.4,abs(f.x)+abs(f.y)+2.*min(abs(f.x),abs(f.y)));}
void main(){vec3 n=normalize(N),c=cF;float sp=.09,g=18.,ed;
 if(part==1){if(sp3==2){float X=abs(r.x),z=.07*zig(r.x*4.+r.z*3.),bk=smoothstep(-.2,-.9,r.z),e=min(X-.05-.4*(6.2-r.y),r.y-mix(3.98,6.3-1.2*X,bk))+z;c=mix(c,cA,cut(e));if(r.x>0.)c=mix(c,cB,cut(min(r.y+.97*X-6.36+.55*bk,X-.2)+z));}
  if(sp3==11){float X=abs(r.x),e=4.3+.1*X-.35*smoothstep(.25,.0,X)-r.y;e=min(e,r.z-.1);c=mix(c,cW,cut(e));}
  if(sp3==7||sp3==10||sp3==12){float X=abs(r.x),e=max(1.-length(vec2((X-.92)/.78,(r.y-4.42)/.95)),min((4.02-r.y)+.02,1.2));if(sp3==10){float z=max(0.,.9-r.z);e=4.06-.08*X-r.y-.9*z*z;}else e=min(e,r.z-(sp3==12?.2:-.25)-.3*(4.-r.y)+.06*zig(r.y*4.));c=mix(c,cW,cut(e));}
  if(sp3==9){float X=abs(r.x);c=mix(c,cW,cut(min(min(4.4-r.y-.1*X*X*step(1.3,X),r.z-.2-.35*max(0.,3.9-r.y)),1.72-X)));float z=max(max(1.-length((r-vec3(.1,5.72,.35))/vec3(.16,.3,.12)),1.-length((r-vec3(-.3,5.6,-.1))/vec3(.13,.3,.1))),max(1.-length((r-vec3(1.62,4.5,-.55))/vec3(.4,.2,.18)),max(1.-length((r-vec3(-1.55,4.75,-.5))/vec3(.4,.15,.15)),max(1.-length((r-vec3(1.7,4.05,-.5))/vec3(.4,.11,.11)),1.-length((r-vec3(.6,4.9,-1.2))/vec3(.2,.16,.4))))));c=mix(c,cA,cut(z*.2)*.8);}
  if(sp3==8){float X=abs(r.x),y=r.y-4.88,w=.15+1.75*y*y*(y>0.?1.05:.95);float b=min(w-X,r.z-.05-.8*max(0.,r.y-4.85)-.6*max(0.,4.3-r.y)*0.);b=max(b,3.92+.3*r.z-r.y);c=mix(c,cA,cut(b));c=mix(c,cR,cut(r.y-5.9+.36*max(0.,r.z-.2)+.05*X*X));}
  if(sp3==3)c=mix(c,cW,cut(min(r.z-.15,3.3-r.y)));float f=smoothstep(.05,.25,rn.z)*step(-.1,r.z);if(cM>.5){float X=abs(r.x),b=min((sp3==1?3.5+1.*smoothstep(1.3,2.2,X):3.74+.42*smoothstep(1.,1.9,X))-r.y+.025*zig(r.x*5.),r.z+.5+.5*(3.7-r.y));ed=fwidth(b)+.01;c=mix(c,cW,smoothstep(-ed,ed,b));}vec2 uv=r.xy;if(sp3==9){vec3 d=r-vec3(sign(r.x)*1.2,5.36,.66);if(r.y>4.6&&abs(r.x)>.5&&length(d)<1.1){float s=sign(r.x),k=cos(.42),j=sin(.42)*s;vec2 q=vec2(k*d.x-j*d.z,j*d.x+k*d.z);uv=vec2(s*1.2+q.x,r.y);f=smoothstep(.0,.12,q.y)*step(length(vec2(q.x,d.y)),.6);if(f<=0.)uv=vec2(0.,6.8);}}vec4 t=texture(F,vec2((uv.x+2.3)/4.6,(uv.y-2.3)/4.6));c=mix(c,t.rgb/max(t.a,.001),t.a*f);sp+=t.a*f*.25;if(sp3==4)c=mix(c,vec3(.07,.13,.3),cut(.085-length((r.xy-vec2(sign(r.x)*.27,4.32))*vec2(.85,1.2)))*step(1.9,r.z));vec3 q=(r-vec3(0.,sp3==4||sp3==5||sp3==8||sp3==9?-9.:sp3==11?4.1:sp3==12?4.05:sp3==7||sp3==10?3.98:3.68,sp3==11?1.98:sp3==12?2.18:2.05))/(sp3==12?vec3(.2,.13,.24):sp3==11?vec3(.27,.17,.3):sp3==7||sp3==10?vec3(.27,.19,.3):vec3(.23,.15,.2));float z=dot(q,q);ed=fwidth(z);z=smoothstep(1.+ed,1.-ed,z);c=mix(c,cN,z);sp+=z*.4;}
 else if(sp3==3&&(part==2||part==3)){float q=.09*(1.-zig(r.z*2.1+r.y*.8));c=mix(cB,cA,cut(r.y-1.7+.38*r.z+q));c=mix(c,cF,cut(r.y-2.2+.29*r.z+q));sp=.11;}
 /* shion */
 else if(sp3==12&&part==0){vec2 q=vec2(r.x/.98,(r.y-1.8)/1.42);c=mix(c,cW,cut(min((1.-length(q))+.03*zig(atan(q.x,q.y)*5.),r.z-.1)));c=mix(c,cI,cut(.37-r.y));}
 else if(sp3==12&&(part==2||part==3||part==8||part==9)){float h=1.-smoothstep(.1,.2,abs(a.y-.5)),e=smoothstep(.4,.6,a.y)*step(.5,a.z);if(rn.z>.0)c=mix(c,cW,smoothstep(.4,.6,a.z));c=mix(c,cA,e);c=mix(c,cI,h*step(a.z,.5));}
 else if(sp3==12&&part>9)c=mix(mix(cA,c,.25),cI,smoothstep(.42,.58,a.y));
 else if(sp3==12&&part==4){float z=.12*zig(r.y*2.2+r.x*1.5);c=mix(c,cW,cut(-r.z-1.35-.62*smoothstep(.6,2.6,r.y)-.35*smoothstep(2.4,3.6,r.y)*2.+z)*step(r.y,3.05));c=mix(c,cA,cut(a.y-.62+z));}
 else if(sp3==12&&part==7){c=a.y<.25?vec3(.5,.62,.27):a.y<.75?vec3(.45,.58,.25):vec3(.7,.55,.93);sp=.2;}
 /* koki: sisik besar di punggung, surai berujung jingga (menyala saat glow naik) */
 else if(sp3==10&&part==0){float X=abs(r.x),b=min(min(r.z-.35,.64-.12*abs(r.y-2.)-X),r.y-1.15);b=max(b,min(-rn.y-.62,r.y-1.));vec2 q=vec2(r.z,r.y+.45*(1.-abs(rn.x)))*vec2(2.,2.5);float mk=smoothstep(.0,.12,min(min(r.y-1.95-.12*sin(r.z*4.),-.15-r.z),r.z+2.75));float e=9.,sh=0.;for(int i=0;i<2;i++){float ro=floor(q.y)+float(i);vec2 f=vec2(fract(q.x+.5*mod(ro,2.))-.5,q.y-ro);float l=length(f*vec2(1.,.92));if(l<.56&&f.y<=.02){e=abs(l-.5);sh=1.-l;break;}}c*=1.+mk*(.12*sh-.26*smoothstep(.09,.02,e));sp+=mk*.3;g=26.;c=mix(c,cW,cut(b));float k=cut(.36-r.y);c=mix(c,cA,k);sp+=k*.15;}
 else if(sp3==10&&(part==2||part==3))c=mix(c,cI,smoothstep(.42,.58,a.y));
 else if(sp3==10&&(part==4||part==8)){float u=smoothstep(.05,.85,a.y);c=mix(cB,vec3(.99,.73,.6),u);c=mix(c,mix(vec3(1.,.86,.5),vec3(1.,.5,.2),u),glow*(.35+.65*u));sp=.12;}
 else if(sp3==10&&part==7){c=vec3(.88,.66,.28);sp=.8;g=30.;}
 /* mamori: ukiran pusar digambar dari koordinat a.yz */
 else if(sp3==11&&part==0&&a.y>.5){c=cB;sp=.16;}
 else if(sp3==11&&part==0){float X=abs(r.x),b=min(min(r.z-.4,.72-.2*abs(r.y-2.)-X+.07*zig(r.y*2.6)),r.y-1.35);b=max(b,min(-rn.y-.62,r.y-1.1));b=max(b,min(-r.z-2.55,.42-length(vec2(r.x,(r.y-2.)*.8))+.05*zig(r.y*3.)));c=mix(c,cW,cut(b));}
 else if(sp3==11&&(part==2||part==3))sp=.1;
 else if(sp3==11&&(part==4||part==7)){c=cB;sp=.2;vec2 q=(a.yz-.5)/.49;float l=length(q);if(l<1.2){float z=abs(fract(l*1.75-atan(q.y,q.x)/6.2832)-.5);float k=smoothstep(.42,.5,z)*smoothstep(1.02,.9,l);c*=1.+.14*(1.-smoothstep(.0,.35,z))*step(l,1.)-.5*k;}c*=mix(.72,1.,smoothstep(1.3,1.1,l)*0.+1.);}
 else if(sp3==11&&part==8){c=cA;sp=.8;g=30.;vec2 q=(a.yz-.5)/.49;float l=length(q),w=atan(q.y,q.x);float k=max(smoothstep(.07,.02,abs(l-.8)),smoothstep(.07,.02,abs(l-(.4+.26*abs(cos(w*2.5)))))*step(l,.75));c*=1.-.45*k;}
 else if(sp3==11&&part==5){c=mix(cR,vec3(.97,.94,.9),cut(a.y-.5));sp=.1;}
 /* kaede */
 else if(sp3==7&&part==0){float X=abs(r.x),b=min(min(r.z-.3,.66-.1*abs(r.y-2.)-X+.07*zig(r.y*2.6)),r.y-1.2);b=max(b,min(-rn.y-.62,r.y-1.));c=mix(c,cW,cut(b));if(r.z<-.3){vec2 q=vec2(r.z,r.y+.3*(1.-abs(rn.x)));vec2 g=q*vec2(2.,2.6);float ro=floor(g.y);vec2 id=vec2(floor(g.x+.5*mod(ro,2.)),ro);float h=fract(sin(dot(id,vec2(12.99,78.23)))*43758.5);vec2 o=id+.5+(vec2(h,fract(h*9.))-.5)*.3;o.x-=.5*mod(ro,2.);vec2 w=o/vec2(2.,2.6);if(w.y>2.3&&w.x<-.6&&w.x>-2.6)c=mix(c,cW,cut(.11+.035*h-length((q-w)*vec2(.85,1.1))));}float k=cut(.36-r.y);c=mix(c,cA,k);sp+=k*.15;}
 else if(sp3==7&&(part==2||part==3)){c=mix(c,cA*1.4,smoothstep(2.05,2.6,abs(r.x))*.8);c=mix(c,cI,smoothstep(.42,.58,a.y));}
 else if(sp3==7&&part==4)c=mix(c,cW,cut(-2.93-r.z+.12*(r.y-3.)+.04*zig(r.y*3.)));
 else if(sp3==7&&part==7){c=vec3(.9,.68,.3);sp=.75;g=32.;}
 else if(sp3==7&&part==8){c=r.x>0.?vec3(.96,.45,.13):r.x>-1.5?vec3(.86,.2,.19):vec3(.95,.7,.18);sp=.2;}
 /* chitose */
 else if(sp3==8&&(part==2||part==3||part==4||part>9)){float u=a.y,e=abs(a.z*2.-1.);if(u>.48){u=(u-.5)/.45;c=cA*(1.+.35*smoothstep(.14,.0,e));float g=cut(max(e-.86,u-.94)*.5)*smoothstep(.4,.6,u);c=mix(c,cW,g);sp=mix(.2,.6,g);}else{u/=.45;c*=1.-.13*smoothstep(.72,1.,max(e,u*u))*step(.01,u);}}
 else if(sp3==8&&part==0){float k=r.y<.6?1.:cut(.93+.05*zig(atan(abs(r.x)-.57,r.z+.25)*1.3)-r.y);c=mix(c,cI*(1.-.2*smoothstep(.14,.0,abs(fract(r.y*7.)-.5))*step(.22,r.y)),k);vec2 g=vec2(atan(r.x,r.z+.3)*3.2,r.y*3.4);float ro=floor(g.y);float d=abs(length(vec2(fract(g.x+.5*mod(ro,2.))-.5,fract(g.y)-.8))-.52);c*=1.-.09*smoothstep(.09,.02,d)*step(2.,r.y)*smoothstep(2.75,2.6,r.y)*step(.2,r.z);}
 else if(sp3==8&&part==7){c=a.y>.5?vec3(.25,.56,.2):vec3(.42,.26,.17);}
 else if(sp3==8&&part>7){c=vec3(.88,.65,.24);sp=.4;g=26.;if(part==8)c=mix(c,vec3(.45,.3,.1),cut(.035-length((vec2(abs(r.x)-.14,r.y-4.55)))));else c*=.84;}
 /* shigure */
 else if(sp3==9&&part==0){vec2 q=vec2(r.x/1.12,(r.y-2.2)/1.28);c=mix(c,cW,cut(min((1.-length(q)),r.z-.1)));c=mix(c,cA,.8*cut(.2*max(1.-length((r-vec3(-1.02,.85,.25))/vec3(.3,.14,.13)),1.-length((r-vec3(1.05,.8,.25))/vec3(.3,.13,.13)))));}
 else if(sp3==9&&(part==2||part==3)){float h=smoothstep(.4,.6,a.y);c=mix(cB,c,h);sp=mix(.05,.12,h);}
 else if(sp3==9&&part==4){c=cB;sp=.05;float X=abs(r.x);vec2 g=vec2(atan(r.x,r.z)*3.1831,r.y*3.7);float d=9.;for(int i=2;i>=0;i--){float ro=floor(g.y)-float(i)+1.;vec2 f=vec2(fract(g.x+.5*mod(ro,2.))-.5,(g.y-ro)*.5);float l=length(f);if(l<.56&&f.y>=0.)d=abs(fract(l*5.2+.1)-.5);}c=mix(c,vec3(.93,.95,.98),smoothstep(.2,.3,d)*step(d,1.)*step(r.y,1.95)*step(1.2,r.y));c=mix(c,cI,cut(min(r.z-.2,(.55+.22*clamp((3.45-r.y)/2.3,0.,1.)+.2)-X)));}
 else if(sp3==9&&part==7){float t=a.y;if(a.z>.75){c=vec3(.7,.47,.24);sp=.15;}else if(a.z>.25)c=cN*.9;else{bool up=rn.y>0.;c=cN*(up?1.:.72)*(1.-.1*zig(atan(r.x,r.z)*20./6.2832));if(up)c=mix(c,vec3(.97,.95,.96),cut(.055-abs(t-.66)));sp=.12;}}
 /* mikazuki */
 else if(sp3==6&&part==0){float X=abs(r.x),b=min(min(r.z-.3,r.y-1.-1.05*X+.16*zig(r.x*2.6)),1.-X+.1*zig(r.y*2.4));b=max(b,min(-rn.y-.62,r.y-.95));c=mix(c,cW,cut(b));c=mix(c,cA,smoothstep(1.15,.45,r.y+.1*sin(r.z*3.)));c=mix(c,vec3(.98,.82,.42),star(vec2(atan(r.x,r.z)*1.7,r.y)*3.6)*step(r.y,1.25)*step(.3,r.y));}
 else if(sp3==6&&(part==2||part==3)){float t=part==2?r.y-7.05:1.-length(r-vec3(2.55,6.25,-.1));c=mix(c,cA,smoothstep(-.35,.45,t));c=mix(c,vec3(.98,.82,.42),star(r.xy*3.4)*step(-.1,t));c=mix(c,cI,smoothstep(.42,.58,a.y)*step(.0,a.z+.5));}
 else if(sp3==6&&part==4){c=vec3(1.,.93,.66);sp=.1;}
 else if(sp3==6&&part>6){c=vec3(.78,.57,.36)*(1.-.12*smoothstep(.12,.0,abs(fract((part==7&&r.y>2.2?r.x+.2*r.y:r.x*.7+r.z*.6)*3.5+.15*sin(r.y*3.))-.5)));if(part==8)c=mix(c,vec3(1.,.99,.96),cut(.62-length(r.xz))*step(.8,r.y));}
 /* homura */
 else if(sp3==5&&(part==2||part==3)){float zg=zig(r.z*2.6+r.y*.9),q=.1*(1.-zg);float e=r.y+.36*r.z;c=mix(cA,cB,cut(e-1.36+q));c=mix(c,cF,cut(e-1.86+q));float d2=min(abs(e-1.36+q-.0),abs(e-1.86+q));c*=1.-.18*smoothstep(.06,.0,d2);float row=(e-1.95)*2.9;float fx=fract(r.z*2.6+.5*floor(row))-.5;c*=1.-.1*cut(e-1.95)*smoothstep(.1,.02,abs(length(vec2(fx,fract(row)-.75))-.5));sp=mix(.5,.12,cut(e-1.36+q));}
 else if(sp3==5&&part==0){float X=abs(r.x);vec2 q=vec2(r.x/.86,(r.y-1.6)/.98);c=mix(c,cW,smoothstep(-.12,.3,1.-length(q))*smoothstep(.0,.35,r.z)*step(r.y,2.2+.45*X+.12*zig(r.x*3.)));float g=cut(.62+.04*zig(atan(X-.5,r.z+.08)*1.6)-r.y);c=mix(c,cA*(1.-.18*smoothstep(.12,.0,abs(fract(r.y*7.)-.5))*step(.2,r.y)),g);sp+=g*.35;}
 else if(sp3==5&&part==4){float t=a.y,u=a.z*2.-1.;c=mix(cB*vec3(.72,.62,.9),cB,smoothstep(.0,.35,t));c=mix(c,vec3(.93,.42,.2),smoothstep(.45,.82,t));c*=1.-.16*smoothstep(.16,.0,abs(u));float d=length(vec2((t-.79)*9.,u*.95));c=mix(c,vec3(.72,.5,.18),cut(.62-d));c=mix(c,vec3(.95,.76,.36),cut(.42-d));sp=mix(.2,.6,cut(.62-d));}
 else if(sp3==5&&part>6){c=cA;sp=.75;g=30.;if(part==8)c=mix(c,vec3(.45,.3,.1),cut(.045-length(vec2(abs(r.x)-.14,r.y-4.08))));if(part==9)c*=.82;}
 /* naga */
 else if(sp3==4&&part<5){vec3 q=vec3(abs(r.x),r.yz);if(part==0){float w=(.84-.14*smoothstep(1.8,3.2,r.y))*sqrt(max(0.,1.-pow(max(0.,(1.7-r.y)/1.2),2.5))),b=max(min(w-q.x,r.z-.28),min(-rn.y-.55,min(r.y-.5,.75-q.x)));float k=cut(b);float ln=abs(fract((r.z>.2?r.y:r.z)*2.35+.12*q.x*q.x)-.5);vec2 g=vec2(r.z*1.9,r.y*2.3);float ro=floor(g.y);vec2 f=vec2(fract(g.x+.5*mod(ro,2.))-.5,fract(g.y));float sc=abs(length(f*vec2(1.,.8)+vec2(0.,-.62))-.55);float mk=max(blob(q,vec3(1.05,2.2,-.55),vec3(.8,.75,.95)),blob(q,vec3(1.2,1.4,-2.),vec3(.7,.6,.7)));c*=1.-.2*smoothstep(.07,.02,sc)*smoothstep(0.,.12,mk)*step(.55,abs(rn.x));c=mix(c,cW*(1.-.16*smoothstep(.09,.03,ln)),k);float cw=9.;for(int i=0;i<3;i++){float d=float(i)-1.;for(int j=0;j<2;j++)cw=min(cw,length(q-vec3(.82+d*.26,.13,(j==0?.24:-1.94)+(i==1?.6:.52)))-.115);}k=cut(-cw);c=mix(c,cA,k);sp+=k*.3;}
  else if(part==4){float g=max(r.y-2.93,min(.17-q.x,min(r.y-1.98-.3*(-2.6-r.z),r.z+3.24)));c=mix(c,cW,cut(min(min(max(-rn.y-.45,min(-rn.z-.5,-r.z-3.2)),.34-q.x),2.5-r.y)));c=mix(c,cA,cut(g));}
  else c=mix(c,cI,smoothstep(.42,.58,a.y));sp=max(sp,.13);}
 else if(sp3==4&&part==6){vec3 v=normalize(N);float t=dot(v,E);c=mix(vec3(.98,.86,.72),vec3(1.,.98,.94),smoothstep(.2,.95,t))+.06*vec3(sin(v.y*5.),sin(v.x*5.+2.),sin(v.y*4.+4.));sp=.8;g=50.;}
 else if(sp3==4){float an=part==7?cut(min(r.y-6.05-.0*r.x,abs(r.x)-.68)):0.;if(part==7&&r.z>1.35&&r.y<4.35)an=1.;c=mix(cA,vec3(.86,.63,.27),an);sp=mix(.14,.7,an);g=mix(18.,34.,an);}
 else if(part==2||part==3){float s=part==2?-1.:1.;vec3 B=vec3(s*1.2,5.2,-.35),u=vec3(s*.66,2.4,-.1);float L=dot(u,u),h=dot(r-B,u)/L;vec3 d=r-B-u*h;float e=h-.55+.15*zig(atan(d.x,d.z+.1)*1.11);ed=fwidth(e);if(sp3==1)c=mix(c,cA,cut(h-.06+.08*zig(atan(d.x,d.z+.1)*2.)));else if(sp3==2)c=s<0.?cA:cB;else c=mix(c,cA,smoothstep(-ed,ed,e)*(1.-a.y));c=mix(c,cI,smoothstep(.42,.58,a.y));c=mix(c,cW,smoothstep(.3,.5,a.z));}
 else if(part==0){if(sp3==3){vec2 q=vec2(r.x/1.0,(r.y-2.15)/1.32);c=mix(c,cW,cut(min((1.-length(q))+.03*zig(atan(q.x,q.y)*4.),r.z-.1)));c=mix(c,cI,cut(.56+.05*zig(atan(abs(r.x)-.62,r.z+.1)*1.6)-r.y));}if(sp3==2){vec3 q=vec3(abs(r.x),r.yz);float o=max(blob(q,vec3(1.05,2.75,-1.05),vec3(.75,.85,.62)),blob(q,vec3(1.1,2.05,-2.35),vec3(.8,.75,.6)));c=mix(c,cA,cut(o));c=mix(c,cB,cut(max(blob(q,vec3(.7,2.9,-1.9),vec3(.85,.75,.5)),blob(r,vec3(1.1,1.1,.1),vec3(.45,.42,.36)))));}if(cM>.5){float A=atan(r.x,r.z+.1),b=min(min(r.z-.35,r.y-1.02-1.*abs(r.x)+.16*zig(r.x*2.6)),.95-abs(r.x)+.12*zig(r.y*2.4));b=max(b,min(-rn.y-.62,r.y-.95));ed=fwidth(b)+.01;c=mix(c,cW,smoothstep(-ed,ed,b));float s=.86+.13*zig(atan(abs(r.x)-.68,r.z<-.9?r.z+2.1:r.z-.08)*1.6)-r.y;ed=fwidth(s)+.005;c=mix(c,cA,smoothstep(-ed,ed,s));}}
 else if(sp3==3&&part==4){float q=.14*zig(r.x*2.4+.5);c=mix(c,cA,cut(-1.7-r.z+q)*step(.2,abs(r.x)));c=mix(c,cB,cut(-1.95-r.z+q));}
 else if(sp3==3&&part>6){if(part>7){c=vec3(.98,.68,.17);if(part==8){c=mix(c,vec3(.9,.86,.8),cut(r.y-4.5+.35*(r.z-1.6)));c=mix(c,vec3(.35,.32,.32),cut(.06-length(vec2(abs(r.x)-.2,r.y-4.62))));}else c*=.88;sp=.25;g=26.;}}
 else if(part==4&&sp3>0){float A=atan(r.x,r.z+3.3);c=sp3==1?mix(c,cA,cut(r.y-3.85+.45*zig(A*1.12))):mix(cB,cA,cut(r.y-.35*r.z-4.12+.3*zig(A*1.3)));}
 else if(part==4){vec3 d=r-vec3(0.,3.8,-3.5);float e=r.y-4.45+.6*zig(atan(d.x,d.z)*1.12);ed=fwidth(e);c=mix(c,cM>.5?cW:cA,smoothstep(-ed,ed,e));}
 else if(part==7){vec3 q=r-vec3(-.12,6.14,.78),U=normalize(vec3(1.05,.5,-.18)),n0=normalize(vec3(0.,.72,.7)-dot(vec3(0.,.72,.7),U)*U),W=cross(n0,U);float u=dot(q,U),v=abs(dot(q,W));c=vec3(.36,.68,.24);float vn=min(v,abs(fract((u-v*.8)*2.6)-.5)*.5+.02);c*=mix(.74,1.,smoothstep(.0,.05,vn));sp=.12;}
 else if(part==5){c=cR;sp=.1;}
 else if(part==6){c=vec3(.95,.68,.2);sp=.9;g=40.;vec3 d=r-(sp3==7||sp3==10?vec3(0.,2.5,1.24):sp3==9?vec3(0.,2.72,1.42):sp3==8?vec3(0.,2.3,1.16):sp3==5?vec3(0.,2.44,1.2):sp3==12?vec3(0.,2.42,1.14):sp3==3?vec3(0.,2.42,1.32):vec3(0.,1.98,1.5));if(d.z>0.&&(length(d.xy-vec2(0.,-.1))<.07||abs(d.x)<.03&&d.y<-.1))c=vec3(.12,.05,.02);}
 vec3 l=normalize(vec3(-.45,.85,.6)),h=normalize(l+E);float df=dot(n,l)*.5+.5,ao=a.x,fr=pow(1.-max(dot(n,E),0.),3.);
 /* cahaya arena (Hanafuda Fight): lK/lD lampu utama lembut, lF pengisi, lU dari bawah, lR/lQ cahaya tepi dari belakang */
 if(cine>.5){vec3 kd=normalize(lD),kh=normalize(kd+E);float w=clamp(dot(n,kd)*.5+.5,0.,1.);float nl=(part==6||sp>.5)?.35:0.;vec3 L=lF+lK*smoothstep(.12,1.,w)+lU*pow(clamp(.5-n.y*.62,0.,1.),1.6);c*=L*mix(vec3(.5,.42,.5),vec3(1.),ao);if(sp3==6&&part==4)c=mix(c,vec3(1.,.95,.68),glow);float rm=pow(1.-max(dot(n,E),0.),1.7)*smoothstep(-.25,.65,dot(n,normalize(lQ)));c+=lR*rm*(.35+.65*ao)+lK*sp*pow(max(dot(n,kh),0.),g*.6)*ao*(1.+nl);o=vec4(min(c,1.),1.);return;}
 vec3 lit=mix(vec3(.7,.65,.66),vec3(1.05,1.03,1.),df*df*.75+df*.25);c*=lit*mix(vec3(.76,.67,.65),vec3(1.),ao);
 if(sp3==6&&part==4)c=mix(c,vec3(1.,.95,.68)*(.9+.12*ao),glow);c+=vec3(1.,.97,.92)*sp*pow(max(dot(n,h),0.),g)*ao+fr*.06;o=vec4(min(c,1.),1.);}`;
const SV=`#version 300 es
precision highp float;precision highp int;uniform mat4 V;uniform vec4 S;uniform vec3 D;out vec2 u;void main(){u=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec2 q=u*S.zw;float c=cos(D.x),s=sin(D.x);q=vec2(c*q.x+s*q.y,-s*q.x+c*q.y);gl_Position=V*vec4(S.x+q.x,.0,S.y+q.y,1.);}`;
const SF=`#version 300 es
precision highp float;precision highp int;in vec2 u;uniform vec3 D;out vec4 o;void main(){float d=length(u);o=vec4(.08,.0,.01,1.)*D.y*pow(max(1.-d,0.),1.3);}`;
/* ---------- wajah: x -2.3..2.3, y 2.3..6.9 satuan model ---------- */
/* daun maple satuan (dipakai dahi Kaede & daun berguguran) */
const MP=[[0,1],[.18,.5],[.5,.74],[.42,.3],[.96,.3],[.6,-.02],[.72,-.32],[.2,-.3],[.06,-.32],[.05,-.8]],MAPLE=x=>{MP.forEach(p=>x.lineTo(p[0],p[1]));for(let i=MP.length-1;i>0;i--)x.lineTo(-MP[i][0],MP[i][1])};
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
 else if(Q===10){x.fillStyle=A;for(let i=0;i<5;i++){x.save();x.translate(0,5.2);x.rotate(i*Math.PI*2/5);x.beginPath();x.moveTo(0,.03);x.bezierCurveTo(-.2,.1,-.17,.27,-.07,.35);x.lineTo(0,.29);x.lineTo(.07,.35);x.bezierCurveTo(.17,.27,.2,.1,0,.03);x.fill();x.restore()}P('M0 5.2L0 5.31M0 5.2L.1 5.23M0 5.2L-.1 5.23M0 5.2L.07 5.11M0 5.2L-.07 5.11',0,'#ffe9d2',.025);both(()=>{x.fillStyle='#fffaf0';x.beginPath();x.ellipse(.82,5.17,.18,.1,.2,0,7);x.fill();blush();blush()})}
 else if(Q===12){const g=x.createLinearGradient(0,5.5,0,4.75);g.addColorStop(0,'#6a35b8');g.addColorStop(1,'#8d62d6');x.fillStyle=g;for(const a of[0,.85,-.85]){x.save();x.translate(Math.sign(a)*.07,5);x.rotate(-a);x.beginPath();const l=a?.44:.66;x.moveTo(0,0);x.bezierCurveTo(-.2,l*.4,-.14,l*.8,0,l);x.bezierCurveTo(.14,l*.8,.2,l*.4,0,0);x.fill();x.restore()}both(()=>{P('M.62 4.92Q.8 5.02 .98 4.98',0,'rgba(140,116,160,.6)',.06);x.save();x.translate(0,.35);blush();blush();x.restore()})}
 else if(Q===11){both(()=>{x.save();x.translate(.02,.3);blush();blush();x.restore()})}
 else if(Q===7){x.fillStyle=A;x.beginPath();x.save();x.translate(0,5.42);x.scale(.44,.46);MAPLE(x);x.restore();x.fill();both(blush)}
 else if(Q===6){x.save();x.beginPath();x.arc(0,5.2,.4,0,7);x.clip();x.fillStyle=A;x.beginPath();x.arc(0,5.2,.4,0,7);x.arc(.05,5.34,.31,0,7,true);x.fill('evenodd');x.restore();both(()=>{P('M.62 5.0C.6 4.9 .72 4.84 .86 4.88C1.0 4.93 1.0 5.04 .88 5.07C.76 5.1 .64 5.1 .62 5.0Z','#fff4e6');blush()})}
 else if(Q===9){both(()=>{x.save();x.translate(.2,1.32);blush();blush();x.restore();x.fillStyle='#3d6a1c';x.beginPath();x.ellipse(.24,4.98,.05,.065,-.3,0,7);x.fill()})}
 else if(Q===8)both(()=>{x.save();x.translate(-.22,1.02);x.globalAlpha=.7;blush();x.restore()})
 else if(Q===5){P('M0 5.42C.14 5.18 .13 5.02 0 4.88C-.13 5.02 -.14 5.18 0 5.42Z',A);both(()=>{P('M.32 5.14C.17 5.08 .11 4.98 .14 4.88C.27 4.9 .34 5.0 .32 5.14Z',A);P('M.68 5.04C.5 5.06 .42 4.96 .42 4.84C.58 4.82 .68 4.9 .68 5.04Z','#d3a54a');x.save();x.translate(-.2,.24);blush();x.restore()})}
 else if(Q===4){P('M0 6.05C.16 5.78 .15 5.52 0 5.38C-.15 5.52 -.16 5.78 0 6.05Z',A);both(()=>P('M.4 5.72C.22 5.66 .15 5.52 .2 5.4C.35 5.42 .43 5.54 .4 5.72Z',A))}
 else{P('M0 5.64C.17 5.38 .16 5.14 0 4.98C-.16 5.14 -.17 5.38 0 5.64Z',A);
 both(()=>{P('M.4 5.34C.2 5.3 .15 5.16 .2 5.03C.36 5.06 .43 5.18 .4 5.34Z',A);P('M.86 4.96C.58 4.96 .46 4.84 .54 4.66C.72 4.58 .86 4.72 .86 4.96Z',A);
  P('M1.2 3.6C1.42 3.58 1.6 3.68 1.74 3.88C1.56 3.78 1.4 3.7 1.2 3.6ZM1.22 3.4C1.42 3.34 1.58 3.4 1.7 3.52C1.52 3.48 1.4 3.46 1.22 3.4Z',A,A,.06);
  const g=x.createRadialGradient(1.2,3.45,0,1.2,3.45,.42);g.addColorStop(0,'rgba(255,140,130,.34)');g.addColorStop(1,'rgba(255,140,130,0)');x.fillStyle=g;x.fillRect(.7,3,1,.9)});}
 const EY='M.56 4.14C.58 4.44 .78 4.6 1.02 4.59C1.28 4.58 1.45 4.47 1.52 4.36C1.52 4.02 1.4 3.76 1.18 3.7C.84 3.62 .55 3.78 .56 4.14Z';
 const RE=Q>3,E2=RE?'M.58 4.12C.58 4.46 .78 4.62 1.02 4.62C1.28 4.62 1.47 4.44 1.47 4.12C1.47 3.8 1.26 3.64 1.02 3.64C.78 3.64 .58 3.8 .58 4.12Z':EY;
 const EO=f=>both(()=>{if(Q===9)x.translate(.18,1.24);if(Q===8){x.translate(.79,4.86);x.scale(.76,.76);x.translate(-1.02,-4.12);if(!name||name==='brave'||name==='wide')P('M1.3 4.54L1.6 4.68L1.46 4.36Z',INK,INK,.05)}if(Q===3)x.translate(-.12,.34);if(Q===7||Q>9){x.translate(-.1,.3);x.translate(1.02,4.12);x.scale(.9,.94);x.translate(-1.02,-4.12);if(!name||name==='brave'||name==='wide')P('M1.36 4.5L1.62 4.66M1.42 4.38L1.7 4.46',0,INK,.06)}if(Q===5){x.translate(-.04,.72);x.scale(.86,.86)}if(Q===4){x.translate(.13,.88);x.scale(.92,.92)}f()}),eye=()=>{if(Q===9){const E=(X,Y,a,c)=>{x.fillStyle=c;x.beginPath();x.arc(X,Y,a,0,7);x.fill()};E(1.02,4.12,.5,'#7a4a12');const g=x.createRadialGradient(1.02,4.12,.3,1.02,4.12,.48);g.addColorStop(0,'#b9771a');g.addColorStop(1,'#f2bd3e');E(1.02,4.12,.46,g);E(1.0,4.12,.34,'#0d0a0c');E(.9,4.25,.1,'#fff');x.globalAlpha=.5;E(1.12,3.98,.05,'#fff');x.globalAlpha=1;return}if(Q===3){x.translate(-.03,0);const E=(X,Y,a,b,c)=>{a*=1.08;b*=1.08;x.fillStyle=c;x.beginPath();x.ellipse(X,Y,a,b,0,0,7);x.fill()};E(1.01,4.12,.46,.5,INK);E(1.01,4.12,.4,.44,'#fff');const g=x.createLinearGradient(0,4.5,0,3.7);g.addColorStop(0,'#120a0b');g.addColorStop(.5,'#241312');g.addColorStop(1,'#b05a20');E(.96,4.1,.32,.4,g);E(.96,4.16,.2,.24,'#120a0b');E(.88,4.28,.115,.115,'#fff');return}const O=Q?INK:A;if(Q===5)P('M.5 4.1C.52 4.52 .76 4.72 1.04 4.72C1.3 4.71 1.44 4.6 1.62 4.56C1.58 4.4 1.58 4.3 1.54 4.1Z','#d3a54a');P(E2,O,O,Q===1?.06:RE?.07:.1);if(!Q)P('M1.4 4.5C1.52 4.52 1.62 4.58 1.7 4.66C1.68 4.44 1.62 4.24 1.52 4.08Z',O,O,.03);P(E2,Q===2?'#ffe7b0':'#fff');
  x.save();x.clip(new Path2D(E2));const g=x.createLinearGradient(0,4.6,0,3.65);g.addColorStop(0,'#120a0b');g.addColorStop(Q?.42:.55,Q===5?'#35175e':Q===6?'#5e1426':'#241312');g.addColorStop(1,['#6a3a2b','#a8501c','#d08a1e','#a8501c','#d9901f','#8a4fd0','#d23a5c','#8a4a22','#9a5426','#9a5426','#9a5426','#d79a1c','#7d4aa6'][Q]);x.fillStyle=g;x.beginPath();x.ellipse(.96,4.12,RE?.38:.44,RE?.46:.52,0,0,7);x.fill();x.restore();
  P(RE?'M.56 4.2C.62 4.5 .8 4.66 1.03 4.66C1.28 4.66 1.44 4.5 1.5 4.3L1.64 4.38':'M.55 4.2C.62 4.48 .8 4.62 1.03 4.61C1.27 4.6 1.44 4.5 1.56 4.38',0,INK,RE?.09:.1);x.fillStyle='#fff';x.beginPath();x.arc(.84,4.3,.125,0,7);x.fill();x.globalAlpha=.75;x.beginPath();x.arc(1.1,3.9,.06,0,7);x.fill();x.globalAlpha=1};
 const smile=()=>Q===9?lebar(0):Q===5||Q===8||(Q===11?(P('M-.78 3.72C-.62 3.48 -.2 3.5 0 3.72C.2 3.5 .62 3.48 .78 3.72M0 3.72L0 3.9',0,'#4a3230',.055),both(()=>P('M.38 3.57L.56 3.57L.48 3.38Z','#fffdf6','#4a3230',.025))):Q===7||Q===10||Q===12?P('M-.42 3.56C-.34 3.42 -.1 3.42 0 3.54C.1 3.42 .34 3.42 .42 3.56M0 3.54L0 3.76',0,'#6b3f2c',.05):Q===4?P('M-.82 3.74C-.6 3.5 -.25 3.6 0 3.6C.25 3.6 .6 3.5 .82 3.74',0,'#173a70',.06):Q===3||P('M-.46 3.32C-.36 3.14 -.1 3.12 0 3.3C.1 3.12 .36 3.14 .46 3.32',0,'#5d3a39',.065)),lebar=h=>{const p=new Path2D(`M-1.3 4.44C-.9 4.3 -.5 4.36 0 4.38C.5 4.36 .9 4.3 1.3 4.44C1.1 ${4.05-h} .6 ${3.92-h} 0 ${3.92-h}C-.6 ${3.92-h} -1.1 ${4.05-h} -1.3 4.44Z`);x.fillStyle='#571019';x.fill(p);x.save();x.clip(p);x.fillStyle='#e9707a';x.beginPath();x.ellipse(0,3.88-h,.62,.24+h*.4,0,0,7);x.fill();x.restore();x.strokeStyle='#3d6a1c';x.lineWidth=.05;x.beginPath();x.moveTo(-1.36,4.47);x.bezierCurveTo(-.9,4.3,-.5,4.36,0,4.38);x.bezierCurveTo(.5,4.36,.9,4.3,1.36,4.47);x.stroke()},open=(h)=>{if(Q===9)return lebar(h);if(Q===3||Q===5||Q===8)return;x.save();if(Q===4){x.translate(0,.36);x.scale(1.35,1)}if(Q===7)x.translate(0,.2);if(Q===10||Q===12)x.translate(0,.3);if(Q===11){x.translate(0,.05);x.scale(1.45,1.1)}P(`M-.36 3.36C-.12 3.28 .12 3.28 .36 3.36C.38 ${3.1-h} .2 ${2.95-h} 0 ${2.95-h}C-.2 ${2.95-h} -.38 ${3.1-h} -.36 3.36Z`,'#7c1518',INK,.07);x.fillStyle='#ff8d88';x.beginPath();x.ellipse(0,3.05-h,.17,.1,0,0,7);x.fill();x.restore()};
 const arc=(d)=>EO(()=>P(d,0,Q===1?'#ffeccf':INK,.15));
 if(name===''){EO(eye);smile()}
 if(name==='blink'){arc('M.56 4.12C.8 3.88 1.25 3.9 1.5 4.18');smile()}
 if(name==='happy'){arc('M.55 3.98C.75 4.5 1.28 4.5 1.5 4.02');open(.12)}
 if(name==='yawn'){arc('M.56 4.12C.8 3.88 1.25 3.9 1.5 4.18');open(.28)}
 /* brave: semangat (Koi-Koi-mu sendiri). wide: kaget lucu, mata tetap berkilau */
 const brow=d=>Q===4||EO(()=>P(d,0,Q===1?'#ffeccf':INK,.1));
 if(name==='brave'){EO(eye);brow('M.6 4.72L1.3 5.0');open(.02)}
 if(name==='wide'){EO(()=>{x.translate(1.02,4.15);x.scale(1.1,1.16);x.translate(-1.02,-4.15);eye()});brow('M.74 5.0Q1.02 5.16 1.32 5.04');if(!burung(Q)){if(Q===9)x.translate(0,.98);x.fillStyle='#7c1518';x.strokeStyle=INK;x.lineWidth=.06;x.beginPath();x.ellipse(0,Q===4?3.6:3.16,.12,.14,0,0,7);x.fill();x.stroke()}}
 if(name==='sad'){arc('M.56 4.2C.8 3.94 1.25 3.9 1.5 4.05');EO(()=>P('M.6 4.72L1.2 4.5',0,INK,.09));burung(Q)||P(Q===9?'M-1.0 4.12C-.6 4.4 .6 4.4 1.0 4.12':Q===4?'M-.4 3.54C-.2 3.7 .2 3.7 .4 3.54':'M-.28 3.16C-.14 3.34 .14 3.34 .28 3.16',0,INK,.08);P('M1.5 3.9C1.36 3.66 1.36 3.5 1.5 3.48C1.64 3.5 1.64 3.66 1.5 3.9Z','#7cc8f2')}
 return c}
/* ---------- berkas model (sekali per halaman) ---------- */
const FILES=['rubah.bin?v=3','tanuki.bin?v=1','kucing.bin?v=1','parrot.bin?v=1','naga.bin?v=1','homura.bin?v=1','kelinci.bin?v=1','rusa.bin?v=1','bangau.bin?v=1','katak.bin?v=1','kirin.bin?v=1','komainu.bin?v=1','momonga.bin?v=1'],spOf=c=>(COLORS[c]||COLORS.putih).sp||0,model=sp=>fetch('pet/'+FILES[sp]).then(r=>{if(!r.ok)throw Error(FILES[sp]);return r.arrayBuffer()});
/* mesin WebGL satu pet. Partikel (api, kilau, daun) digambar di kanvas 2D kecil di atasnya, yang baru dibuat kalau dipakai */
let EN=null;
function engine(){
 const cv=document.createElement('canvas');cv.width=cv.height=2;const gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});if(!gl)throw Error('webgl');
 const prog=(v,f)=>{const p=gl.createProgram();[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(([t,s])=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)});gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('shader '+(gl.getProgramInfoLog(p)||'')+[...gl.getAttachedShaders(p)].map(s=>gl.getShaderInfoLog(s)).join());const u={};return{p,u:n=>n in u?u[n]:u[n]=gl.getUniformLocation(p,n)}};
 const PR=prog(VS,FS),PS=prog(SV,SF),MD={};
 /* model diunduh hanya kalau jenisnya dipakai, lalu langsung pindah ke GPU */
 const load=sp=>MD[sp]=MD[sp]||model(sp).then(bin=>{const D=new DataView(bin),PT=[];let q=8;
 for(let i=0,k=D.getUint32(4,true);i<k;i++){const nv=D.getUint32(q,true),ni=D.getUint32(q+4,true);q+=8;const a=gl.createVertexArray(),lk=Math.max(1,nv/(i?160:420)),tit=[];if(i<2)for(let j=0;j<nv;j+=lk){const z=q+(j|0)*16;tit.push([0,2,4].map(k=>D.getInt16(z+k,true)/3000).concat([6,7,8,9].map(k=>D.getUint8(z+k)/255)))}gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(bin,q,nv*16),gl.STATIC_DRAW);
  [[0,3,gl.SHORT,0],[1,4,gl.UNSIGNED_BYTE,6],[2,3,gl.BYTE,10],[3,3,gl.UNSIGNED_BYTE,13]].forEach(([l,n,t,f])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,t,true,16,f)});q+=nv*16;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(bin,q,ni*2),gl.STATIC_DRAW);q+=ni*2+(ni%2)*2;PT.push([a,ni,tit])}
  gl.bindVertexArray(null);return PT},e=>{delete MD[sp];throw e});
 const VE=gl.createVertexArray(),TX={},pets=new Set();
 const tex=(n,c,C,z)=>{const K=n+c+z;if(TX[K])return TX[K];const t=TX[K]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,face(n,C,z));gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t};
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();if(EN&&EN.cv===cv)EN=null;[...pets].forEach(f=>f('hilang'))});
 return{cv,gl,PR,PS,load,VE,tex,pets,
  drop(f){pets.delete(f);if(pets.size)return;if(EN&&EN.cv===cv)EN=null;const e=gl.getExtension('WEBGL_lose_context');if(e)e.loseContext()}}}
async function make(box,o={}){HPO_PET.css();const sen=!!o.drive,/* tiap pet punya mesin WebGL sendiri yang langsung tampil di layar: menyalinnya ke kanvas 2D tiap gambar adalah bagian terberat, juga saat meja diam */e0=EN=engine(),{gl,PR,PS,VE}=e0,hold=()=>{};e0.pets.add(hold);let PT;try{PT=await e0.load(spOf(o.color))}catch(e){e0.drop(hold);throw e}if(gl.isContextLost())throw Error('konteks');
 const el=document.createElement('button');el.type='button';el.className='pet pet3';el.setAttribute('aria-label',o.label||'Pet');const cv=e0.cv;cv.style.cssText='position:absolute;left:0;width:100%;height:135%;top:-35%;pointer-events:none';el.appendChild(cv);let X2=null,XK=null,Xisi=false;const xBuka=()=>{if(!XK){XK=document.createElement('canvas');XK.style.cssText=cv.style.cssText;cv.after(XK);X2=XK.getContext('2d')}if(XK.width!==cv.width||XK.height!==cv.height){XK.width=cv.width;XK.height=cv.height}else X2.clearRect(0,0,XK.width,XK.height);Xisi=true},xTutup=()=>{if(Xisi){Xisi=false;X2.clearRect(0,0,XK.width,XK.height)}};let want,CN=COLORS[o.color]?o.color:'putih',C=COLORS[CN];
 const SZ=o.size||112,rg=o.range||(()=>({w:Math.max(0,box.clientWidth-SZ),y:()=>0,s:()=>1}));el.style.cssText=`position:absolute;left:0;top:0;width:${SZ}px;height:${SZ}px;will-change:transform;transform-origin:50% 87%;pointer-events:none`;/* yang bisa diketuk hanya badannya, supaya bar nama di belakangnya tetap bisa diketuk */const hit=document.createElement('span');hit.style.cssText='position:absolute;left:14%;right:14%;top:30%;bottom:4%;pointer-events:auto';el.appendChild(hit);
 const dpr=Math.min(o.dpr||2.5,Math.max(2,devicePixelRatio||1)),FS_=SZ*dpr>300?512:256,ukuran=d=>{const w=Math.round(SZ*d),h=Math.round(SZ*d*1.35);if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h};ukuran(dpr);/* ruang di atas untuk lompat */box.appendChild(el);
 /* ---------- keadaan ---------- */
 let tilt=CAMS[o.cam||cam0()],mood='',dead=false,off=false,raf=0,fc='',fU=0,x=o.x==null?.06:o.x,tx=null,run=1,act='sit',aU=0,ph=0,last=0,lastT=performance.now(),spin=0,taps=0,tapT=0,seen=performance.now(),blink=0;
 /* pose sekarang (S) mengejar tujuan (G) */
 const S={um:0,fo:1,ol:0,sit:1,lie:0,yaw:.35,hp:0,hy:0,hz:0,ear:0,tx:0,puff:0,walk:0,cr:0,pw:0,dr:0,wg:0,gl:0},G={...S};let jaw=0;let gU=0;let hops=[];
 const W=()=>Math.max(1,rg().w),setF=(f,ms)=>{fc=f;fU=performance.now()+ms};
 const rest=()=>act==='sleep'?'blink':o.drive&&act==='sad'?'sad':{koi:'brave',sad:'sad',ko:'sad'}[mood]||'';
 const go=(u,v=1)=>{tx=cl(u);run=v;act='walk'},stay=(a,ms)=>{act=a;tx=null;aU=performance.now()+ms;G.yaw=cl((.5-x)*.9+R(-.35,.35),-.7,.7)};
 const hop=(h,d,n=1,sp=0)=>{const t=performance.now();hops=[];for(let i=0;i<n;i++)hops.push({t:t+i*d,d,h,sp:i===n-1?sp:0})};
 /* apa berikutnya */
 function next(t){if(mood==='sad'||mood==='ko'){stay('sad',9e9);G.yaw=x<.5?1.05:-1.05;return}
  /* koi = kamu Koi-Koi: semangat, melompat kecil. waspada = lawan Koi-Koi: siaga, menatap */
  if(mood==='koi'){const r=Math.random();if(r<.5)go(x<.5?R(.6,1):R(0,.4),1.5);else{stay('stand',R(1500,2800));if(r>.75)hop(.7,420,2)}return}
  if(mood==='waspada'){Math.random()<.3?go(cl(x+R(-.3,.3)),1.2):stay('stand',R(2000,4000));return}
  if(t-seen>45000){stay('sleep',9e9);G.yaw=x<.5?1.1:-1.1;return}
  if(C.sp===6&&act==='sit'&&Math.random()<.4){stay('sit',4600);gU=t+4200;eye=false;G.hy=0;G.yaw=x<.5?.7:-.7;lookU=t+4400;return}
  const r=Math.random();if(act!=='walk'&&r<.6){let u=R(0,1);if(Math.abs(u-x)<.2)u=x<.5?x+R(.25,.5):x-R(.25,.5);if(layang(C.sp)&&PW>90&&Math.random()<.3)return fly(u);go(u,Math.random()<.2?1.8:1)}else if(r<.85)stay('sit',R(4000,8000));else stay('stand',R(1800,3500))}
 function step(t,dt){const w=W();
  if(tx!=null){const d=(tx-x)*w,v=26*run*SZ/112,s=Math.sign(d);G.yaw=s*1.32;const al=Math.abs(S.yaw-G.yaw)<.9?1:.15;if(Math.abs(d)<=v*dt){x=tx;next(t)}else{x+=s*v*dt*al/w;ph+=v*dt*al*.17*112/SZ;S.walk+=(1-S.walk)*Math.min(1,dt*8)}}
  else{S.walk+=(0-S.walk)*Math.min(1,dt*8);if(t>aU)next(t)}
  const busy=hops.length&&t<hops[hops.length-1].t+hops[hops.length-1].d;
  const a=busy&&act!=='walk'?'stand':act;G.sit=a==='sit'?1:0;if(C.sp===9){G.um=a==='sad'?1:0;G.fo=a==='sleep'?1:0;spV+=((t<gU?15:busy?5:.35)-spV)*(1-Math.exp(-dt*4));spA=(spA+spV*dt)%6.2832;if(a==='sad'&&!FP.some(p=>p.k===3&&p.y<0))rainU=t+900}G.ol=C.sp===8&&!busy&&tx==null&&(a==='stand'||a==='sit'&&!mood)&&t>=gU?1:0;if(C.sp===8&&a==='sit')G.sit=0;G.lie=a==='sleep'||a==='sad'?1:0;G.ear=mood==='waspada'?.22:a==='sad'?1:a==='sleep'?.35:0;G.tx=a==='sad'||a==='sleep'?-1:mood==='koi'?.45:0;{const g=t<gU&&(act==='sit'||layang(C.sp));G.pw=g&&C.sp===2?1:0;G.dr=g&&(C.sp===1||C.sp===6&&act==='sit')?1:0;G.gl=(C.sp===10?t<sparkU:fc==='happy'||t<gU)?1:0;if(layang(C.sp)){const w=busy||t<gU||fc==='happy'?1:0;S.wg+=(w-S.wg)*(1-Math.exp(-dt*(w?16:7)));G.wg=S.wg}else G.wg=0;if(!g&&act==='sit'&&!mood&&C.sp&&C.sp<4&&t>blink&&Math.random()<.25&&aU-t>2600)gU=t+2400}
  if(t>lookU){lookU=t+R(1600,4200);const c=a==='sit'||a==='stand';eye=c&&Math.random()<.6;G.hy=c?R(-.5,.5):0;G.hz=c&&Math.random()<(eye?.5:.25)?R(-.24,.24):0;G.hp=0}
  /* menatap pemain: kepala dan badan menghadap kamera, dagu naik sebanyak kemiringan kamera */
  if(eye&&(a==='sit'||a==='stand')&&fc!=='yawn'){G.yaw=cl(G.yaw,-.55,.55);G.hy=-S.yaw;G.hp=-tilt*.9}
  if(a==='sad'){G.hp=.02;G.hy=-S.yaw*.8;G.hz=S.yaw>0?.14:-.14}if(a==='sleep'){G.hp=.12;G.hy=-S.yaw*.55;G.hz=S.yaw>0?.2:-.2}if(a==='walk')G.hy*=.5;
  const k=1-Math.exp(-dt*7);if(t<bowU){G.hp=C.sp===11?-.1:.62;G.cr=1.1}else if(!S.lie&&!eye&&fc!=='yawn'&&a!=='sad'&&a!=='sleep')G.hp=-tilt*.7;for(const n in G)if(n!=='walk')S[n]+=(G[n]-S[n])*(n==='yaw'?1-Math.exp(-dt*6):k);
  if(!fc&&(mood==='koi'||!rest())&&t>blink){blink=t+R(1800,5200);setF('blink',130)}if(fc&&t>fU)fc='';
  if((a==='sit'||a==='stand')&&!mood&&Math.random()<dt*.035){setF('yawn',1500);G.hp=-.28;lookU=t+1500}}
 let lookU=0,eye=false;
 /* o.drive (Tarung Pet, tarungpet.js): tempat, arah, dan gerak ditentukan pemakainya: {x,y,s,z,yaw,run,act,face,crouch,wg (sayap terbuka 0–1),dr (tepuk perut, Donguri duduk),um us (payung Shigure tegak, laju putarnya),rot (putar), sq (gepeng/molor), air (kaki terlipat, tanpa bayangan), p (pose bebas berkaki empat, radian: spin putar badan, up angkat badan depan, nd kepala menunduk+/mendongak-, hy tengok, hz miring, fl fr kaki depan, bl br kaki belakang, tl ekor naik, tw ekor ke samping, ln rebah ke samping (radian, tanda = arah), kl kaki lemas jatuh, jk jongkok 0-1 telapak tetap di tanah, mg terbang: up berputar di titik tengah badan)}. Tanpa o.drive tidak ada yang berubah */
 const NOL={spin:0,up:0,nd:0,hy:0,hz:0,fl:0,fr:0,bl:0,br:0,tl:0,tw:0};let DV=null;function stepD(t,dt,dd){const d=DV=dd||o.drive(t);act=d.act;const a=hops.length&&act!=='sad'?'stand':act;G.sit=a==='sit'?1:0;G.lie=a==='sad'?1:0;G.ear=d.ear!=null?d.ear:a==='sad'?1:d.face==='wide'?.6:0;G.tx=a==='sad'?-1:d.face==='brave'?.45:0;G.cr=d.crouch||0;G.wg=d.wg||0;G.dr=d.dr||0;if(C.sp===9){G.um=d.um||0;G.fo=0;spA=(spA+(d.us||0)*dt)%6.2832}G.hp=-tilt*.35;G.hy=0;G.hz=0;let q=(d.yaw-S.yaw)%6.2832;if(q>3.1416)q-=6.2832;if(q<-3.1416)q+=6.2832;S.yaw+=q*(1-Math.exp(-dt*11));const k=1-Math.exp(-dt*11);for(const n in G)if(n!=='walk'&&n!=='yaw')S[n]+=(G[n]-S[n])*k;S.walk+=(Math.min(1,d.run)-S.walk)*k;ph+=d.run*dt*13;if(fc&&t>fU)fc='';if(!fc||fc==='blink'){if(d.face){fc=d.face;fU=t+60}else if(!fc&&act!=='sad'&&t>blink){blink=t+R(1800,5200);setF('blink',130)}}}
 /* ---------- gambar ---------- */
 let kpl=0;const E=[0,0,1],legs=[[-.66,1.75,.1],[.66,1.75,.1],[-.72,1.45,-2.05],[.72,1.45,-2.05]];
 /* tempat di layar: rg() memberi lantai {l,w,y,s,k}. k berganti (kartu <-> bar nama) = lompat pindah; l/w berubah (kartu berkurang) = tetap di tempat selama masih ada lantai */
 let DX=null,DY=0,DS=1,DA=0,PK,PL,PW,J=null,pt=0;
 /* jurus, terpental, menang, KO (petjurus.js; o.jurus): menimpa gerak biasa selama berlangsung. SX/SY geser px, SR putar */
 let SH=null,SX=0,SY=0,SR=0;const lantai=()=>{const r=rg(),l=r.l||0,ft=SZ*.87,f=r.fx||[SZ*.8,SZ*.3];return{x:l+x*r.w+SZ/2,y:r.y(x)+ft,lantai:X=>r.y(cl((X-SZ/2-l)/Math.max(1,r.w)))+ft,fx:f}};
 const endS=()=>{if(!SH)return;SH.s.end();SH=null;DV=null;SX=SY=SR=0;G.wg=G.dr=G.um=G.gl=0;fc='';if(mood!=='ko'){stay('stand',1400);eye=true;lookU=performance.now()+1400}};
 const show=k=>{if(!o.jurus||!window.HPO_PETJ||!HPO_PETJ.ada(CN)||off||SH&&SH.s.kind==='ko')return false;endS();hops=[];tx=null;J=null;gU=sparkU=fireU=bowU=0;const r=rg();SH={t:performance.now(),s:HPO_PETJ.show(k,CN,{box,before:el,K:()=>SZ*.3*rg().s(x),range:lantai,dir:(r.l||0)+x*r.w+SZ/2<box.clientWidth/2?1:-1})};if(o.play&&(k==='yaku'||k==='win'||k==='juara'))o.play(HPO_PETJ.SUARA[CN],5);else if(o.play&&k==='ko')o.play('konSad');return true};
 function stepS(t,dt){const u=(t-SH.t)/1000;if(u>SH.s.d){endS();return step(t,dt)}const d=SH.s.f(u,dt),h=SZ*DS*.3;stepD(t,dt,d);G.gl=d.gl;SR=d.rot;SX=d.ox-h*Math.sin(d.rot);SY=d.oy-h+h*Math.cos(d.rot)}
 let ZI=null,TF='';function place(t){if(o.drive){const d=o.drive(t);if(ZI!==d.z)el.style.zIndex=ZI=d.z;el.style.transform=`translate(${(d.x-SZ/2).toFixed(1)}px,${(d.y-SZ*.87).toFixed(1)}px) rotate(${(d.rot||0).toFixed(3)}rad) scale(${d.s.toFixed(3)})`;return}const r=rg(),l=r.l||0,dt=Math.min(.1,(t-pt)/1000);pt=t;
  if(DX===null){DX=l+x*r.w;DY=r.y(x);DS=r.s(x);PK=r.k;PL=l;PW=r.w}
  const mv=r.k!==PK;if(mv||l!==PL||r.w!==PW){const u=cl((DX-l)/Math.max(1,r.w)),d=l+u*r.w-DX;PK=r.k;PL=l;PW=r.w;if(mv||Math.abs(d)>12){const D=(mv?760:420)*(layang(C.sp)?1.45:1);x=mv&&r.w>60?cl(u,.08,.92):u;tx=null;if(act==='walk'||act==='sleep')stay('stand',D+900);hop(mv?.9:.5,D);J={t,D,x:DX,y:DY,s:DS};const q=l+x*r.w-DX;if(Math.abs(q)>8){G.yaw=Math.sign(q)*1.1;eye=false;lookU=t+D}}else x=u}
  const X=l+x*r.w,Y=r.y(x),Z=r.s(x);
  if(J){const u=cl(((t-J.t)/J.D-.18)/.62),e=u*u*(3-2*u);DX=mix(J.x,X,e);DY=mix(J.y,Y,Math.sin(e*Math.PI/2));DS=mix(J.s,Z,e);DA*=.8;if(t-J.t>J.D)J=null}
  else{const k=1-Math.exp(-dt*16);DX+=(X-DX)*(act==='walk'?1:k);DY+=(Y-DY)*k;DS+=(Z-DS)*k;const h=9/Math.max(30,r.w),a=r.w>30?Math.atan2(r.y(cl(x+h))-r.y(cl(x-h)),(cl(x+h)-cl(x-h))*r.w):0;DA+=(cl(a,-.17,.17)-DA)*k}
  const tf=`translate(${(DX+SX).toFixed(1)}px,${(DY+SY).toFixed(1)}px) rotate(${(DA+SR).toFixed(3)}rad) scale(${DS.toFixed(3)})`;if(tf!==TF)el.style.transform=TF=tf}
 /* partikel: api (naga), bara (Homura), kilau (Mikazuki). Digambar di kanvas 2D di atas pet */
 let spA=0,spV=0,rainU=0,bowU=0,fireU=0,fireS=0,sparkU=0,FP=[],fpT=0;
 function fx(t,V,neck,body,root){if(C.sp<4&&!FP.length)return xTutup();const dt=Math.min(.05,(t-fpT)/1000);fpT=t;const w=cv.width,h=cv.height,u=w/10.6,pj=(m,p)=>{const q=mul(V,mul(m,T(...p)));return[(q[12]+1)/2*w,(1-q[13])/2*h]};
  if(FP.length<90){if(t<rainU&&Math.random()<.6){const p=pj(root,[R(-4.5,4.5),12,0]),q=pj(root,[0,-.2,0]);const X=p[0],n=Math.abs(X-w/2)<2.7*u?pj(root,[0,8.1,0])[1]:q[1],v=17*u;FP.push({x:X,y:0,vx:0,vy:v,t:0,l:Math.max(.05,n/v),s:.5,g:0,k:3})}
   if(C.sp===9&&t<sparkU&&spV>5){const a=R(0,6.283),p=pj(M(body,T(-1.0,6.2,-2.2)),[Math.cos(a)*2.6,Math.sin(a)*1.7,0]);FP.push({x:p[0],y:p[1],vx:Math.cos(a)*4*u,vy:-Math.sin(a)*3*u-1.5*u,t:0,l:R(.35,.6),s:R(.1,.17),g:0,k:4})}
   if(C.sp===4&&t<fireU&&t>fireS){const a=pj(neck,[0,3.75,2.3]),b=pj(neck,[0,3.45,4.2]),dx=b[0]-a[0],dy=b[1]-a[1];for(let i=0;i<3;i++){const v=R(1.1,1.9);FP.push({x:a[0]+R(-.1,.1)*u,y:a[1]+R(-.1,.1)*u,vx:dx*v,vy:dy*v+R(-1,.6)*u,t:0,l:R(.32,.6),s:R(.35,.6),g:1.5,k:0})}}
   if(C.sp!==9&&t<sparkU&&Math.random()<(C.sp===7||C.sp===12?.3:.75)){const p=C.sp===5?pj(body,Math.random()<.6?[R(-3,3),R(1.6,3),R(-1,0)]:[R(-1.6,1.6),R(.2,1),-2.4]):C.sp===7||C.sp===12?pj(root,[R(-3.4,3.4),R(6,9.5),0]):C.sp===4?pj(root,[R(-2,2),R(1,7),1]):pj(body,[R(-1.6,1.6),R(2,4),-2.6]);if(C.sp===10&&Math.random()<.6){const q=pj(neck,[R(-1.6,1.6),R(5.5,7.6),R(-1.6,.6)]);p[0]=q[0];p[1]=q[1]}const daun=C.sp===7||C.sp===12;FP.push({x:p[0],y:p[1],vx:R(-.8,.8)*u,vy:daun?R(2.6,4)*u:R(C.sp===5?-2.4:-1.4,-.2)*u,t:0,l:daun?R(1.5,2.1):R(.5,.95),s:daun?R(.34,.55):C.sp===5?R(.16,.4):R(.14,.3),g:C.sp===5?-.4:0,k:daun?2:C.sp===5?0:1,a:R(0,6),c:(C.sp===12?['#b794f0','#9a72db','#d9c4ff']:['#db3331','#f5821f','#f2b632'])[Math.random()*3|0]})}}
  if(!FP.length)return xTutup();xBuka();X2.save();X2.globalCompositeOperation='source-over';for(const p of FP){p.t+=dt;const q=p.t/p.l;if(q>=1)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy-=(p.k===4?-12:p.k?0:3)*u*dt;const r=Math.max(.5,p.s*(1+p.g*q)*u*(p.k?Math.sin(q*3.14):1));X2.globalAlpha=p.k?1:Math.min(1,(1-q)*1.6);
   if(p.k===2){const w=Math.sin(p.t*4+p.a);X2.globalAlpha=Math.min(1,(1-q)*4,q*8);X2.save();X2.translate(p.x+w*.5*u,p.y);X2.rotate(p.a+w*.7);X2.scale(p.s*u,-p.s*u*(.55+.45*Math.cos(p.t*5+p.a)));X2.fillStyle=p.c;X2.beginPath();if(C.sp===12)X2.ellipse(0,0,.42,.8,0,0,7);else MAPLE(X2);X2.fill();X2.restore()}
   else if(p.k===3){X2.globalAlpha=.75;X2.strokeStyle='#bfe0ff';X2.lineWidth=.07*u;X2.beginPath();X2.moveTo(p.x,p.y-.55*u);X2.lineTo(p.x,p.y);X2.stroke()}
   else if(p.k===4){X2.globalAlpha=1-q*q;X2.fillStyle='#a9d8ff';X2.beginPath();X2.arc(p.x,p.y,p.s*u,0,7);X2.fill()}
   else if(p.k){X2.fillStyle=q<.5?'#fff3b8':'#ffd45e';X2.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,z=i%2?r*.32:r;X2.lineTo(p.x+Math.cos(a)*z,p.y+Math.sin(a)*z)}X2.fill()}
   else{const g=X2.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,q<.35?'#fffbd0':q<.65?'#ffc93c':'#ff7a1f');g.addColorStop(.45,q<.35?'#ffd84a':q<.65?'#ff8c1f':'#e2401c');g.addColorStop(1,'rgba(226,50,20,0)');X2.fillStyle=g;X2.beginPath();X2.arc(p.x,p.y,r,0,7);X2.fill()}}
  X2.restore();FP=FP.filter(p=>p.t<p.l)}
 /* parrot: terbang ke tempat lain di lantai yang sama */
 function fly(u){const D=1300;if(DX===null)return;J={t:performance.now(),D,x:DX,y:DY,s:DS};G.yaw=Math.sign(u-x)*1.1;eye=false;x=u;stay('stand',D+1200);G.yaw=Math.sign(DX-(PL+x*PW))*-1.1;lookU=performance.now()+D;hop(1.5,D)}
 function draw(t){const s=t/1000,j=S.walk,br=Math.sin(s*(act==='sleep'?1.5:mood?3.6:2.6));
  let hy=0,sq=1,sy=0;hops=hops.filter(h=>t<h.t+h.d);const h=hops[0];if(h&&t>=h.t){const u=(t-h.t)/h.d;if(u<.18)sq=1-.2*Math.sin(u/.18*1.57);else if(u<.8){const v=(u-.18)/.62;hy=h.h*4*v*(1-v);sq=1+.1*Math.cos(v*3.14)*(v<.5?1:.4)}else sq=1-.16*Math.sin((u-.8)/.2*3.14);sy=h.sp*6.283*cl((u-.15)/.7)}if(DV&&DV.sq)sq*=DV.sq;const air=DV&&DV.air,Q=DV&&DV.p||NOL;if(DV&&Q.spin)sy+=Q.spin;
  const bob=C.sp===9?j*Math.max(0,Math.sin(ph*1.2))*1.05:C.sp===4?j*(.5+.16*Math.sin(ph*.8)):C.sp===6?j*Math.max(0,Math.sin(ph*1.2))*.75:j*Math.abs(Math.sin(ph))*.14,wide=1/Math.sqrt(sq),zz=C.sp===8?1.1:1;
  /* akar: berdiri di titik tengah badan (z -.9) supaya berputar di tempat */
  const root=M(T(0,hy+bob,0),RY(S.yaw+sy),RZ(Q.ln||0),SC(wide*zz,sq*zz,wide*zz),T(0,0,layang(C.sp)?.1:.9));
  const drg=C.sp===4,bun=C.sp===6,frg=C.sp===9,mom=C.sp===12,bird=layang(C.sp)||frg,crn=C.sp===8,si=S.sit,li=S.lie,dn=t<gU&&crn&&fc==='happy'?1:0,down=frg?-.3*si-.55*li-.14*S.cr:bird?-.26*si-.5*li-.14*S.cr:-.62*si-.92*li-.18*S.cr,jd=.62*(Q.jk||0),mg=Q.mg||0,mc=Math.cos(Q.up),ms=Math.sin(-Q.up),LS_=Math.sign(Q.ln||0),pit=bird?0:-.56*si;
  const body=M(root,T(bird?.12*j*Math.sin(ph)-.3*S.ol:0,down-jd*(bird?.6:1)+mg*(1.1-1.1*mc+1.8*ms),(bird?0:.25*si)+mg*(1.8-1.1*ms-1.8*mc)),at([0,1.3,-2],RX(pit+(rusa(C.sp)?.16*S.cr:C.sp===11?.36*S.cr:0)+(drg?.16*j*Math.sin(ph*.8+1):bun?-.2*j*Math.cos(ph*1.2):.04*j*Math.sin(ph*2))-Q.up)),at([0,1.9,-.9],SC(1+.012*br,1+.02*br,1)));
  const pnd=(q=>q<.35?1-Math.pow(1-q/.35,2):q<.5?1:1-(q-.5)/.5)((s*1.5)%1);/* tumbuk mochi: ayun cepat, angkat pelan */
  const kz=d=>LS_?-LS_*(Q.kl||0)*(d*LS_>0?1:.12):0,L=legs.map((p,i)=>{if(bird){if(i>1)return I();if(frg||mom)return M(body,at([i?.7:-.7,1.1,-.05],RZ(kz(i?1:-1)),RX(mom?(hy>.1?.5:-Math.sin(ph+(i?0:Math.PI))*.55*j):hy>.1?.5:j*.55*Math.max(0,Math.sin(ph*1.2))),SC(1,Math.max(.35,1+down-jd*.6),1)));const q=ph+(i?0:Math.PI),fl=hy>.1;return M(body,at([i?.6:-.6,1,-.1],RZ(kz(i?1:-1)),RX(fl?.7:-Math.sin(q)*.6*j+(i?.35*S.ol:0)),SC(1,Math.max(.35,1+down-jd*.6-Math.max(0,Math.cos(q))*.35*j-(fl?.3:0)-(i?.62*S.ol:0)-(dn?.4*Math.max(0,Math.sin(s*7+(i?0:Math.PI))):0)),1)))}const f=i<2,sg=(i===0||i===3)?1:-1,sw=Math.sin(ph+(sg>0?0:Math.PI)),up=Math.max(0,Math.cos(ph+(sg>0?0:Math.PI)));let a=-sw*.55*j,ly=1-up*.2*j-.1*S.cr;if(drg){a=j*((f?-.55:.75)+.18*Math.sin(ph*.8+i));ly=1-.18*j}if(bun){a=j*(f?-.6:.7)*Math.sin(ph*1.2+(f?.5:0));ly=1}
   if(f){a+=-pit-.12*si-1.35*li;ly*=1+.3*si}else{a+=-pit-1.12*si-1.3*li;ly*=1-.12*si}
   if(C.sp===11&&S.cr>.01){a-=.36*S.cr*(f?2.1:1);ly*=f?1-.22*S.cr:1+.12*S.cr}if(f&&S.dr>.01)a+=S.dr*(C.sp===6?-1.75+.75*pnd:-1.15+.4*Math.sin(s*17+(i?0:Math.PI)));if(i===1&&S.pw>.01)a+=S.pw*(-2.2+.32*Math.sin(s*7));
   if(hy>.1||air){a+=f?-.5:.6}if(Q!==NOL)a+=f?(i?Q.fr:Q.fl)+Q.up*.35:(i>2?Q.br:Q.bl)+Q.up;
   return M(body,at(p,i===1&&S.pw>.01?RZ(-.5*S.pw):LS_?RZ(kz(p[0])):I(),RX(a),SC(1,ly-jd/p[1],1)),li&&f?T(0,0,.12*li):I())});
  const nod=(bird?.1:.05)*j*Math.sin(ph*2),neck=M(body,at([0,2.8,-.15],RX(-pit*.95+S.hp+nod+.015*br+Q.nd+Q.up*.7),RY(S.hy+Q.hy-(act==='walk'?S.yaw*.12:0)),RZ(S.hz+Q.hz-LS_*kpl)),T(0,-.35*li+.1*si,.25*li));
   /* rebah (KO): badan diturunkan sampai benar-benar menyentuh tanah, dan leher menekuk sampai kepala ikut bersandar. Dihitung dari titik model, jadi pas untuk semua pet */
  const sentuh=()=>{let b=9,k=9;const y=(m,q)=>m[1]*q[0]+m[5]*q[1]+m[9]*q[2]+m[13];for(const q of PT[0][2]){let r=1-q[3]-q[4]-q[5]-q[6],v=r>.01?r*y(body,q):0;for(let i=0;i<4;i++)if(q[3+i])v+=q[3+i]*y(L[i],q);if(v<b)b=v}for(const q of PT[1][2])k=Math.min(k,y(neck,q));
   const mr=Math.min(1,Math.abs(Q.ln)/1.57);kpl=cl(kpl-(k-b)*.16*mr,-.2,.95);return T(LS_*3.7*Math.sin(Math.abs(Q.ln)),-Math.min(b,k),0)};if(!LS_)kpl=0;
 const ear=(sd,B)=>M(neck,at(B,RZ(-sd*(S.ear*.95+tw(s,sd)*.16)),RX(-.35*S.ear)));
  const wag=Math.sin(s*(fc==='happy'?13:act==='walk'?5:1.7)+ph*.2)*(li?.06:fc==='happy'?.5:.26);
  gl.viewport(0,0,cv.width,cv.height);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  /* kamera: hampir sejajar, dimiringkan dari atas */
  const c=Math.cos(tilt),n=Math.sin(tilt);E[0]=0;E[1]=n;E[2]=c;const e=2/10.6,oy=-.74*Math.min(1,(c-.2)/.6),V0=M(T(0,1/1.35-1,0),SC(1,1/1.35,1),[e,0,0,0,0,e,0,0,0,0,-.045,0,0,oy,0,1],RX(tilt)),V=LS_?mul(V0,sentuh()):V0;
  gl.useProgram(PS.p);gl.bindVertexArray(VE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);gl.uniformMatrix4fv(PS.u('V'),false,V0);const lf=1-cl(hy/5)*.5;gl.uniform4f(PS.u('S'),0,0,1.75*lf,2.9*lf);gl.uniform3f(PS.u('D'),S.yaw+sy,o.drive?0:.75*lf,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.useProgram(PR.p);gl.uniformMatrix4fv(PR.u('V'),false,V);gl.uniform3f(PR.u('cF'),...C.f);gl.uniform3f(PR.u('cA'),...C.a);gl.uniform3f(PR.u('cI'),...C.i);gl.uniform3f(PR.u('cW'),...(C.w||C.f));gl.uniform3f(PR.u('cN'),...(C.n||[.09,.05,.06]));gl.uniform3f(PR.u('cB'),...(C.b||C.f));gl.uniform1i(PR.u('sp3'),C.sp||0);gl.uniform3f(PR.u('cR'),...C.r);gl.uniform1f(PR.u('cM'),C.m||0);gl.uniform1f(PR.u('glow'),.55+.45*S.gl);gl.uniform3f(PR.u('E'),...E);{const q=o.drive&&DV&&DV.lt;gl.uniform1f(PR.u('cine'),q?1:0);if(q)for(const k in q)gl.uniform3f(PR.u(k),...q[k])}if(bird)gl.uniform3f(PR.u('bend'),0,0,0);else gl.uniform3f(PR.u('bend'),S.tx*-1.15+.1*br-pit*.35-Q.tl,wag+Q.tw,S.puff);
  gl.uniformMatrix4fv(PR.u('L[0]'),false,L.flat());gl.bindTexture(gl.TEXTURE_2D,e0.tex(fc||rest(),CN,C,FS_));
  const wing=sd=>M(body,at([sd*1.2,2.85,-.1],RZ(sd*(S.wg*(1.15+.62*Math.sin(s*24))+.05+.04*br+.1*j*Math.abs(Math.sin(ph)))),RY(-sd*S.wg*1.45),SC(1,1+.2*S.wg,1+.4*S.wg)));
  /* Chitose punya dua pasang sayap: terlipat dan terbuka lebar (dansa, terbang) */
  const wg8=S.wg,sp8=sd=>wg8<.3?0:M(body,at([sd*.65,2.85,-.15],RZ(sd*(-.62*(1-wg8)*1.6+(hy>.1?.42*Math.sin(s*22):.2*Math.sin(s*7))-.12)),RY(-sd*.12),SC(.45+.55*wg8,.45+.55*wg8,1))),fo8=sd=>wg8>=.3?0:M(body,at([sd*.9,2.7,-.1],RZ(sd*(wg8*1.6+.03*br+.08*j*Math.abs(Math.sin(ph))))));
  /* payung Shigure: disandang di bahu (um 0) atau tegak menaungi kepala (um 1); diputar pada gagangnya */
  const pay=body=>{const m=S.um,H=[-2.05-.1*m,2.75+.25*m,.62+.35*m],D=[mix(1.7,1.0,m),mix(3.4,4.6,m),mix(-2.85,-.7,m)],n=Math.hypot(...D),y=D.map(v=>v/n),z0=[0,0,1],k=y[2],z1=z0.map((v,i)=>v-y[i]*k),zn=Math.hypot(...z1),z=z1.map(v=>v/zn),xx=[y[1]*z[2]-y[2]*z[1],y[2]*z[0]-y[0]*z[2],y[0]*z[1]-y[1]*z[0]];
   return M(body,T(H[0]+y[0]*4.75,H[1]+y[1]*4.75,H[2]+y[2]*4.75),[...xx,0,...y,0,...z,0,0,0,0,1],RY(spA))};
  const col=M(body,at([0,2.8,-.15],RX(-pit*.55))),bl=M(col,at(frg?[0,3.15,1.35]:bird?[0,2.85,1.25]:[0,rusa(C.sp)?2.95:2.45,rusa(C.sp)?.95:1.4],RX(j*.18*Math.sin(ph*2)-cl(hy/3)*.6)));
  const talk=fc==='yawn'?1:t<jaw?.5+.5*Math.sin(s*30):fc==='happy'?.6+.3*Math.sin(s*20):0;
  (mom?[body,neck,...[-1,1].map(d=>wg8>=.3?0:M(body,at([d*.85,2.8,0],RZ(d*(.05*br+.5*wg8+.12*j*Math.sin(ph+d)-(li?.2:0)))))),M(body,T(0,-down*.75,0),at([0,1.05,-.95],RX(.05*br+.12*si-.3*(hy>.1?1:0)),RY(wag*.55))),col,bl,neck,...[-1,1].map(d=>wg8<.3?0:M(body,at([d*.8,2.85,0],RZ(d*(-.7*(1-wg8)+.07*Math.sin(s*(hy>.1?16:6)))),SC(.6+.4*wg8,.6+.4*wg8,1)))),ear(-1,[-1.12,5.5,.05]),ear(1,[1.12,5.5,.05])]:frg?[body,neck,M(body,at([-1.05,2.95,0],RX(-.35*S.um-.05*br),RZ(-.12*S.um))),M(body,at([1.05,2.95,0],RZ(fc==='happy'?.7+.3*Math.sin(s*14):.04*br+.35*Math.min(1,hy)),RX(-.3*li))),body,col,bl,pay(body,s)]:crn?[body,neck,fo8(-1),fo8(1),M(body,at([0,1.9,-1.3],RX(.03*br+.2*S.wg-.2*(hy>.1?1:0)),RY(wag*.3))),col,bl,neck,neck,M(neck,at([0,4.35,1.2],RX(.16*talk))),sp8(-1),sp8(1)]:bird?[body,neck,wing(-1),wing(1),M(body,T(0,C.sp===5?-down*.85:0,0),at([0,1.4,-1],RX(C.sp===5?.02*br-.35*(hy>.1?1:0):.12*br+.25*S.wg-.35*(hy>.1?1:0)),RY(wag*.4))),col,bl,M(neck,at([0,C.sp===5?5.7:5.95,C.sp===5?.6:-.3],RX((C.sp===5?.4:1)*(-.5*S.ear*1.4+.22*S.wg+.12*tw(s,1))))),neck,M(neck,at([0,C.sp===5?3.8:3.95,C.sp===5?.95:1.1],RX(.42*talk)))]:C.sp===4?[body,neck,ear(-1,[-1.4,5.62,-.45]),ear(1,[1.4,5.62,-.45]),body,body,M(root,T(-1.95+.12*Math.sin(s*1.3),2.75+.16*Math.sin(s*1.9),1.6+.1*Math.cos(s*1.3)),RY(s*.6)),neck]:C.sp===11?[body,neck,ear(-1,[-1.05,5.8,0]),ear(1,[1.05,5.8,0]),body,col,bl,neck,neck]:rusa(C.sp)?[body,neck,ear(-1,[-1.25,5.42,-.3]),ear(1,[1.25,5.42,-.3]),body,col,bl,neck,neck]:C.sp===6?[body,neck,ear(-1,[-1.2,5.3,-.4]),ear(1,[1.2,5.3,-.35]),body,col,bl,...S.dr>.05?[M(root,T(0,1.55,1.05),RX(.1+1.35*pnd),SC(S.dr,S.dr,S.dr)),M(root,T(0,0,3.7),SC(S.dr,S.dr,S.dr))]:[]]:[body,neck,ear(-1,[-1.2,5.2,-.35]),ear(1,[1.2,5.2,-.35]),body,col,bl,neck]).forEach((m,i)=>{if(!PT[i]||!m)return;gl.uniformMatrix4fv(PR.u('B'),false,m);gl.uniform1i(PR.u('part'),i);gl.uniform1f(PR.u('fold'),frg&&i===7?S.fo:0);gl.bindVertexArray(PT[i][0]);gl.drawElements(gl.TRIANGLES,PT[i][1],gl.UNSIGNED_SHORT,0)});
  if(!sen)fx(t,V,neck,body,root);
  place(t)}
 /* telinga berkedut sesekali */
 const tw=(s,d)=>Math.pow(Math.max(0,Math.sin(s*1.13+d*1.7)),40)*Math.sin(s*30);
 /* HP yang terus tersendat (di bawah ±18 gambar/detik selama ±6 detik): pet disembunyikan */
 let bad=0,prev=0;
 /* o.drive: digambar oleh putaran utama tarungpet.js, satu irama dengan arena */
 const tick=t=>{if(dead||off)return;const dt=Math.min(.1,last?(t-last)/1000:.016);last=t;const n=performance.now();stepD(n,dt);draw(n)};
 function loop(t){if(dead)return;raf=requestAnimationFrame(loop);if(off||document.hidden||!el.offsetWidth){prev=0;last=0;return}
  if(prev&&!o.force){const g=t-prev;if(g<400)bad=Math.max(0,bad+(g>55?g:-g*1.5));if(bad>6000)return lose('tersendat')}prev=t;
  const fps=SH&&(SH.s.kind!=='ko'||t-SH.t<1500)?60:act==='sleep'&&!hops.length?12:FP.length||S.dr>.05||hops.length||S.walk>.05||fc==='happy'?60:30;if(last&&t-last<1000/fps-4)return;const dt=Math.min(.1,last?(t-last)/1000:.016);last=t;(SH?stepS:step)(performance.now(),dt);draw(performance.now())}
 const lose=w=>{if(dead)return;if(w==='tersendat')try{localStorage.setItem(SLOW,'1')}catch(e){}A.destroy();if(o.fail)o.fail(w)};
 e0.pets.add(lose);e0.pets.delete(hold);
 const say=v=>{el.querySelectorAll('.pt-say').forEach(e=>e.remove());const e=document.createElement('span');e.className='pt-fx pt-say';e.textContent=v;e.setAttribute('translate','no');el.appendChild(e);e.animate([{transform:'scale(.3)',opacity:0},{transform:'scale(1.12)',opacity:1,offset:.2},{transform:'none',opacity:1,offset:.8},{transform:'translateY(-6px)',opacity:0}],{duration:900,fill:'both'});setTimeout(()=>e.remove(),900)};
 const wake=()=>{seen=performance.now();if(act==='sleep'){stay('sit',2500);return true}};
 const front=(ms,soft)=>{stay(act==='sit'&&soft?'sit':'stand',ms);G.yaw=0;G.hy=G.hz=0;eye=true;lookU=performance.now()+ms};
 /* napas api naga: menoleh menyamping lalu menyembur */
 const breath=ms=>{const t=performance.now();front(ms+700);eye=false;G.hz=0;G.hy=0;G.hp=-.1;G.yaw=x<.5?1.15:-1.15;lookU=t+ms+500;setF('brave',ms+400);fireU=t+350+ms;fireS=t+350;if(o.play)o.play('ryu',5)};
 /* Homura: terbang di tempat dengan sayap menyala */
 const blaze=()=>{const t=performance.now();front(2600);setF('happy',2200);gU=t+2200;sparkU=t+2200;hop(1.9,1500);if(o.play)o.play('hoo',5)};
 /* Kaede: menunduk hormat, daun maple berguguran */
 const bow=()=>{const t=performance.now();front(3000);eye=false;G.yaw=x<.5?.55:-.55;G.hy=0;G.hz=0;bowU=t+1500;setF('blink',1500);lookU=t+3000;sparkU=t+2900;setTimeout(()=>{if(!dead){setF('happy',1400);eye=true;hop(1.5,560)}},1650);if(o.play)o.play('sika',5)};
 /* Shigure: payung diputar, air memercik */
 const putar=(ms,n)=>{const t=performance.now();front(ms+400);setF('happy',ms);gU=sparkU=t+ms;if(n)hop(1.6,620,n);if(o.play)o.play('kero',5)};
 /* Chitose: menari, sayap terbuka, kaki bergantian */
 const dance=ms=>{const t=performance.now();front(ms+300);eye=false;setF('happy',ms);gU=t+ms;sparkU=t+ms;lookU=t+ms;[0,1,2,3].forEach(i=>setTimeout(()=>{if(!dead&&act==='stand'){G.yaw=i%2?-.5:.5;G.hz=i%2?-.18:.18}},i*ms/4));setTimeout(()=>{if(!dead&&act==='stand')hop(1.5,900,1,1)},ms-1000);if(o.play)o.play('tsuru',5)};
 /* Kōki: melompat di udara, surai menyala keemasan */
 const nyala=(ms,n)=>{const t=performance.now();front(ms+300);setF('happy',ms);sparkU=t+ms;hop(2.3,820,n);if(o.play)o.play('kirin',5)};
 /* Mamori: merunduk siaga, lalu menghentak dan menggonggong */
 const jaga=ms=>{const t=performance.now();front(ms+900);eye=false;G.yaw=x<.5?.5:-.5;G.hy=0;G.hz=0;bowU=t+ms*.55;setF('brave',ms*.55);lookU=t+ms+900;setTimeout(()=>{if(!dead){setF('happy',1500);eye=true;sparkU=performance.now()+1000;hop(1.7,520,2);say('ガオー！');if(o.play)o.play('koma',5)}},ms*.6)};
 /* Shion: melayang dengan selaput terentang, kelopak wisteria berjatuhan */
 const layar=(ms,n)=>{const t=performance.now();front(ms+400);setF('happy',ms);gU=sparkU=t+ms;hop(1.9,1500,n);if(o.play)o.play('momo',5)};
 const RC={yaku(){if(show('yaku'))return;if(C.sp===12)return layar(2300,1);if(C.sp===10)return nyala(2300,2);if(C.sp===11)return jaga(1500);if(C.sp===9)return putar(2300,2);if(C.sp===8){front(2300);setF('happy',2200);gU=performance.now()+2100;sparkU=gU;hop(1.3,760,2);if(o.play)o.play('tsuru',1);return}if(C.sp===4){breath(1700);return}if(C.sp===5){blaze();return}if(C.sp===7){front(2400);setF('happy',2200);sparkU=performance.now()+2300;hop(1.7,620,2);if(o.play)o.play('sika',5);return}if(C.sp===6){front(2400);setF('happy',2300);hop(3,760,2);sparkU=performance.now()+2000;if(o.play)o.play('usa',1);return}if(C.sp===1){front(2300);act='sit';gU=performance.now()+2100;setF('happy',2100);if(o.play)o.play('pon',5);return}front(1900);setF('happy',1800);hop(2.1,600,2)},win(){if(show('win'))return;if(C.sp===7)return bow();if(C.sp===10)return nyala(3400,4);if(C.sp===12)return layar(3600,2);if(C.sp===11){front(3000);setF('happy',2800);sparkU=performance.now()+2400;hop(2,560,5,1);if(o.play)o.play('koma',5);return}if(C.sp===8)return dance(4200);if(C.sp===9)return putar(3400,4);front(2900);setF('happy',2700);if(C.sp>3){sparkU=performance.now()+2400;if(C.sp===4)fireU=0}hop(C.sp===6?3.4:2.4,C.sp===6?700:620,4,1)},juara(){if(!show('juara'))RC.win()},oops(){if(show('oops'))return;front(1500);eye=false;G.yaw=x<.5?.7:-.7;setF('wide',1400);hop(1,360)},
  khas(){front(3000);act='sit';gU=performance.now()+2600;if(C.sp===4)return breath(1700);if(C.sp===5)return blaze();if(C.sp===7)return bow();if(C.sp===8)return dance(3600);if(C.sp===9)return putar(3000,0);if(C.sp===10)return nyala(2600,1);if(C.sp===12)return layar(2800,1);if(C.sp===11)return jaga(2200);if(C.sp===6){front(4200);act='sit';eye=false;G.hy=G.hz=0;G.yaw=x<.5?.7:-.7;lookU=performance.now()+4200;gU=performance.now()+3900;if(o.play)o.play('usa',5);return}if(o.play&&C.sp)o.play(['','pon','nya','kwa','ryu','hoo','usa','sika','tsuru','kero'][C.sp],C.sp===3?5:1);if(C.sp===3){say('コイコイ！');jaw=performance.now()+800}},look(){if(mood||hops.length)return;front(2600,1);G.hz=R(-1,1)<0?-.2:.2},yawn(){front(1700);eye=false;setF('yawn',1600);G.hp=-.28},sleep(){stay('sleep',9e9);G.yaw=x<.5?1.1:-1.1;seen=-1e6},walk(){go(x<.5?R(.7,1):R(0,.3),1.2)},
  tap(){const t=performance.now();if(SH||t-tapT<260)return;tapT=t;taps++;const d=mood==='sad';const V=[['kon','コン！','コンコン♪','くぅん…'],['pon','ポン！','ポンポコ♪','きゅぅ…'],['nya','ニャー！','ニャンニャン♪','にゃぁ…'],['kwa','ピー！','コイコイ♪','ピィ…'],['ryu','ガオー！','がおがお♪','くるる…'],['hoo','ピュイー！','ピュルル♪','ピュィ…'],['usa','ぴょん！','ぺったん♪','きゅぅ…'],['sika','ピィー♪','ピィピィ♪','くぅ…'],['tsuru','クルルー！','カララン♪','クゥ…'],['kero','ケロ！','ケロケロ♪','けろ…'],['kirin','シャラン♪','シャララン♪','くぅ…'],['koma','ワン！','ガオー！','くぅん…'],['momo','チチッ！','ふわり♪','チィ…']][C.sp||0];jaw=performance.now()+(taps%5===0?800:350);if(o.play)o.play(d?'konSad':V[0],taps);say(d?V[3]:taps%5===0?V[2]:V[1]);if(d){S.hp=.05;return}front(1300);setF('happy',900);taps%5===0?hop(2,520,2,1):hop(1,420)}};
 const A={el,tick,dpr:d=>{if(sen&&!dead)ukuran(Math.min(d,dpr))},mood(m){m=m||'';if(m===mood)return;mood=m;if(SH&&SH.s.kind==='ko')endS();wake();fc='';if(m==='ko'){endS();if(show('ko'))return}next(performance.now());if(!off&&!SH&&m==='koi'){front(1700);hop(1.3,480,2)}if(!off&&!SH&&m==='waspada'){front(1700);setF('wide',1500)}/* parrot meniru: Koi-Koi! */if(m==='koi'&&C.sp===3&&!off){const t=performance.now();gU=t+900;jaw=t+900;say('コイコイ！');if(o.play)o.play('kwa',5)}},react(r){if(dead||off||!RC[r]||SH&&(r==='look'||SH.s.kind==='ko'))return;if(r!=='sleep')wake();RC[r]()},
  color(c){c=COLORS[c]?c:'putih';if(c!==CN)endS();want=c;const set=p=>{if(dead||want!==c)return;PT=p;CN=c;C=COLORS[c]};if(spOf(c)===(C.sp||0))set(PT);else e0.load(spOf(c)).then(set,()=>{})},cam(c){tilt=CAMS[c]||CAMS.samping},pause(b){off=!!b},wake,
  go,at:()=>x,hop:(h,d)=>{if(!hops.length)hop(h,d)},calm(){hops=[];fc='';gU=0},destroy(){if(dead)return;dead=true;endS();cancelAnimationFrame(raf);el.remove();cv.width=cv.height=0;e0.drop(lose)},
  /* untuk pemeriksaan gambar: pose tetap */
  still(p){cancelAnimationFrame(raf);Object.assign(S,p);act=p.act||act;fc=p.face||'';ph=p.ph||0;draw(p.t||1000)}};
 if(o.drive)hit.remove();A.color(o.color);stay('sit',R(2500,4500));el.onclick=()=>A.react('tap');if(!sen)raf=requestAnimationFrame(loop);return A}
window.HPO_PET3={make,why,CAMS,cam:cam0,setCam:c=>{try{localStorage.setItem('hpo-pet-kamera',c)}catch(e){}},lose(){if(EN)EN.gl.getExtension('WEBGL_lose_context').loseContext()},reset(){try{localStorage.removeItem(SLOW)}catch(e){}}};
})();
