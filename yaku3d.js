/* Hanafuda Play — adegan 3D tepat saat yaku pemain jadi dan poinnya cukup untuk membuat lawan bangkrut. Untuk semua pemain; saklar mati di Pengaturan (HPO_SET y3d).
   Urutan: aba-aba di meja duel (kartu terangkat & menyala, meja meredup; supaya tidak kaget, Zaenal 29 Des) → meja duel mendekat dan berubah jadi meja kayu 3D → SATU kartu (yang mengambil dan membuat bangkrut) dilempar ke
   atas, lalu di-pachi ke kartu yang diambilnya; waktu berhenti sekejap, koin lawan berhamburan → kartu pembentuk yaku
   tampil berjajar → kartu turun, kamera naik, kembali ke meja duel.
   HPO_Y3D.play({cards:[src yaku], hero:src pengambil, target:src yang diambil, field:[src meja], table:elemen meja duel, felt:'rgb()'}) → Promise<true|false>
     false = tidak ditampilkan (HP lemah, "kurangi gerakan", gambar gagal, atau tersendat); permainan lanjut seperti biasa.
   Gaya lama tanpa tulisan. Gaya baru (v2) menampilkan nama yaku: name:['猪鹿蝶','Inoshikachō'] (Zaenal 30 Des).
   Versi kalah (lose:true, Zaenal 30 Des): yaku LAWAN yang membuat pemain bangkrut. Selalu gaya baru, lebih pendek (±4,5 detik), gelap & merah,
   gerhana menggantikan matahari terbit, koin pemain di depan yang berhamburan, kartu pulang ke tumpukan lawan.
   force:true (halaman uji) melewati catatan "HP lemah". */
(function(){
const LITE='hpo-y3d-lite',SLOW='hpo-y3d-slow';
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){return null}};
let SD=null;const snd=()=>SD||window.HPO_SND,hit=(n,d)=>{try{snd().play(n,d)}catch(e){}},vib=p=>{try{snd().vib(p)}catch(e){}};
/* alasan tidak jalan di HP ini, '' = bisa */
function why(){if(RM.matches)return'gerak';if(!window.WebGL2RenderingContext)return'webgl';
 if((navigator.deviceMemory||8)<=2||(navigator.hardwareConcurrency||8)<=2)return'lemah';if(+LS(SLOW)>=2)return'tersendat';return''}

/* ---------- matriks (kolom dulu) ---------- */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const persp=(f,a,n,z)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],nrm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const look=(e,t,q=0)=>{const z=nrm(sub(e,t)),x0=nrm(crs([0,1,0],z)),y0=crs(z,x0),c=Math.cos(q),s=Math.sin(q),x=x0.map((a,i)=>a*c+y0[i]*s),y=y0.map((a,i)=>a*c-x0[i]*s);return{m:new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]),x,y,z}};
/* geser · putar Y · putar X · putar Z · skala */
const trs=(p,ry,rx,rz,s=1)=>{const a=Math.cos(ry),b=Math.sin(ry),c=Math.cos(rx),d=Math.sin(rx),e=Math.cos(rz),f=Math.sin(rz);
 return new Float32Array([(a*e+b*d*f)*s,c*f*s,(-b*e+a*d*f)*s,0,(-a*f+b*d*e)*s,c*e*s,(b*f+a*d*e)*s,0,b*c*s,-d*s,a*c*s,0,p[0],p[1],p[2],1])};
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,mix3=(a,b,k)=>a.map((x,i)=>mix(x,b[i],k)),ss=x=>{x=cl(x);return x*x*(3-2*x)},out=x=>1-Math.pow(1-cl(x),3);

/* ---------- shader ---------- */
const H='#version 300 es\nprecision highp float;';
const SH={
/* langit & lantai jauh: satu segitiga layar penuh */
sky:[`${H}out vec2 v;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=p*2.-1.;gl_Position=vec4(v,.9999,1.);}`,
`${H}in vec2 v;uniform vec3 X,Y,Z;uniform vec2 F,Q;uniform float T,L,B,J;out vec4 o;void main(){vec3 d=normalize(X*v.x*F.x+Y*v.y*F.y-Z);float h=d.y;
 vec3 c=mix(vec3(.05,.03,.03),vec3(.015,.012,.02),smoothstep(0.,.5,h));vec3 r=mix(vec3(.5,.07,.05),vec3(.12,.015,.03),smoothstep(-.05,.6,h));
 float a=atan(d.x,-d.z);r+=vec3(.9,.42,.12)*.16*smoothstep(.1,1.,sin(a*26.+T*.5))*exp(-max(h,0.)*1.6)*(1.-min(B*9.,1.));
 if(J>.5){r=mix(vec3(.24,.008,.02),vec3(.014,.004,.012),smoothstep(-.12,.4,h))+vec3(.5,.015,.03)*.2*smoothstep(.1,1.,sin(a*14.-T*.4))*exp(-max(h,0.)*2.2);vec2 p=v*F-Q;float g=length(p),b=atan(p.y,p.x),f=.6+.4*sin(b*9.+T*1.3)*sin(b*5.-T);r+=vec3(1.,.07,.04)*(exp(-max(g-B,0.)*(9.-4.*f))*.75+exp(-abs(g-B)*42.)*vec3(1.,3.,3.))*smoothstep(B*.97,B,g);r*=mix(.04,1.,smoothstep(B-.008,B+.004,g));}
 else if(B>0.){vec2 p=v*F-Q;float g=length(p),b=atan(p.y,p.x),k=smoothstep(-.15,.75,sin(b*18.+T*.45));r+=vec3(1.,.38,.08)*(.1+.5*k)*exp(-max(g-B,0.)*2.6)*smoothstep(B*.9,B*1.25,g);
  r=mix(r,mix(vec3(.8,.09,.03),vec3(1.,.5,.13),smoothstep(-B,B,p.y)),smoothstep(B+.006,B-.006,g));r+=vec3(1.,.6,.2)*.8*exp(-abs(g-B)*26.);}
 o=vec4(mix(c,r,L),1.);}`],
/* meja kayu: papan & serat, satu lampu di tengah; R = hentakan (x,z,detik,kuat): gelombang tekan, debu, garis ledak */
flr:[`${H}uniform mat4 V;out vec2 w;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;w=p*40.;gl_Position=V*vec4(w.x,0.,w.y,1.);}`,
`${H}in vec2 w;uniform vec4 R[6];uniform float T,L,U,Y,J;uniform vec3 E,Z;out vec4 o;
 float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
 float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
 void main(){float pl=floor(w.y/1.55),py=fract(w.y/1.55);vec2 q=vec2(w.x*.55+h1(vec2(pl,3.))*40.,w.y);
 float g=ns(vec2(q.x*.8,q.y*5.+ns(q*1.3)*2.2)),f=ns(vec2(q.x*3.,q.y*46.));vec3 c=mix(vec3(.36,.17,.075),vec3(.62,.35,.17),g);c*=.86+.2*f;c*=.88+.22*h1(vec2(pl,9.));
 c*=mix(.35,1.,smoothstep(0.,.018,min(py,1.-py)));float r=length(w-vec2(0.,-.2));c*=.1+1.15*exp(-r*r*.085);
 if(J>.5)c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.85,.42,.42),.65)*.78;
 float ad=0.;for(int i=0;i<6;i++){float t=T-R[i].z,k=R[i].w;if(t<0.||t>.9||k<=0.)continue;vec2 v=w-R[i].xy;float d=length(v),a=atan(v.y,v.x);
  float wv=exp(-pow((d-t*5.5*k-.5)*4.5,2.))*exp(-t*5.);ad+=wv*k*.8+exp(-d*2.2)*exp(-t*16.)*1.5*k;
  float ry=pow(ns(vec2(a*9.+float(i)*7.,1.)),5.)*6.*smoothstep(.5,.9,d)*exp(-pow((d-t*9.*k-.6)*.9,2.))*exp(-t*9.);ad+=ry*k*step(.9,k);}
 if(Y>.5)ad=min(ad,.75);float u0=T-R[0].z;if(Y>.5&&u0>0.){vec2 v=w-R[0].xy;float d=length(v),a=atan(v.y,v.x)/6.28318*13.+13.,id=mod(floor(a),13.),z=h1(vec2(id,4.)),q=fract(a)-.5-(z-.5)*.5-(ns(vec2(d*2.6,id*9.))-.5)*1.1/(1.+d*.5);
  float e=abs(q)*6.28318/13.*d,m=(1.3+4.2*z)*min(u0*11.,1.),l=smoothstep(m,m-.9,d)*step(.3,d);c*=1.-.9*l*smoothstep(.05,.015,e);c+=(mix(vec3(1.,.72,.3),vec3(1.,.2,.1),J)*smoothstep(.045,0.,e)*1.7+mix(vec3(1.,.3,.05),vec3(1.,.03,.03),J)*exp(-e*9.)*.5)*l*(exp(-u0*1.5)+.12);}
 c+=mix(vec3(1.,.8,.52),vec3(1.,.36,.26),J)*ad;c=mix(c,c*vec3(1.,.42,.34),L*.75);c=mix(c,Z*(.9+.1*f),smoothstep(U-1.2,U+1.2,r+.8*ns(w*1.4)));float dist=length(w-E.xz);
 float fog=smoothstep(6.,17.,dist)*smoothstep(2.,9.,U);c=mix(c,mix(vec3(.05,.03,.03),mix(vec3(.5,.07,.05),vec3(.24,.008,.02),J),L),fog);o=vec4(c,mix(.95,1.,fog));}`],
/* pembuka gaya 2: gelap yang terbuka melingkar dari kartu, tepinya cincin api emas */
wip:[`${H}out vec2 v;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=p*2.-1.;gl_Position=vec4(v,0.,1.);}`,
`${H}in vec2 v;uniform vec2 P,I;uniform float W,G,T,J;out vec4 o;void main(){vec2 p=(v-P)*I;float a=atan(p.y,p.x),d=length(p)+.07*sin(a*7.+T*9.)*sin(a*13.-T*14.)*min(W,1.),k=smoothstep(W-.02,W+.1,d),r=exp(-pow((d-W)*(d>W?7.:3.2),2.)),y=pow(.5+.5*sin(a*22.+sin(a*5.)*3.),6.)*exp(-abs(d-W)*2.2)*step(d,W+.6);
 o=vec4((vec3(1.,.62,.2)*r*1.5+vec3(1.,.93,.7)*pow(r,6.)+vec3(1.,.5,.12)*y*.6)*G*mix(vec3(1.),vec3(1.,.2,.16),J),k*.985);}`],
/* kartu: balok tipis; depan, belakang, tepi */
crd:[`${H}layout(location=0)in vec3 p;layout(location=1)in vec3 u;uniform mat4 V,M;uniform float N;out vec3 t;out vec3 n;out float y;void main(){t=u;vec3 b=p;b.z+=N*(p.y*p.y-.3);vec4 q=M*vec4(b,1.);y=q.y;n=normalize(mat3(M)*vec3(0.,-2.*N*p.y,1.));gl_Position=V*q;}`,
`${H}in vec3 t,n;in float y;uniform sampler2D A,B;uniform float G,S,D,O,J;out vec4 o;void main(){vec3 c;float l=.6+.3*abs(n.z)+.42*max(n.y,0.);
 if(t.z<.5)c=texture(A,t.xy).rgb*l;else if(t.z<1.5)c=texture(B,t.xy).rgb*l;else c=mix(vec3(.13,.1,.09),mix(vec3(.95,.72,.3),vec3(.9,.12,.08),J),clamp(G,0.,1.));
 if(t.z<1.5){c+=c*G*.35;float b=t.x*.8+t.y*.6;c+=vec3(1.,.93,.7)*.75*exp(-pow((b-S)*9.,2.));}
 if(D>0.){if(y<0.)discard;c*=.42*exp(-y*.55);}o=vec4(c,O);}`],
/* cahaya di belakang kartu & kilat hentakan */
glo:[`${H}uniform mat4 V,M;uniform vec2 Q;out vec2 v;void main(){v=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.);gl_Position=V*M*vec4(v*Q,-.06,1.);}`,
`${H}in vec2 v;uniform vec2 Q,I;uniform float G;uniform vec3 C;out vec4 o;void main(){vec2 d=max(abs(v*Q)-I,0.);float a=length(d);o=vec4(C*G*exp(-a*a*9.)*smoothstep(1.,.75,max(abs(v.x),abs(v.y))),1.);}`],
/* koin 文: cakram berlubang persegi, digambar sekaligus (instancing) */
cin:[`${H}layout(location=0)in vec3 p;layout(location=1)in float k;layout(location=2)in mat4 M;uniform mat4 V;uniform float D;out vec3 l;out vec3 n;out float s,y;void main(){l=p;s=k;vec4 q=M*vec4(p,1.);y=q.y;n=normalize(mat3(M)*(k>.5?vec3(p.x,0.,p.z):vec3(0.,sign(p.y),0.)));if(D>0.)q.y=-q.y;gl_Position=V*q;}`,
`${H}in vec3 l,n;in float s,y;uniform float D;out vec4 o;void main(){vec2 q=abs(l.xz)/.26;float m=max(q.x,q.y),r=length(q);if(s<.5&&m<.26)discard;
 vec3 c=vec3(.83,.55,.17);if(s<.5){c*=m<.36||r>.86?1.25:.8;c*=.9+.2*step(.5,fract(atan(l.z,l.x)*4./6.2832+.125))*step(.45,r)*step(r,.76);}
 float f=.35+.75*max(dot(n,normalize(vec3(.3,.8,.6))),0.);vec3 z=c*f+vec3(1.,.85,.5)*pow(max(dot(n,normalize(vec3(-.2,.75,.62))),0.),18.)*.7;if(D>0.)z*=.4;o=vec4(z,1.);}`],
/* serpih emas, kelopak, percikan: gerak dihitung di GPU */
prt:[`${H}layout(location=0)in vec3 p;layout(location=1)in vec3 q;layout(location=2)in vec4 a;uniform mat4 V;uniform float T,P;out float k,r,f;void main(){float t=T-a.x;k=a.z;f=0.;gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;if(t<0.||t>a.w)return;
 float drag=k<.5?1.1:(k<1.5?.55:1.6),e=(1.-exp(-drag*t))/drag;vec3 w=p+q*e;w.y-=k<.5?.55*t*t:(k<1.5?.2*t*t:1.9*t*t);w.x+=sin(t*2.5+a.y*6.)*.18*min(t,1.);if(k<1.5)w.y=max(w.y,.02);if(w.y<0.)return;
 r=a.y*6.28+t*(k<.5?5.:2.2)*(a.y>.5?1.:-1.);f=min(1.,(a.w-t)*2.5)*(k<.5?.45+.55*abs(sin(t*9.+a.y*20.)):1.);gl_Position=V*vec4(w,1.);gl_PointSize=min(P*(k<.5?.075:k<1.5?.15:.06)*(.6+.8*a.y)/gl_Position.w,64.);}`,
`${H}in float k,r,f;uniform float J;out vec4 o;void main(){if(f<=0.)discard;vec2 p=gl_PointCoord*2.-1.;float c=cos(r),s=sin(r);p=mat2(c,s,-s,c)*p;
 if(k<.5){if(abs(p.x)>.62||abs(p.y)>.5+.12*sin(p.x*7.))discard;o=vec4(vec3(1.,.78,.33)*f,f);}
 else if(k<1.5){p.x*=1.5;float d=length(p-vec2(0.,-.1));if(d>.85||(p.y>.45&&abs(p.x)<(p.y-.45)*.7))discard;o=vec4(mix(vec3(.98,.86,.82),vec3(.86,.22,.24),smoothstep(.1,.9,.5-p.y*.5))*f,f);}
 else{float d=length(p);float g=exp(-d*d*4.)*f;o=vec4(vec3(1.,.8,.45)*g,0.);}
 if(J>.5)o.rgb=k>.5&&k<1.5?vec3(.13,.07,.08)*f:o.rgb*vec3(1.,.28,.2);}`]};

/* ---------- alat gambar (satu konteks, dipakai ulang) ---------- */
let el=null,cv=null,gl=null,K=null,run=null,PC={};
const CSS=`#y3d{position:fixed;inset:0;z-index:80;background:#12060a;overflow:hidden;cursor:pointer;opacity:0;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
#y3d[hidden]{display:none}
#y3c{position:fixed;inset:0;z-index:81;cursor:pointer;-webkit-tap-highlight-color:transparent}#y3c>*{position:absolute;pointer-events:none}#y3x{position:fixed;inset:0;z-index:82;pointer-events:none;overflow:hidden}#y3x img{position:absolute;border-radius:4px}
#y3c .d{inset:0;background:radial-gradient(circle at var(--x) var(--y),#0a030500 0,#0a0305a6 min(60vw,340px),#0a0305cc 100%)}
#y3c .k{inset:0;background:#0a0305}
#y3c .g{border-radius:50%;background:radial-gradient(closest-side,#ffd27add,#ff9d3a66 45%,#ff9d3a00)}
#y3c img{border-radius:4px;box-shadow:0 0 0 1.5px #ffdf9a,0 0 18px #ffb84dcc,0 14px 22px #0009}#y3d .v,#y3d .f{position:absolute;inset:0;opacity:0;pointer-events:none}#y3d .v{background:radial-gradient(circle at 50% 42%,#0000 22%,#000d 85%)}#y3d .f{background:#fff6e0}
#y3d .n{position:absolute;left:0;right:0;pointer-events:none;text-align:center;color:#fff;font-family:"Shippori Mincho B1","Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif;font-weight:800;line-height:1.05;white-space:nowrap}
#y3d .n i{position:absolute;left:0;right:0;top:-6%;bottom:-6%;background:linear-gradient(90deg,#0000,#1a0305e6 18%,#1a0305e6 82%,#0000);transform-origin:0 50%}#y3d .n b{position:relative;display:inline-block;color:#ffe9b0;text-shadow:0 0 .06em #fff3c9,0 0 .32em #ff9a2e,0 .05em 0 #7a1408}#y3d .n small{position:relative;display:block;font-size:max(17px,.3em);letter-spacing:.14em;margin-top:.35em;color:#ffdf9f;text-shadow:0 1px 3px #000}
#y3c .r,#y3x .o,#y3c .o{will-change:transform}#y3c .r{left:0;top:0;border-radius:50%;background:repeating-conic-gradient(#ffb24d00 0 7deg,#ffb24d8c 10deg,#ffe2a000 14deg 18deg);-webkit-mask:radial-gradient(closest-side,#000 12%,#0006 45%,#0000);mask:radial-gradient(closest-side,#000 12%,#0006 45%,#0000)}
#y3c .o,#y3x .o{position:absolute;left:0;top:0;border-radius:50%;box-sizing:border-box;border:5px solid #ffe3a1;box-shadow:0 0 22px 5px #ff9a2ecc,inset 0 0 22px 5px #ff9a2e99}#y3c .s,#y3x .s{position:absolute;left:0;top:0;width:4px;height:34px;border-radius:3px;background:linear-gradient(#fff3cf,#ff9a2e00)}
#y3c.l .g{background:radial-gradient(closest-side,#ff4a30dd,#c3141066 45%,#c3141000)}#y3c.l img{box-shadow:0 0 0 1.5px #ff8a70,0 0 20px #ff2a1acc,0 14px 22px #000b}#y3c.l .r{background:repeating-conic-gradient(#d0181000 0 7deg,#d018108c 10deg,#ff6a4a00 14deg 18deg)}#y3c.l .d{background:radial-gradient(circle at var(--x) var(--y),#0a030500 0,#0a0305c0 min(60vw,340px),#0a0305e6 100%)}
#y3c.l .o,#y3x.l .o{border-color:#ff8a70;box-shadow:0 0 22px 5px #d01810cc,inset 0 0 22px 5px #d0181099}#y3c.l .s,#y3x.l .s{background:linear-gradient(#ffb09a,#d0181000)}
#y3d.l .f{background:#ff4530}#y3d.l .n i{background:linear-gradient(90deg,#0000,#050103e6 18%,#050103e6 82%,#0000)}#y3d.l .n b{color:#ff6a50;text-shadow:0 0 .05em #ffb8a8,0 0 .34em #d01010,0 .05em 0 #2a0204}#y3d.l .n small{color:#e9b3a8;letter-spacing:.06em}
#y3d canvas{position:absolute;inset:0;width:100%;height:100%;display:block}`;
function prog(s){const p=gl.createProgram();s.forEach((c,i)=>{const h=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER);gl.shaderSource(h,c);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error('y3d shader '+gl.getShaderInfoLog(h));gl.attachShader(p,h)});
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('y3d link '+gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name.replace('[0]','');u[a]=gl.getUniformLocation(p,a)}return{p,u}}
const buf=(d,m)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,m||gl.STATIC_DRAW);return b};
const NC=54,W=.5,HH=.82,TH=.016,SG=10;
function kit(){const P={};for(const k in SH)P[k]=PC[k]||(PC[k]=prog(SH[k]));
 /* kartu */
 const f=[],q=(a,b,c,d,t)=>{const U=[[0,1],[1,1],[1,0],[0,0]],v=[a,b,c,d];[0,1,2,0,2,3].forEach(i=>f.push(...v[i],...U[i],t))},w=W,h=HH,z=TH;
 const qt=(P,U,t)=>[0,1,2,0,2,3].forEach(i=>f.push(...P[i],...U[i],t));
 for(let i=0;i<SG;i++){const a=i/SG,b=(i+1)/SG,y0=-h+a*2*h,y1=-h+b*2*h;qt([[-w,y0,z],[w,y0,z],[w,y1,z],[-w,y1,z]],[[0,1-a],[1,1-a],[1,1-b],[0,1-b]],0);
  qt([[w,y0,-z],[-w,y0,-z],[-w,y1,-z],[w,y1,-z]],[[0,1-a],[1,1-a],[1,1-b],[0,1-b]],1);q([w,y0,z],[w,y0,-z],[w,y1,-z],[w,y1,z],2);q([-w,y0,-z],[-w,y0,z],[-w,y1,z],[-w,y1,-z],2)}
 q([-w,h,z],[w,h,z],[w,h,-z],[-w,h,-z],2);q([-w,-h,-z],[w,-h,-z],[w,-h,z],[-w,-h,z],2);const cv3=f.length/6;
 const card=gl.createVertexArray();gl.bindVertexArray(card);buf(new Float32Array(f));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
 /* koin */
 const c=[],r=.26,y=.032,N=20;for(let i=0;i<N;i++){const a=i/N*6.28319,b=(i+1)/N*6.28319,A=[Math.cos(a)*r,Math.sin(a)*r],B=[Math.cos(b)*r,Math.sin(b)*r];
  for(const s of[1,-1])c.push(0,y*s,0,0,A[0],y*s,A[1],0,B[0],y*s,B[1],0);c.push(A[0],y,A[1],1,A[0],-y,A[1],1,B[0],-y,B[1],1,A[0],y,A[1],1,B[0],-y,B[1],1,B[0],y,B[1],1)}
 const coin=gl.createVertexArray();gl.bindVertexArray(coin);buf(new Float32Array(c));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,16,12);
 const inst=buf(new Float32Array(NC*16),gl.DYNAMIC_DRAW);for(let i=0;i<4;i++){gl.enableVertexAttribArray(2+i);gl.vertexAttribPointer(2+i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(2+i,1)}
 const part=gl.createVertexArray();gl.bindVertexArray(part);const pb=buf(new Float32Array(10),gl.DYNAMIC_DRAW);[[3,0],[3,12],[4,24]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,o)});
 const none=gl.createVertexArray();gl.bindVertexArray(null);return{P,card,cv3,coin,cn:c.length/4,inst,part,pb,none}}
const css=()=>{if(!document.getElementById('y3dcss')){const s=document.createElement('style');s.id='y3dcss';s.textContent=CSS;document.head.appendChild(s)}};
function base(){if(el&&el.isConnected&&gl&&!gl.isContextLost())return true;K=null;PC={};
 css();
 if(el)el.remove();el=document.createElement('div');el.id='y3d';el.hidden=true;el.setAttribute('translate','no');el.innerHTML='<canvas></canvas><div class="v"></div><div class="f"></div>';document.body.appendChild(el);
 cv=el.firstChild;gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});return!!gl}
function root(){if(!base())return false;if(!K)K=kit();return true}
const fit=()=>{const d=Math.min(devicePixelRatio||1,1.5),w=Math.round(innerWidth*d),h=Math.round(innerHeight*d);if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h};
const pic=src=>new Promise((ok,no)=>{const i=new Image();if(!/^(blob|data):/.test(src))i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>no(new Error('gambar'));i.src=src;setTimeout(()=>no(new Error('lama')),2500)});
function tex(im){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}

/* ---------- adegan ---------- */
function rows(n,tall){const per=tall?(n<=3?3:n<=6?3:4):(n<=6?6:5),R=Math.ceil(n/per),o=[];let k=0;for(let r=0;r<R;r++){const c=Math.ceil((n-k)/(R-r));for(let i=0;i<c;i++)o.push([i-(c-1)/2,(R-1)/2-r,c]);k+=c}return{o,R,C:Math.max(...o.map(x=>x[2]))}}
/* tempat kartu di meja [x, z, putar]; 0 = kartu yang diambil, lainnya kartu meja yang masih ada */
const SPOT=[[0,.15,.1],[-1.24,-.35,-.05],[1.26,-.25,.06],[-1.2,1.5,.04],[1.24,1.6,-.06],[-2.5,.3,.05],[2.52,.45,-.04],[-2.45,2.15,-.05],[2.5,2.2,.05]];
const CUE=.8,XF=.6; /* detik: aba-aba, lalu lama memudar masuk */
const IN=1.05,THROW=.8,RISE=.72,HANG=.36,WHIP=.1,STOP=.1,SLOWT=.5,SLOWK=.3,OUT=.8;
/* gaya masuk 2 (Zaenal 30 Des: animasi harus cocok dengan transisinya): kartu yang melayang & bersinar di akhir aba-aba ADALAH kartu
   3D-nya. Meja berganti di belakangnya selagi gelap, kamera turun mengitari kartu yang tetap melayang (tanpa salto), lalu dibanting. */
const HOLD=.6,SWING=.85,HANG2=.55,WIPE=.56;
function scene(n,o){const v2=!!o.v2,lose=!!o.lose,[CU,HO,SW,H2,WI,OU]=lose?[.6,.3,.55,.35,.36,.62]:[CUE,HOLD,SWING,HANG2,WIPE,OUT],hero=v2?HO+SW+H2+WHIP:THROW+RISE+HANG+WHIP,rise=hero+(lose?.3:.42),step=Math.min(.08,(lose?.25:.45)/n),title=rise+(lose?.3:.6)+n*step*.5,out=title+(lose?1.05:1.25),tall=innerWidth/innerHeight<.85,q=SPOT[0];
 const S={v2,lose,CU,HO,SW,H2,WI,n,hero,last:hero,rise,step,title,out,end:out+OU,coins:[],tall,hi:o.hi,ti:o.ti,hy:tall?3.1:2.35,hz:tall?1.1:.7};
 S.hit={t:hero,p:[q[0]+.05,.062,q[1]+.09],ry:q[2]-.13,q};S.tp=[q[0]-.04,.02,q[1]-.05];
 (lose?[[-.66,2.5,9],[0,2.3,12],[.66,2.55,10]]:[[-.62,-1.75,17],[.05,-1.95,22],[.68,-1.7,15]]).forEach(([x,z,k])=>{for(let i=0;i<k;i++)S.coins.push({p:[x+(Math.random()-.5)*.05,.034+i*.066,z+(Math.random()-.5)*.05],v:null,ry:Math.random()*6,rx:0,rz:0,w:[0,0]})});
 const L=rows(n,tall);S.slot=L.o.map(([x,y])=>[x*1.14,0,-Math.abs(x)*.16,y*1.8,x]);S.hw=L.C*1.14/2+.12;S.hh=L.R*1.8/2+.1;S.cy=S.hh+.55;
 /* partikel: [asal, kecepatan, lahir, acak, jenis, umur] · 0 serpih emas, 1 kelopak, 2 percikan/debu */
 const p=[],R=Math.random,add=(o,v,t,k,l)=>p.push(...o,...v,t,R(),k,l),c=S.hit;
 for(let i=0;i<130;i++){const a=R()*6.283,s=6.5*(.35+R()*.75),X=Math.cos(a),Z=Math.sin(a);add([c.p[0]+X*.45,.07,c.p[2]+Z*.7],[X*s,2.6*R()+.2,Z*s],hero,2,.25+R()*.55)}
 for(let i=0;i<120;i++){const a=R()*6.283,s=1+R()*3.4;add([Math.cos(a)*(.5+R()*.4),.1,Math.sin(a)*(.8+R()*.4)],[Math.cos(a)*s,1.6+R()*4.6,Math.sin(a)*s],hero+.02+R()*.05,0,1.5+R()*1.6)}
 for(let i=0;i<60;i++)add([(R()-.5)*9,S.cy+S.hh+.5+R()*2.5,(R()-.5)*5+.6],[(R()-.5)*.8,-.9-R()*.7,(R()-.5)*.5],rise+R()*1.1,1,2.4);
 if(v2){/* tenaga terkumpul ke kartu sebelum dibanting; percikan & bara tambahan */
  const C=tall?[-.05,2.6,.5]:[-.05,2.15,.5],h0=hero-WHIP-H2-.1;for(let i=0;i<150;i++){const a=R()*6.283,b=Math.acos(R()*2-1),d=1.5+R()*1.7,l=.28+R()*.22,D=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)*.6],e=(1-Math.exp(-1.6*l))/1.6;add(D.map((x,j)=>C[j]+x*d),D.map((x,j)=>-x*d*.86/e+(j===1?1.9*l*l/e:0)),h0+R()*(H2-.15),2,l)}
  for(let i=0;i<170;i++){const a=R()*6.283,s=9*(.3+R());add([c.p[0]+Math.cos(a)*.4,.08,c.p[2]+Math.sin(a)*.6],[Math.cos(a)*s,1+R()*7,Math.sin(a)*s],hero,2,.4+R()*.7)}
  for(let i=0;i<120;i++){const a=R()*6.283,s=3+R()*7;add([Math.cos(a)*.6,.3+R()*1.5,1.2+Math.sin(a)*.6],[Math.cos(a)*s,1+R()*3,Math.sin(a)*s],.12+R()*.08,2,.5+R()*.6)}
  for(let i=0;i<90;i++)add([(R()-.5)*7,.05,-1.2+(R()-.5)*3],[(R()-.5)*.8,1.8+R()*2.6,(R()-.5)*.4],rise+R()*1.7,0,1.3+R()*.9)}
 S.parts=new Float32Array(p);S.pn=p.length/10;return S}
/* waktu nyata → waktu adegan: berhenti sekejap tepat saat pachi, lalu gerak lambat, lalu normal */
const slow=S=>S.lose?[.4,.22]:S.v2?[.75,.22]:[SLOWT,SLOWK];
const warp=(S,r)=>{const h=S.hero,[T,K]=slow(S);if(r<=h)return r;r-=h;if(r<STOP)return h;r-=STOP;if(r<T)return h+r*K;return h+T*K+(r-T)};
const realEnd=S=>{const[T,K]=slow(S);return S.end+STOP+T*(1-K)};
function burst(S){const F=S.v2?1.4:1;for(const c of S.coins){const a=Math.atan2(c.p[2],c.p[0])+(Math.random()-.5)*2.6,s=1+Math.random()*3.6;c.v=S.lose?[(Math.random()-.5)*9,3+Math.random()*5.5,-1.6+Math.random()*3.2]:[Math.cos(a)*s*F,(2.4+Math.random()*4.4*(.5+c.p[1]))*F,Math.sin(a)*s*F+(S.v2?Math.random()*2.2:0)];c.w=[(Math.random()-.5)*22,(Math.random()-.5)*22]}}
function stepCoins(S,dt){for(const c of S.coins){if(!c.v)continue;c.v[1]-=11*dt;for(let i=0;i<3;i++)c.p[i]+=c.v[i]*dt;c.rx+=c.w[0]*dt;c.rz+=c.w[1]*dt;
 if(c.p[1]<.034&&c.v[1]<0){c.p[1]=.034;if(c.v[1]>-1.1){c.v=[0,0,0];c.w=[0,0];c.rx=Math.round(c.rx/Math.PI)*Math.PI;c.rz=0;c.v=null}else{c.v[1]*=-.38;c.v[0]*=.6;c.v[2]*=.6;c.w=c.w.map(x=>x*.5)}}}}
const FL=-Math.PI/2;
/* kartu lain terlonjak saat pachi */
function hop(S,x,z,t){const d=Math.hypot(x-S.hit.q[0],z-S.hit.q[1]),u=t-S.hero-d*.025,N=S.v2?.72:.5;if(u<=0||u>=N)return[0,0];const k=u/N;return[(S.v2?2.1:1)*4*.62*Math.exp(-d*.32)*k*(1-k),Math.sin(k*6.283)*.5*(x>0?1:-1)*Math.exp(-d*.3)]}
/* kartu pengambil: tergeletak di sisi pemain → dilempar ke atas sambil berputar → menggantung menghadap kamera → dicambuk turun */
function heroPose(S,t){if(S.v2&&t<S.hit.t)return float2(S,t);const c=S.hit,A0=[.25,.05,2.7],T=[-.05,S.hy,S.hz],F=THROW+RISE;
 if(t>=c.t){const u=t-c.t,b=.26*Math.exp(-u*11)*Math.cos(u*62);return{p:[c.p[0],c.p[1]+Math.abs(b)*.18,c.p[2]],ry:c.ry,rx:FL,rz:0,b,g:1.1*Math.exp(-u*9),s:-1}}
 if(t<THROW){const k=ss((t-THROW+.18)/.18);return{p:[A0[0],A0[1]-.0+k*.02,A0[2]],ry:.06,rx:FL+k*.16,rz:0,b:k*.12,g:0,s:-1}}
 if(t<F){const k=(t-THROW)/RISE,e=out(k);return{p:[mix(A0[0],T[0],e),mix(A0[1],T[1],e),mix(A0[2],T[2],e)],ry:mix(.06,.08,e),rx:mix(FL,-.1-12.566,1-Math.pow(1-k,2.2)),rz:mix(0,-.05,e),b:0,g:.12,s:-1,fly:k<.6}}
 const w=c.t-WHIP;if(t<w){const k=(t-F)/HANG,b=ss((k-.35)/.65);return{p:[T[0],T[1]+Math.sin(k*3.1416)*.05+b*.3,T[2]+b*.3],ry:.08,rx:-.1+b*.72,rz:-.05-b*.1,b:-.12*b,g:.14,s:-.2+k*1.9}}
 const k=1-(c.t-t)/WHIP,e=k*k;return{p:mix3([T[0],T[1]+.3,T[2]+.3],c.p,e),ry:mix(.08,c.ry,k),rx:mix(.62,FL,Math.pow(k,1.5)),rz:mix(-.15,0,k),b:mix(-.12,.42,Math.sin(k*2.6)),g:.1,s:-1,fly:true}}
function float2(S,t){const c=S.hit,A=S.tall?[0,2.7,1.35]:[0,1.9,1.15],T=S.tall?[-.05,2.5,.35]:[-.05,2.05,.35],w=c.t-WHIP;
 if(t<w){const k=ss((t-S.HO)/S.SW),h=cl((t-S.HO-S.SW)/S.H2),b=ss((h-.25)/.75),u=Math.max(0,t-S.HO);
  return{p:[mix(A[0],T[0],k),mix(A[1],T[1],Math.pow(k,.8))+Math.sin(u*3.2)*.05*(1-b)+b*.16,mix(A[2],T[2],k)+b*.32],ry:mix(0,.08,k),rx:mix(FL,-.1,k)+b*.72,rz:-.05*k-b*.1,b:-.12*b,g:1.05+.4*b,s:t<S.HO+.25?-1:-.3+(t-S.HO-.25)*1.7}}
 const k=1-(c.t-t)/WHIP,e=k*k;return{p:mix3([T[0],T[1]+.16,T[2]+.32],c.p,e),ry:mix(.08,c.ry,k),rx:mix(.62,FL,Math.pow(k,1.5)),rz:mix(-.15,0,k),b:mix(-.12,.42,Math.sin(k*2.6)),g:.9,s:-1,fly:true}}
/* kartu yaku ke-i: pengambil / yang diambil bangkit dari meja, sisanya masuk dari samping; di akhir semua turun ke sisi pemain */
function yakuPose(S,i,t){if(S.gone)return null;const q=S.slot[i],t0=S.rise+i*S.step,k=cl((t-t0)/.62),H=i===S.hi,M=i===S.ti;
 if(k<=0)return H?heroPose(S,t):M?targetPose(S,t):null;
 const c=H?{p:S.hit.p,ry:S.hit.ry}:M?{p:S.tp,ry:S.hit.q[2]}:{p:Math.abs(q[0])<.1?[0,S.cy+q[3]+5.5,-1.2]:[Math.sign(q[0])*5.5,S.cy+q[3]+.6,-1.2],ry:Math.sign(q[0])*-1.1};
 const e=ss(k),o=out(k),bob=Math.sin((t-t0)*1.7+i)*.035*e,to=[q[0],S.cy+q[3]+bob,q[2]],u=t-t0-.5,x=ss((t-S.out-i*.02)/.55),D=[q[0]*.42,.05+i*.012,3.1];
 const g=(u<0?0:.45+.85*Math.exp(-u*4.5))*(1-x),spin=H||M?(1-o)*e*(i%2?-6.283:6.283):0;
 const p=[mix(c.p[0],to[0],e),mix(c.p[1],to[1],o)+Math.sin(k*Math.PI)*.35,mix(c.p[2],to[2],e)+(H||M?Math.sin(k*Math.PI)*.7:0)];
 return{p:mix3(p,D,x),ry:mix(mix(c.ry,-q[4]*.07,e)+spin,0,x),rx:mix(H||M?FL*(1-o):0,FL,x),rz:0,b:0,g,s:u<0||x>0?-1:-.2+u*2.4}}
/* gaya 2: kartu meja meredup selama kartu pengambil melayang, supaya cahayanya menonjol; terang lagi saat dibanting */
const dimF=(S,t)=>S.v2?-1.5*(1-cl((t-S.hero+.05)/.12)):0;
function targetPose(S,t){const u=t-S.hero,j=u>0&&u<.16?Math.sin(u/.16*3.1416)*.03:0;return{p:[S.tp[0],S.tp[1]+j,S.tp[2]],ry:S.hit.q[2],rx:FL,rz:0,b:0,g:dimF(S,t),s:-1}}
/* bukan kartu yaku: tenggelam saat kartu yaku tampil, supaya meja bersih */
const sink=(p,z)=>{if(z>=1)return null;p.p[1]-=z*.14;return p};
function fieldPose(S,j,t){const q=SPOT[j+1],[y,r]=hop(S,q[0],q[1],t);return sink({p:[q[0],.02+y,q[1]],ry:q[2],rx:FL,rz:r*.5,b:0,g:dimF(S,t),s:-1},ss((t-S.rise)/.45)*(S.v2?1:1-ss((t-S.out)/.4)))}
function camera(S,t,r,a){const f=.87,tn=Math.tan(f/2),bot=S.v2?S.tall?.24:.38:S.tall?.1:.16,W2=S.tall?1.42:1.18;
 /* bingkai kartu yaku: di tengah layar, sedikit ke atas */
 const D=Math.max(S.hw/(tn*a),S.hh/(tn*(1-bot)))+.7,dn=D*tn*bot,h=S.hero,TE=[0,S.tall?9.2:6.4,1.3],TL=[0,0,.75];
 /* masuk: dari tepat di atas meja (seperti layar duel) menukik ke dekat meja, lalu mengikuti kartu ke atas */
 const ki=S.v2?ss((t-S.HO)/(S.SW+.1)):ss(t/IN);let e=mix3(TE,[-.45,2.25*W2,4.2*W2+.2],ki),l=mix3(TL,[0,.55,.1],ki);
 const up=S.v2?ss((t-S.HO)/(S.SW*.9)):ss((t-THROW-.05)/(RISE*.8));e[1]-=up*.75*W2;l[1]+=up*(S.tall?1.25:1.05);if(S.lose)e[1]-=up*.5*W2;
 const kw=t<h?Math.pow(cl(1-(h-t)/WHIP),2):1;e=mix3(e,S.lose?[-.6,1.62*W2,3.3*W2]:[-.7,1.55*W2,2.75*W2],kw);l=mix3(l,[0,.25,-.1],kw);
 const u=r-h;let q=0;if(u>0&&u<.7)e[2]-=.25*u;
 if(S.v2){/* dunia terbuka: kamera terdorong; tenaga terkumpul: bergetar & maju; setelah pachi: mengitari kartu dalam gerak lambat, sedikit miring */
  const c=cl((t-h+WHIP+S.H2)/S.H2);if(t<h-WHIP){const j=c*c*.035;e[0]+=Math.sin(r*91)*j;e[1]+=Math.sin(r*77)*j;e[2]-=c*.35}
  if(u>0){const o=ss(u/1.1);e[0]+=o*1.7*W2;e[1]-=Math.sin(o*3.1416)*.35*W2;q=-.13*ss(u/.12)*(1-ss((t-h-.2)/.7))}else q=.1*Math.sin(ss((t-S.HO)/(S.SW+.1))*3.1416)}
 const k=ss((t-h-.16)/1);e=mix3(e,[.35-Math.max(0,t-h-1)*.13,S.cy-dn+.9,D-Math.max(0,t-S.title)*.1],k);l=mix3(l,[0,S.cy-dn,0],k);
 if(u>0&&u<.6){const s=(S.v2?.34:.2)*Math.exp(-u*(S.v2?5.5:7)),y=-Math.cos(u*70)*s;e[1]+=y;l[1]+=y*1.3;e[0]+=Math.sin(u*83)*s*.5;l[0]+=Math.sin(u*61)*s*.4}
 /* keluar: kamera naik lagi ke atas meja */
 const ko=S.v2?0:ss((t-S.out-.05)/(OUT-.15));e=mix3(e,TE,ko);l=mix3(l,TL,ko);
 e[1]=Math.max(e[1],.35);const v=look(e,l,q);return{e,v,a,tn,VP:mul(persp(f,a,.1,90),v.m)}}
const MIR=new Float32Array([1,0,0,0,0,-1,0,0,0,0,1,0,0,0,0,1]);
function draw(S,r,X){const J=S.lose?1:0,GC=J?[1,.1,.06]:[1,.55,.18];const B=X.back;const t=warp(S,r),w=cv.width,h=cv.height,c=camera(S,t,r,w/h),{P}=K,V=c.VP,ko=S.v2?0:ss((t-S.out)/.5),LT=ss((t-S.rise)/.7)*(1-ko);gl.viewport(0,0,w,h);gl.disable(gl.BLEND);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
 let q=P.sky;gl.useProgram(q.p);gl.bindVertexArray(K.none);gl.disable(gl.DEPTH_TEST);gl.uniform3fv(q.u.X,c.v.x);gl.uniform3fv(q.u.Y,c.v.y);gl.uniform3fv(q.u.Z,c.v.z);gl.uniform2f(q.u.F,c.tn*c.a,c.tn);gl.uniform1f(q.u.T,t);gl.uniform1f(q.u.L,LT);gl.uniform1f(q.u.J,J);if(S.v2){const y=S.cy-.6*(1-LT),w=V[7]*y+V[15];gl.uniform2f(q.u.Q,(V[4]*y+V[12])/w*c.tn*c.a,(V[5]*y+V[13])/w*c.tn);gl.uniform1f(q.u.B,Math.max(.02,Math.min(S.hw*.92,S.hh*1.5)/Math.max(w,.5)))}else gl.uniform1f(q.u.B,0);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.DEPTH_TEST);const ps=[],put=(p,x)=>{if(p){p.m=trs(p.p,p.ry,p.rx,p.rz);p.x=x;ps.push(p)}return p};
 X.field.forEach((x,j)=>put(fieldPose(S,j,t),x));const zs=ss((t-S.rise)/.45);if(S.ti<0)put(sink(targetPose(S,t),zs),X.target);if(S.hi<0)put(sink(heroPose(S,t),zs),X.hero);X.cards.forEach((x,i)=>put(yakuPose(S,i,t),x));
 gl.bindBuffer(gl.ARRAY_BUFFER,K.inst);const im=S.im||(S.im=new Float32Array(NC*16));const gc=(S.v2?1:ss((t-.2)/.7))*(1-ko);S.coins.forEach((k,i)=>im.set(trs([k.p[0],mix(-.12,k.p[1],gc),k.p[2]],k.ry,k.rx,k.rz),i*16));gl.bufferSubData(gl.ARRAY_BUFFER,0,im);
 const cards=D=>{const q=P.crd;gl.useProgram(q.p);gl.bindVertexArray(K.card);gl.uniform1f(q.u.J,J);gl.uniform1i(q.u.A,0);gl.uniform1i(q.u.B,1);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,B);gl.activeTexture(gl.TEXTURE0);
  gl.uniformMatrix4fv(q.u.V,false,D?mul(V,MIR):V);gl.uniform1f(q.u.D,D);const one=(p,x,o)=>{gl.bindTexture(gl.TEXTURE_2D,x);gl.uniformMatrix4fv(q.u.M,false,p.m);gl.uniform1f(q.u.N,p.b);gl.uniform1f(q.u.O,o);gl.uniform1f(q.u.G,p.g);gl.uniform1f(q.u.S,p.s);gl.drawArrays(gl.TRIANGLES,0,K.cv3)};
  ps.forEach(p=>one(p,p.x,1));
  /* jejak lemparan & cambukan */
  if(!D&&t<S.hero+.012){const T=Math.min(t,S.hero-.001),h=heroPose(S,T);if(h.fly){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);for(let j=1;j<6;j++){const p=heroPose(S,T-j*.011);p.m=trs(p.p,p.ry,p.rx,p.rz);one(p,X.hero,.3-j*.05)}gl.depthMask(true);gl.disable(gl.BLEND)}}};
 const coins=D=>{const q=P.cin;gl.useProgram(q.p);gl.bindVertexArray(K.coin);gl.uniformMatrix4fv(q.u.V,false,V);gl.uniform1f(q.u.D,D);gl.drawArraysInstanced(gl.TRIANGLES,0,K.cn,S.coins.length)};
 cards(1);coins(1);
 /* lantai menutup pantulan, tembus sedikit */
 gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);q=P.flr;gl.useProgram(q.p);gl.bindVertexArray(K.none);gl.uniformMatrix4fv(q.u.V,false,V);const R=new Float32Array(24);R.set([S.hit.q[0],S.hit.q[1],S.hero,1]);if(S.v2)R.set([S.hit.q[0],S.hit.q[1],S.hero+.03,.85,S.hit.q[0],S.hit.q[1],S.hero+.09,.7],4);gl.uniform1f(q.u.Y,S.v2?1:0);gl.uniform1f(q.u.J,J);gl.uniform3fv(q.u.Z,X.felt);gl.uniform1f(q.u.U,S.v2?30:t<S.out?-1.3+Math.pow(cl((t-.08)/.75),1.6)*24:-1.3+(1-ko)*16);gl.uniform4fv(q.u.R,R);gl.uniform1f(q.u.T,t);gl.uniform1f(q.u.L,LT);gl.uniform3fv(q.u.E,c.e);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 /* bayangan di meja */
 gl.blendFunc(gl.ZERO,gl.ONE_MINUS_SRC_COLOR);gl.disable(gl.DEPTH_TEST);q=P.glo;gl.useProgram(q.p);gl.uniformMatrix4fv(q.u.V,false,V);gl.uniform3f(q.u.C,1,1,1);
 const sh=(p,ry)=>{const y=Math.max(p.m[13]-.02,0),k=Math.min(y,3);gl.uniform2f(q.u.Q,W+.5+k*.3,HH+.5+k*.3);gl.uniform2f(q.u.I,W-.06,HH-.06);gl.uniformMatrix4fv(q.u.M,false,trs([p.m[12]+.05+y*.12,.06,p.m[14]+.04+y*.08],ry,FL,0));gl.uniform1f(q.u.G,.62/(1+k*1.6));gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
 ps.forEach(p=>{if(p.p[1]>-.01)sh(p,p.ry)});
 gl.uniform2f(q.u.Q,.75,.75);gl.uniform2f(q.u.I,.12,.12);if(gc>.5)S.coins.forEach(k=>{if(k.p[1]>.1&&!k.v)return;const y=k.p[1];gl.uniformMatrix4fv(q.u.M,false,trs([k.p[0]+.05+y*.12,.06,k.p[2]+.03],0,FL,0));gl.uniform1f(q.u.G,.4/(1+y*2));gl.drawArrays(gl.TRIANGLE_STRIP,0,4)});
 gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);coins(0);
 /* cahaya, lalu kartu di depannya */
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);q=P.glo;gl.useProgram(q.p);gl.bindVertexArray(K.none);gl.uniformMatrix4fv(q.u.V,false,V);gl.uniform2f(q.u.Q,W+.75,HH+.75);gl.uniform2f(q.u.I,W,HH);gl.uniform3fv(q.u.C,GC);
 ps.forEach(p=>{if(p.g<.02)return;gl.uniformMatrix4fv(q.u.M,false,p.m);gl.uniform1f(q.u.G,p.g*.75);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)});
 gl.depthMask(true);gl.disable(gl.BLEND);cards(0);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);q=P.prt;gl.useProgram(q.p);gl.bindVertexArray(K.part);gl.uniformMatrix4fv(q.u.V,false,V);gl.uniform1f(q.u.T,t);gl.uniform1f(q.u.J,J);gl.uniform1f(q.u.P,h/c.tn);gl.drawArrays(gl.POINTS,0,S.pn);
 const hu=r-S.hero;if(hu>=0&&hu<.16){gl.disable(gl.DEPTH_TEST);gl.blendFunc(gl.ONE,gl.ONE);q=P.glo;gl.useProgram(q.p);gl.bindVertexArray(K.none);gl.uniformMatrix4fv(q.u.V,false,V);J?gl.uniform3f(q.u.C,1,.3,.2):gl.uniform3f(q.u.C,1,.86,.62);gl.uniform2f(q.u.Q,2.4,2.4);gl.uniform2f(q.u.I,W*.7,HH*.7);gl.uniformMatrix4fv(q.u.M,false,trs([0,.15,.2],0,FL,0));gl.uniform1f(q.u.G,(.85*(1-hu/.16)));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.enable(gl.DEPTH_TEST)}
 if(S.v2&&t<S.WI+.12){const b=onScreen(S,heroPose(S,0),false,0,0),u=cl((t-.1)/(S.WI-.1)),a=w/h;gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);q=P.wip;gl.useProgram(q.p);gl.bindVertexArray(K.none);gl.uniform2f(q.u.P,b.x/innerWidth*2-1,1-b.y/innerHeight*2);gl.uniform2f(q.u.I,a>1?a:1,a>1?1:1/a);gl.uniform1f(q.u.W,u*u*(a>1?a:1/a)*1.9);gl.uniform1f(q.u.G,u<=0?0:1-cl((t-S.WI)/.12));gl.uniform1f(q.u.J,J);gl.uniform1f(q.u.T,t);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST)}
 gl.depthMask(true);gl.bindVertexArray(null)}

/* kartu 3D → kotaknya di layar {x,y,h} */
function onScreen(S,pose,up,t,r){const m=camera(S,t,r,innerWidth/innerHeight).VP,P=[0,HH,-HH].map(z=>{const x=pose.p[0],y=pose.p[1]+(up?z:0),q=pose.p[2]-(up?0:z),w=m[3]*x+m[7]*y+m[11]*q+m[15];return[((m[0]*x+m[4]*y+m[8]*q+m[12])/w+1)*innerWidth/2,(1-(m[1]*x+m[5]*y+m[9]*q+m[13])/w)*innerHeight/2]});
 return{x:P[0][0],y:P[0][1],h:Math.hypot(P[1][0]-P[2][0],P[1][1]-P[2][1])}}
/* keluar gaya 2: kartu yaku lepas dari adegan 3D, mengecil, dan masuk ke tempatnya di tumpukan kartu pemain */
function leave(S,o,src,t,r,spd){const c=document.createElement('div'),to=(o.dest&&o.dest())||[],N=Math.hypot(innerWidth,innerHeight)*2,M=onScreen(S,{p:[0,S.cy,0]},true,t,r),ring=(x,y,n,k0,k1,ms,dl)=>{const e=document.createElement('div');e.className='o';e.style.width=e.style.height=n+'px';c.appendChild(e);e.animate([{transform:`translate(${x-n/2}px,${y-n/2}px) scale(${k0})`,opacity:1},{transform:`translate(${x-n/2}px,${y-n/2}px) scale(${k1})`,opacity:0}],{duration:ms*spd,delay:dl*spd,fill:'both',easing:'cubic-bezier(.2,.6,.4,1)'})};S.mc=M;hit(S.lose?'thud':'burst');vib(30);c.id='y3x';if(S.lose)c.className='l';c.setAttribute('translate','no');document.body.appendChild(c);
 src.forEach((u,i)=>{const A=onScreen(S,yakuPose(S,i,t),true,t,r),e=to[i],b=e&&e.getBoundingClientRect(),ok=b&&b.width,B=ok?{x:b.left+b.width/2,y:b.top+b.height/2,k:b.height/A.h}:{x:innerWidth/2,y:innerHeight*(S.lose?.08:.92),k:.25},w=A.h*W/HH,im=document.createElement('img');
  im.src=u;im.alt='';im.style.cssText=`left:0;top:0;width:${w}px;height:${A.h}px`;c.appendChild(im);if(ok)e.style.opacity=0;
  const T=(x,y,k)=>`translate(${x-w/2}px,${y-A.h/2}px) scale(${k})`,mx=mix(A.x,B.x,.35),my=mix(A.y,B.y,.3)-innerHeight*.03,g=S.lose?'0 0 26px 4px #d01810cc':'0 0 26px 4px #ff9d3acc',n='0 0 0 0 #ff9d3a00';
  const a=im.animate([{transform:T(A.x,A.y,1),boxShadow:g,easing:'cubic-bezier(.4,0,.7,.6)'},{transform:T(mx,my,mix(1,B.k,.35)),boxShadow:g,offset:.45,easing:'cubic-bezier(.3,.4,.3,1)'},{transform:T(B.x,B.y,B.k),boxShadow:n}],{duration:540*spd,delay:Math.min(i*30,200)*(src.length>1?1:0)*spd,fill:'both'});
  for(let j=1;j<4;j++){const m=im.cloneNode();m.style.opacity=.34-j*.08;c.insertBefore(m,c.firstChild);m.animate([{transform:T(A.x,A.y,1)},{transform:T(mx,my,mix(1,B.k,.35)),offset:.45},{transform:T(B.x,B.y,B.k)}],{duration:540*spd,delay:(Math.min(i*30,200)*(src.length>1?1:0)+j*22)*spd,fill:'both'});setTimeout(()=>m.remove(),(560+Math.min(i*30,200)+j*22)*spd)}
  a.onfinish=()=>{if(ok){ring(B.x,B.y,60,.2,1.5,260,0);for(let j=0;j<6;j++){const e=document.createElement('div'),q=Math.random()*6.283,d=22+Math.random()*30;e.className='s';e.style.height='12px';c.appendChild(e);e.animate([{transform:`translate(${B.x}px,${B.y}px) rotate(${q*57.3+90}deg)`,opacity:1},{transform:`translate(${B.x+Math.cos(q)*d}px,${B.y+Math.sin(q)*d}px) rotate(${q*57.3+90}deg) scale(.4)`,opacity:0}],{duration:260*spd,fill:'both',easing:'ease-out'})}}
   if(ok)e.style.opacity='';im.style.visibility='hidden';if(!i)hit('take')}});
 return{ring(){const e=document.createElement('div');e.className='o';e.style.cssText='width:600px;height:600px';c.insertBefore(e,c.firstChild);return e},off(){to.forEach(e=>{if(e)e.style.opacity=''});c.remove()}}}
/* nama yaku (Zaenal 30 Des: "perlu ada tulisan yakunya apa"): tiap huruf dihentakkan di bawah kartu */
function title(S,o,t,r,spd){const n=o.name;if(!n||!n[0])return null;let y=0;for(let i=0;i<S.n;i++){const b=onScreen(S,yakuPose(S,i,S.out-.01),true,S.out-.01,r+S.out-t);y=Math.max(y,b.y+b.h/2)}
 const ch=[...n[0]],H=innerHeight,free=H-y,fs=Math.min(innerWidth*.8/ch.length,free*.46,S.tall?116:92),d=document.createElement('div');d.className='n';d.style.fontSize=fs+'px';d.innerHTML='<i></i>'+ch.map(c=>`<b>${esc(c)}</b>`).join('')+(n[1]?`<small>${esc(n[1])}</small>`:'');
 el.appendChild(d);d.style.top=Math.max(y+8,Math.min(y+free*.16,H-d.offsetHeight-10))+'px';const F=(ms,dl)=>({duration:ms*spd,delay:dl*spd,fill:'both'}),sm=d.querySelector('small');if(sm){sm.style.width='max-content';const w=sm.offsetWidth;sm.style.width='';if(w>innerWidth*.92)sm.style.fontSize=Math.max(11,parseFloat(getComputedStyle(sm).fontSize)*innerWidth*.92/w)+'px'}
 d.firstChild.animate([{transform:'scaleX(0)',opacity:0},{transform:'none',opacity:1}],{...F(260,0),easing:'ease-out'});
 [...d.querySelectorAll('b')].forEach((b,i)=>{b.animate([{transform:'scale(3.2)',opacity:0,easing:'cubic-bezier(.6,0,.9,.5)'},{transform:'scale(.9)',opacity:1,offset:.6},{transform:'none',opacity:1}],F(240,60+i*130));hit('don',(200+i*130)*spd/1000);
  cv.animate([{transform:'none'},{transform:'translate(4px,-6px) scale(1.012)'},{transform:'translate(-3px,4px) scale(1.008)'},{transform:'none'}],{duration:120*spd,delay:(200+i*130)*spd})});
 const q=d.querySelector('small');if(q)q.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],F(300,160+ch.length*130));return d}
/* aba-aba: kartu pengambil terangkat dari tempatnya & menyala, meja meredup, lalu meluncur ke tempat kartu 3D mulai */
function cue(S,o,spd,stop){const c=document.createElement('div'),B=onScreen(S,heroPose(S,0),false,0,0),h=B.h,f=o.from,A=f&&f.width?{x:f.left+f.width/2,y:f.top+f.height/2,h:f.height}:{x:B.x,y:B.y+h*.25,h:h*.8},ms=S.CU*1000*spd,Y=S.lose?-1:1,r0=S.lose&&!o.src?' rotateY(90deg)':'',r1=r0?' rotateY(0deg)':'';
 c.id='y3c';if(S.lose)c.className='l';c.setAttribute('translate','no');c.innerHTML='<div class="d"></div><div class="k"></div><div class="g"></div><img alt="">';const [d,z,g,i]=c.children,w=h*W/HH;c.style.setProperty('--x',A.x+'px');c.style.setProperty('--y',A.y+'px');
 i.src=o.hero;i.style.cssText=`left:0;top:0;width:${w}px;height:${h}px`;g.style.cssText=`left:0;top:0;width:${h*2}px;height:${h*2}px`;document.body.appendChild(c);const c1=performance.now();c.onclick=()=>{if(performance.now()-c1>350)stop()};/* ketukan ganda saat memainkan kartu bukan tanda melewati */
 const at=(p,k,dy)=>`translate(${p.x-w/2}px,${p.y-h/2+dy}px) scale(${p.h/h*k})`,ag=(p,k,dy)=>`translate(${p.x-h}px,${p.y-h+dy}px) scale(${p.h/h*k})`,F={duration:ms,fill:'both'},E='cubic-bezier(.3,0,.2,1)';
 d.animate([{opacity:0,easing:'ease-out'},{opacity:1,offset:.55},{opacity:1}],F);
 i.animate([{transform:at(A,1,0)+r0,easing:E},{transform:at(A,1.16,-A.h*.2*Y)+r1,offset:.45,easing:E},{transform:at(B,1,0)+r1}],F);
 g.animate([{transform:ag(A,.5,0),opacity:0,easing:E},{transform:ag(A,1.1,-A.h*.2*Y),opacity:1,offset:.45,easing:E},{transform:ag(B,1,0),opacity:.75}],F);
 z.animate(S.v2?[{opacity:0},{opacity:0,offset:.4},{opacity:.96}]:[{opacity:0},{opacity:0}],F);S.lose?hit('dread'):hit('open');vib(15);if(S.v2)suck(c,S,o,A,B,h,ms);return c}
/* gaya 2: sinar berputar di belakang kartu, gelombang cahaya, serpih emas tersedot ke kartu, dan meja duel ikut terseret mendekat */
function suck(c,S,o,A,B,h,ms){const N=Math.max(innerWidth,innerHeight)*1.5,g=c.children[2],add=(k,w,H)=>{const e=document.createElement('div');e.className=k;if(w){e.style.width=w+'px';e.style.height=(H||w)+'px'}c.insertBefore(e,g);return e},T=(p,k,r=0)=>`translate(${p.x-300}px,${p.y-300}px) rotate(${r}deg) scale(${k*N/600})`,up={x:A.x,y:A.y-A.h*.2*(S.lose?-1:1)};
 add('r',600).animate([{transform:T(A,.05),opacity:0},{transform:T(up,.3,25),opacity:.8,offset:.45,easing:'cubic-bezier(.4,0,.2,1)'},{transform:T(B,1,95),opacity:1}],{duration:ms,fill:'both'});
 const ring=(p,at,d,k)=>{const n=220,e=add('o',n);e.animate([{transform:`translate(${p.x-n/2}px,${p.y-n/2}px) scale(.1)`,opacity:1},{transform:`translate(${p.x-n/2}px,${p.y-n/2}px) scale(${k})`,opacity:0}],{duration:d*ms,delay:at*ms,fill:'both',easing:'cubic-bezier(.1,.6,.4,1)'})};
 ring(up,.3,.5,N/300);
 for(let i=0;i<34;i++){const a=i/34*6.283+Math.random()*.3,d=N*(.3+Math.random()*.3),x=B.x+Math.cos(a)*d,y=B.y+Math.sin(a)*d,t0=.3+Math.random()*.38,q=a*57.3-90+180;add('s').animate([{transform:`translate(${x}px,${y}px) rotate(${q}deg) scale(1,1)`,opacity:0},{opacity:1,offset:.25},{transform:`translate(${B.x+Math.cos(a)*h*.3}px,${B.y+Math.sin(a)*h*.3}px) rotate(${q}deg) scale(.6,2.6)`,opacity:1}],{duration:.32*ms,delay:t0*ms,fill:'both',easing:'cubic-bezier(.6,0,.9,.6)'})}
 if(o.table){const b=o.table.getBoundingClientRect(),X=B.x-b.left,Y=B.y-b.top;c.tb=o.table.animate([{transform:'none',transformOrigin:`${X}px ${Y}px`},{transform:'scale(1.02)',transformOrigin:`${X}px ${Y}px`,offset:.32,easing:'ease-out'},{transform:'scale(.95) rotate(-.6deg)',transformOrigin:`${X}px ${Y}px`,offset:.48,easing:'cubic-bezier(.7,0,.9,.5)'},{transform:'scale(1.75) rotate(5deg)',transformOrigin:`${X}px ${Y}px`}],{duration:ms,fill:'forwards'})}
 if(!S.lose)hit('suck')}
/* gaya 2: gelap dibuka dulu (meja sudah berganti), kartu aba-aba baru dilepas setelah kartu 3D ada persis di bawahnya */
function uncue(c,S,spd){c.style.pointerEvents='none';const go=(e,a,b,o)=>e.animate([{opacity:o},{opacity:0}],{duration:(b-a)*1000*spd,delay:a*1000*spd,fill:'both',easing:'ease-in-out'});
 if(!S.v2){go(c,0,XF,1);return setTimeout(()=>c.remove(),XF*1000*spd+60)}
 const[d,z]=c.children,i=c.lastChild,g=i.previousSibling,f=S.HO/HOLD;d.style.display='none';c.querySelectorAll('.o,.s').forEach(e=>e.remove());go(c.querySelector('.r'),.08,.3*f,1);go(z,.05,.12,.96);setTimeout(()=>{if(c.tb)c.tb.cancel()},200*spd);hit(S.lose?'thud':'burst');vib(40);go(g,.3*f,.58*f,.75);go(i,.45*f,.58*f,1);setTimeout(()=>c.remove(),S.HO*1000*spd+40)}
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const rgb=c=>{const m=String(c||'').match(/[\d.]+/g);return m&&m.length>2&&(m.length<4||+m[3]>0)?m.slice(0,3).map(x=>x/255):[.6,.12,.14]};
/* o.clock (uji): fungsi → detik, supaya satu saat adegan bisa difoto */
async function play(o){const w=why();if(w&&!(o.force&&(w==='lemah'||w==='tersendat')))return false;if(o.lose&&!o.force&&LS(LITE)==='1')return false;if(run)run.stop(false);SD=o.snd||null;
 let live=true,fin;const done=new Promise(r=>fin=r),me=run={stop:v=>{if(!live)return;live=false;if(run===me)run=null;fin(v)}},tb=o.table||null,sc=o.src||null;let cu=null,sw=false,lv=null,nm=null,ch=false;const X={cards:[],field:[]},all=[];
 try{const src=o.cards.slice(0,12),hs=o.hero||src[src.length-1],hi=src.indexOf(hs),ts=o.target||'',ti=ts?src.indexOf(ts):-1,fs=(o.field||[]).filter(x=>x!==hs&&x!==ts).slice(0,SPOT.length-1);
  const S=scene(src.length,{hi,ti,lose:o.lose,v2:o.lose||o.v2&&(o.force||LS(LITE)!=='1')}),dt0=[],spd=o.spd||1,fast=o.fast&&!o.clock,nap=()=>new Promise(r=>setTimeout(r,16));let c0=0;
  /* aba-aba langsung jalan begitu kartu diketuk; gambar & GPU disiapkan di baliknya (dulu disiapkan lebih dulu, terasa seperti lag; Zaenal 30 Des) */
  const cueOn=()=>{c0=performance.now();cu=cue(S,{...o,hero:hs},spd,()=>me.stop(true));if(sc)sc.style.visibility='hidden'};
  if(fast){css();cueOn();await nap();await nap();if(!live)return await done}
  if(!root())throw new Error('webgl2');
  const need=[...new Set([...src,hs,...(ts?[ts]:[]),...fs,o.back||'cards/back.webp'])],im=await Promise.all(need.map(pic));if(!live)return done;
  const TX={};for(let i=0;i<need.length;i++){all.push(TX[need[i]]=tex(im[i]));if(fast&&i%3===2){await nap();if(!live)return await done}}X.cards=src.map(u=>TX[u]);X.hero=TX[hs];X.target=TX[ts]||TX[hs];X.field=fs.map(u=>TX[u]);X.back=TX[o.back||'cards/back.webp'];X.felt=rgb(o.felt);
  gl.bindBuffer(gl.ARRAY_BUFFER,K.pb);gl.bufferData(gl.ARRAY_BUFFER,S.parts,gl.DYNAMIC_DRAW);
  /* meja duel mendekat sambil memudar ke adegan 3D, dan kebalikannya di akhir */
  const blend=t=>{const a=ss(t/(S.v2?.01:XF))*(S.v2?t<S.out+.5?1:0:1-ss((t-S.end+.38)/.38)),z=sw?0:t<S.out?ss(t/.85):1-ss((t-S.end+.5)/.5);el.style.opacity=a.toFixed(3);if(lv&&S.mc){const u=cl((t-S.out)/.5),R=u*u*(3-2*u)*Math.hypot(innerWidth,innerHeight),m=`radial-gradient(circle at ${S.mc.x}px ${S.mc.y}px,#0000 ${R.toFixed(0)}px,#000 ${(R+50).toFixed(0)}px)`;el.style.webkitMaskImage=el.style.maskImage=m;const g=S.rg||(S.rg=lv.ring());g.style.transform=`translate(${S.mc.x-300}px,${S.mc.y-300}px) scale(${(R/300+.02).toFixed(3)})`;g.style.opacity=(1-u*u).toFixed(2)}if(tb)tb.style.transform=z?`scale(${(1+.3*z).toFixed(4)})`:''};
  el.className=S.lose?'l':'';el.style.transition='none';el.style.maskImage=el.style.webkitMaskImage='';el.hidden=false;fit();blend(0);if(tb)tb.style.transformOrigin='50% 45%';draw(S,0,X);
  if(!o.clock){if(!cu)cueOn();await Promise.race([done,new Promise(r=>setTimeout(r,Math.max(0,S.CU*1000*spd-(performance.now()-c0))))]);if(!live)return await done;
   uncue(cu,S,spd)}
  el.onclick=()=>me.stop(true);let t0=0,pt=0,pn=0,flew=false,boom=false,named=false;
  const frame=now=>{if(!live)return;try{if(gl.isContextLost())return me.stop(false);if(!t0){t0=now;pn=now}
    const r=o.clock?o.clock():(now-t0)/1000/spd,t=warp(S,r);if(!o.clock){dt0.push(now-pn);pn=now;
     /* 24 gambar pertama: kalau rata-rata di bawah ±20 per detik, berhenti dan catat */
     if(dt0.length===26){const a=dt0.slice(4).sort((x,y)=>x-y)[11];S.ms=a;if(a>50&&!document.hidden){/* gaya baru terlalu berat: lain kali gaya lama yang lebih ringan; itu pun tersendat 2x = dilewati */if(S.v2)LS(LITE,'1');else LS(SLOW,String((+LS(SLOW)||0)+1));if(!o.force)return me.stop(false)}}}
    if(!flew&&t>=(S.v2?S.hero-WHIP-S.H2*.6:THROW)){flew=true;hit('tap')}
    let k=Math.max(0,t-pt);pt=t;if(!boom&&t>=S.last){boom=true;hit('pachi');hit('pachi',.03);if(S.v2){hit('boom');if(S.lose)hit('doom');const F=el.querySelector('.f');F.animate([{opacity:S.lose?.6:.9},{opacity:0}],{duration:230*spd,easing:'ease-out'})}vib(S.v2?[120,40,160,40,80]:[60,30,90]);burst(S);k=t-S.last}for(;k>0&&boom;k-=1/60)stepCoins(S,Math.min(k,1/60));
    if(S.v2){const k=cl((t-S.hero+WHIP+S.H2+.1)/S.H2);el.querySelector('.v').style.opacity=t<S.hero?(k*.9).toFixed(3):S.lose&&t<S.out?.5:0;if(!ch&&k>0){ch=true;hit('charge')}
     if(!nm&&t>=S.rise+(S.lose?.22:.4)&&t<S.out)nm=title(S,o,t,r,spd)}
    if(!named&&t>=S.title){named=true;try{snd().playYaku(!S.lose,10)}catch(e){}}
    /* gaya 2: selagi meja duel tertutup, permainan memindahkan kartunya (o.swap), jadi mejanya sudah benar saat terlihat lagi */
    if(S.v2&&!sw&&t>=S.rise+.2){sw=true;if(tb)tb.style.transform='';if(o.swap)o.swap()}
    if(S.v2&&!lv&&t>=S.out){lv=leave(S,o,src,t,r,spd);S.gone=true}
    draw(S,r,X);blend(t);if(t>=S.end)return me.stop(true);requestAnimationFrame(frame)}catch(e){console.warn(e);me.stop(false)}};
  addEventListener('resize',fit);done.then(()=>removeEventListener('resize',fit));requestAnimationFrame(frame);
  /* tab disembunyikan / gambar macet: permainan tidak boleh menunggu selamanya */
  if(!o.clock)setTimeout(()=>me.stop(true),(realEnd(S)*spd+2.5)*1000);
  const r=await done;last.ms=S.ms||0;return r||sw
 }catch(e){console.warn(e);if(live)me.stop(false);return sw}
 finally{if(lv){const x=lv;setTimeout(()=>x.off(),live?0:260)}if(cu&&cu.tb)cu.tb.cancel();if(nm){const x=nm;setTimeout(()=>x.remove(),240)}if(el)el.querySelector('.v').style.opacity=0;if(gl)all.forEach(t=>gl.deleteTexture(t));if(sc)sc.style.visibility='';if(cu&&cu.isConnected){const x=cu;x.style.pointerEvents='none';x.animate([{opacity:1},{opacity:0}],{duration:200,fill:'forwards'});setTimeout(()=>x.remove(),210)}
  /* dilewati di tengah jalan: memudar cepat ke meja */
  if(tb){const f=tb.style.transform;tb.style.transform='';tb.style.transformOrigin='';if(f&&f!=='scale(1.0000)')tb.animate([{transform:f,transformOrigin:'50% 45%'},{transform:'none',transformOrigin:'50% 45%'}],{duration:240,easing:'ease-out'})}
  if(!run&&el){el.onclick=null;el.style.transition='opacity .22s';el.style.opacity=0;const x=el;setTimeout(()=>{if(!run){x.hidden=true;x.style.maskImage=x.style.webkitMaskImage=''}},240)}}}
/* halaman uji: meja duel tiruan, supaya transisi masuk & baliknya ikut terlihat */
async function demo(o){const d=document.createElement('div'),im=(a,w,x='')=>a.map(s=>`<img src="${esc(s)}" alt="" style="width:${w};border-radius:4px;box-shadow:0 2px 5px #0006;${x}">`).join(''),bk=o.back||'cards/back.webp';
 d.style.cssText='position:fixed;inset:0;z-index:79;background:#97191f;overflow:hidden;touch-action:none';
 d.innerHTML=`<div style="height:100%;max-width:560px;margin:auto;box-sizing:border-box;padding:18px 14px;display:flex;flex-direction:column;justify-content:space-between"><div style="display:flex;justify-content:center;gap:4px">${im(Array(5).fill(bk),'11%')}</div><div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px">${im([bk,o.target,...o.field],'21%')}</div><div style="display:flex;justify-content:center;gap:4px">${im(o.lose?o.hand:[o.hero,...o.hand],'19%')}</div></div>`;
 const bx=d.firstChild,mn=document.createElement('div');mn.style.cssText='display:flex;justify-content:center;gap:3px;min-height:36px';mn.innerHTML=o.v2?im(o.cards,'22px','visibility:hidden;'):'';bx.insertBefore(mn,o.lose?bx.children[1]:bx.lastChild);
 const I=d.querySelectorAll('img'),hc=o.lose?I[4]:I[7+o.field.length+(o.v2?o.cards.length:0)],tc=I[6+(o.lose?o.cards.length:0)],swap=()=>{tc.style.visibility='hidden';hc.style.display='none';[...mn.children].forEach(e=>e.style.visibility='')},dest=()=>[...mn.children];
 document.body.appendChild(d);try{await new Promise(r=>setTimeout(r,700));return await play({...o,swap,dest,src:o.lose?null:hc,from:hc.getBoundingClientRect(),table:d.firstChild,felt:'rgb(151,25,31)'})}finally{setTimeout(()=>{d.animate([{opacity:1},{opacity:0}],{duration:250}).finished.finally(()=>d.remove())},650)}}
/* pemanasan di awal pertandingan, sedikit-sedikit: shader dirakit & sekali digambar diam-diam, supaya adegan pertama tidak menunggu */
let warming=false;
async function warm(){if(warming||why()||K&&gl&&!gl.isContextLost())return;warming=true;const z=()=>new Promise(r=>setTimeout(r,180)),t=[];try{if(!base())return;
  for(const k in SH){await z();if(run||K)return;PC[k]=PC[k]||prog(SH[k])}await z();if(run||K)return;K=kit();fit();await z();if(run)return;
  const c=document.createElement('canvas');c.width=c.height=4;const x=tex(c);t.push(x);const S=scene(3,{hi:1,ti:2,v2:true}),X={cards:[x,x,x],hero:x,target:x,field:[x],back:x,felt:[.6,.1,.1]};
  gl.bindBuffer(gl.ARRAY_BUFFER,K.pb);gl.bufferData(gl.ARRAY_BUFFER,S.parts,gl.DYNAMIC_DRAW);for(const r of[.2,S.hero+.05,S.out]){draw(S,r,X);await z();if(run)return}
 }catch(e){console.warn(e)}finally{warming=false;try{t.forEach(x=>gl.deleteTexture(x))}catch(e){}}}
const last={ms:0};
window.HPO_Y3D={play,demo,warm,why,last,slowReset:()=>{LS(SLOW,null);LS(LITE,null)},lite:()=>LS(LITE)==='1',skip:()=>run&&run.stop(true),hide:()=>run&&run.stop(false)};
})();
