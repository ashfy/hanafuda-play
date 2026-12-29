/* Hanafuda Play — adegan 3D saat yaku pemain membuat lawan bangkrut. Baru untuk Developer (saklar di #yaku3d).
   Meja lak merah-hitam bermotif ombak emas: kartu yaku dibanting mengelilingi tumpukan koin lawan, kartu terakhir
   menghancurkannya, lalu kartu-kartu bangkit berjajar dan menyala satu per satu. WebGL2 langsung, tanpa pustaka.
   HPO_Y3D.play({cards:[src], k:'五光', t:'Gokō', pts:20, opp:'Kuro', more:'+ Tane'}) → Promise<true|false>
     false = tidak ditampilkan (HP lemah, "kurangi gerakan", gambar gagal, atau tersendat); permainan lanjut seperti biasa.
   HPO_Y3D.on() = saklar menyala DAN akun developer. force:true (halaman uji) melewati catatan "HP lemah". */
(function(){
const KEY='hpo-y3d',SLOW='hpo-y3d-slow';
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const EN=()=>!!(window.HPO_I18N&&HPO_I18N.get&&HPO_I18N.get()==='en');
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){return null}};
let SD=null;const snd=()=>SD||window.HPO_SND,hit=(n,d)=>{try{snd().play(n,d)}catch(e){}},vib=p=>{try{snd().vib(p)}catch(e){}};
const on=()=>LS(KEY)==='1'&&!!(window.HPO_THEME&&HPO_THEME.isAdmin&&HPO_THEME.isAdmin());
const set=v=>LS(KEY,v?'1':null);
/* alasan tidak jalan di HP ini, '' = bisa */
function why(){if(RM.matches)return'gerak';if(!window.WebGL2RenderingContext)return'webgl';
 if((navigator.deviceMemory||8)<=2||(navigator.hardwareConcurrency||8)<=2)return'lemah';if(+LS(SLOW)>=2)return'tersendat';return''}

/* ---------- matriks (kolom dulu) ---------- */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const persp=(f,a,n,z)=>{const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0])};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],nrm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const look=(e,t)=>{const z=nrm(sub(e,t)),x=nrm(crs([0,1,0],z)),y=crs(z,x);return{m:new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]),x,y,z}};
/* geser · putar Y · putar X · putar Z · skala */
const trs=(p,ry,rx,rz,s=1)=>{const a=Math.cos(ry),b=Math.sin(ry),c=Math.cos(rx),d=Math.sin(rx),e=Math.cos(rz),f=Math.sin(rz);
 return new Float32Array([(a*e+b*d*f)*s,c*f*s,(-b*e+a*d*f)*s,0,(-a*f+b*d*e)*s,c*e*s,(b*f+a*d*e)*s,0,b*c*s,-d*s,a*c*s,0,p[0],p[1],p[2],1])};
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,mix3=(a,b,k)=>a.map((x,i)=>mix(x,b[i],k)),ss=x=>{x=cl(x);return x*x*(3-2*x)},out=x=>1-Math.pow(1-cl(x),3);

/* ---------- shader ---------- */
const H='#version 300 es\nprecision highp float;';
const SH={
/* langit & lantai jauh: satu segitiga layar penuh */
sky:[`${H}out vec2 v;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=p*2.-1.;gl_Position=vec4(v,.9999,1.);}`,
`${H}in vec2 v;uniform vec3 X,Y,Z;uniform vec2 F;uniform float T;out vec4 o;void main(){vec3 d=normalize(X*v.x*F.x+Y*v.y*F.y-Z);float h=d.y;
 vec3 c=mix(vec3(.46,.09,.07),vec3(.06,.02,.035),smoothstep(-.02,.55,h));c+=vec3(.95,.55,.18)*exp(-abs(h)*16.)*.42;
 float a=atan(d.x,-d.z);c+=vec3(.9,.5,.2)*.05*smoothstep(.2,1.,sin(a*22.+T*.25))*exp(-max(h,0.)*3.);o=vec4(c,1.);}`],
/* lantai lak: ombak emas (seigaiha), cincin hentakan, tembus sedikit supaya pantulan terlihat */
flr:[`${H}uniform mat4 V;out vec2 w;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;w=p*40.;gl_Position=V*vec4(w.x,0.,w.y,1.);}`,
`${H}in vec2 w;uniform vec3 R[13];uniform float T,L;uniform vec3 E;out vec4 o;
 float sei(vec2 p){p*=1.15;float m=1e3;float r=9.;for(int k=2;k>=0;k--){float row=floor(p.y*2.)+float(k);vec2 c=vec2((floor(p.x-.5*mod(row,2.))+.5+.5*mod(row,2.)),row*.5);float d=length((p-c)*vec2(1.,1.));if(d<.5&&p.y<=c.y+.5)r=d;}
  if(r>1.)return 0.;float f=fwidth(p.x)+fwidth(p.y);float g=abs(fract(r*6.)-.5)/6.;return smoothstep(.014+f,.014,abs(g-.083+.083)-.0)*smoothstep(.35,.05,f);}
 void main(){float dist=length(w-E.xz);vec3 c=vec3(.055,.012,.016);float g=0.;
 for(int i=0;i<13;i++){float t=T-R[i].z;if(t<0.||t>1.6)continue;float d=length(w-R[i].xy),r=t*(i==12?6.5:3.);g+=exp(-pow((d-r)*(i==12?3.:6.),2.))*(1.-t/1.6)*(i==12?1.6:.8);g+=exp(-d*3.5)*exp(-t*7.)*1.4;}
 float s=sei(w);c+=vec3(.95,.66,.26)*(s*(.13+.35*L*exp(-dot(w,w)*.05))+g*(.35+s*1.6));
 float fog=smoothstep(7.,30.,dist);c=mix(c,vec3(.62,.2,.1),fog);o=vec4(c,mix(.8,1.,fog));}`],
/* kartu: balok tipis; depan, belakang, tepi */
crd:[`${H}layout(location=0)in vec3 p;layout(location=1)in vec3 u;uniform mat4 V,M;out vec3 t;out vec3 n;out float y;void main(){t=u;vec4 q=M*vec4(p,1.);y=q.y;n=mat3(M)*vec3(0.,0.,1.);gl_Position=V*q;}`,
`${H}in vec3 t,n;in float y;uniform sampler2D A,B;uniform float G,S,D;out vec4 o;void main(){vec3 c;float l=.62+.38*abs(n.z)+.12*n.y;
 if(t.z<.5)c=texture(A,t.xy).rgb*l;else if(t.z<1.5)c=texture(B,t.xy).rgb*l;else c=vec3(.93,.7,.3)*(.55+.6*G);
 if(t.z<1.5){c+=c*G*.35;float b=t.x*.8+t.y*.6;c+=vec3(1.,.93,.7)*.75*exp(-pow((b-S)*9.,2.));}
 if(D>0.){if(y<0.)discard;c*=.42*exp(-y*.55);}o=vec4(c,1.);}`],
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
`${H}in float k,r,f;out vec4 o;void main(){if(f<=0.)discard;vec2 p=gl_PointCoord*2.-1.;float c=cos(r),s=sin(r);p=mat2(c,s,-s,c)*p;
 if(k<.5){if(abs(p.x)>.62||abs(p.y)>.5+.12*sin(p.x*7.))discard;o=vec4(vec3(1.,.78,.33)*f,f);}
 else if(k<1.5){p.x*=1.5;float d=length(p-vec2(0.,-.1));if(d>.85||(p.y>.45&&abs(p.x)<(p.y-.45)*.7))discard;o=vec4(mix(vec3(.98,.86,.82),vec3(.86,.22,.24),smoothstep(.1,.9,.5-p.y*.5))*f,f);}
 else{float d=length(p);float g=exp(-d*d*4.)*f;o=vec4(vec3(1.,.8,.45)*g,0.);}}`]};

/* ---------- alat gambar (satu konteks, dipakai ulang) ---------- */
let el=null,cv=null,gl=null,K=null,run=null;
const CSS=`#y3d{position:fixed;inset:0;z-index:80;background:#12060a;overflow:hidden;cursor:pointer;opacity:0;transition:opacity .16s;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
#y3d[hidden]{display:none}#y3d.on{opacity:1}#y3d canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#y3d .y3p{position:absolute;left:50%;bottom:max(12vh,calc(64px + env(safe-area-inset-bottom)));transform:translateX(-50%);width:max-content;max-width:94vw;text-align:center;color:#f8efe0}
#y3d .y3k{display:flex;justify-content:center;gap:.06em;font:800 min(17vw,13vh,104px)/1 "Shippori Mincho B1",serif;color:#ffe3a0;text-shadow:0 3px 0 #5d0f12,0 0 26px #ff9c3a99}#y3d .y3k.n4{font-size:min(14vw,12vh,92px)}#y3d .y3k b{font-weight:800;opacity:0}
#y3d .y3l{display:inline-flex;align-items:center;gap:12px;margin-top:12px;padding:9px 18px 9px 20px;background:#12060ae6;border-block:2px solid #d9a441;opacity:0;font:700 17px/1.3 Inter,system-ui,sans-serif;text-align:left}
#y3d .y3l small{display:block;font-weight:500;font-size:13.5px;opacity:.85}#y3d .y3l em{font:800 26px/1 "Shippori Mincho B1",serif;color:#ffd573;white-space:nowrap}
#y3d .y3b{position:absolute;right:-6px;top:-50px;padding:7px 13px;border:3px solid #f6e3bd;border-radius:9px;background:#b3262b;color:#fff;font:800 19px/1 Inter,system-ui,sans-serif;letter-spacing:.02em;opacity:0;transform:rotate(7deg);box-shadow:0 6px 18px #0008}
#y3d .y3s{position:absolute;left:0;right:0;bottom:max(18px,env(safe-area-inset-bottom));text-align:center;color:#f8efe0b3;font:500 14px/1.3 Inter,system-ui,sans-serif}`;
function prog(s){const p=gl.createProgram();s.forEach((c,i)=>{const h=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER);gl.shaderSource(h,c);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error('y3d shader '+gl.getShaderInfoLog(h));gl.attachShader(p,h)});
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('y3d link '+gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name.replace('[0]','');u[a]=gl.getUniformLocation(p,a)}return{p,u}}
const buf=(d,m)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,m||gl.STATIC_DRAW);return b};
const NC=54,W=.5,HH=.82,TH=.025;
function kit(){const P={};for(const k in SH)P[k]=prog(SH[k]);
 /* kartu */
 const f=[],q=(a,b,c,d,t)=>{const U=[[0,1],[1,1],[1,0],[0,0]],v=[a,b,c,d];[0,1,2,0,2,3].forEach(i=>f.push(...v[i],...U[i],t))},w=W,h=HH,z=TH;
 q([-w,-h,z],[w,-h,z],[w,h,z],[-w,h,z],0);q([w,-h,-z],[-w,-h,-z],[-w,h,-z],[w,h,-z],1);
 q([w,-h,z],[w,-h,-z],[w,h,-z],[w,h,z],2);q([-w,-h,-z],[-w,-h,z],[-w,h,z],[-w,h,-z],2);q([-w,h,z],[w,h,z],[w,h,-z],[-w,h,-z],2);q([-w,-h,-z],[w,-h,-z],[w,-h,z],[-w,-h,z],2);
 const card=gl.createVertexArray();gl.bindVertexArray(card);buf(new Float32Array(f));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
 /* koin */
 const c=[],r=.26,y=.032,N=20;for(let i=0;i<N;i++){const a=i/N*6.28319,b=(i+1)/N*6.28319,A=[Math.cos(a)*r,Math.sin(a)*r],B=[Math.cos(b)*r,Math.sin(b)*r];
  for(const s of[1,-1])c.push(0,y*s,0,0,A[0],y*s,A[1],0,B[0],y*s,B[1],0);c.push(A[0],y,A[1],1,A[0],-y,A[1],1,B[0],-y,B[1],1,A[0],y,A[1],1,B[0],-y,B[1],1,B[0],y,B[1],1)}
 const coin=gl.createVertexArray();gl.bindVertexArray(coin);buf(new Float32Array(c));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,16,12);
 const inst=buf(new Float32Array(NC*16),gl.DYNAMIC_DRAW);for(let i=0;i<4;i++){gl.enableVertexAttribArray(2+i);gl.vertexAttribPointer(2+i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(2+i,1)}
 const part=gl.createVertexArray();gl.bindVertexArray(part);const pb=buf(new Float32Array(10),gl.DYNAMIC_DRAW);[[3,0],[3,12],[4,24]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,o)});
 const none=gl.createVertexArray();gl.bindVertexArray(null);return{P,card,coin,cn:c.length/4,inst,part,pb,none}}
function root(){if(el&&el.isConnected&&gl&&!gl.isContextLost())return true;
 if(!document.getElementById('y3dcss')){const s=document.createElement('style');s.id='y3dcss';s.textContent=CSS;document.head.appendChild(s)}
 if(el)el.remove();el=document.createElement('div');el.id='y3d';el.hidden=true;el.setAttribute('translate','no');el.innerHTML='<canvas></canvas><div class="y3p" aria-live="polite"></div><div class="y3s"></div>';document.body.appendChild(el);
 cv=el.firstChild;gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)return false;K=kit();return true}
const pic=src=>new Promise((ok,no)=>{const i=new Image();if(!/^(blob|data):/.test(src))i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>no(new Error('gambar'));i.src=src;setTimeout(()=>no(new Error('lama')),2500)});
function tex(im){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}

/* ---------- adegan ---------- */
function rows(n,tall){const per=tall?(n<=3?3:n<=6?3:4):(n<=6?6:5),R=Math.ceil(n/per),o=[];let k=0;for(let r=0;r<R;r++){const c=Math.ceil((n-k)/(R-r));for(let i=0;i<c;i++)o.push([i-(c-1)/2,(R-1)/2-r,c]);k+=c}return{o,R,C:Math.max(...o.map(x=>x[2]))}}
function scene(n){const gap=Math.min(.17,.75/n),first=.38,last=first+(n-1)*gap+.16,rise=last+.3,step=Math.min(.09,.5/n),title=rise+.62+n*step*.5,end=title+1.6;
 const S={n,first,last,rise,step,title,end,ring:[],coins:[]};
 const tall=innerWidth/innerHeight<.85,rx=tall?1.05:1.9,rz=tall?1.7:1.35;
 S.at=[...Array(n)].map((_,i)=>{const L=i===n-1,a=(i/(Math.max(1,n-1)))*6.283+2.2,t=L?last:first+i*gap;const p=L?[0,.09,0]:[Math.cos(a)*rx,.03+i*.006,Math.sin(a)*rz];S.ring.push([p[0],p[2],t]);return{t,p,ry:L?.12:a*.7,L}});
 /* tiga tumpuk koin lawan */
 [[0,0,22],[-.5,.22,17],[.46,.3,15]].forEach(([x,z,m])=>{for(let i=0;i<m;i++)S.coins.push({p:[x+(Math.random()-.5)*.05,.034+i*.066,z+(Math.random()-.5)*.05],v:null,ry:Math.random()*6,rx:0,rz:0,w:[0,0]})});
 const L=rows(n,tall);S.slot=L.o.map(([x,y,c])=>[x*1.14,0,-Math.abs(x)*.16+(tall?0:0),y*1.8,x]);const hw=L.C*1.14/2+.12,hh=L.R*1.8/2+.1;S.cy=hh+.55;S.hw=hw;S.hh=hh;S.tall=tall;
 /* partikel: [asal, kecepatan, lahir, acak, jenis, umur] · 0 serpih emas, 1 kelopak, 2 percikan */
 const p=[],R=Math.random,add=(o,v,t,k,l)=>p.push(...o,...v,t,R(),k,l);
 S.at.forEach(c=>{for(let i=0;i<(c.L?60:14);i++){const a=R()*6.283,s=(c.L?3.5:1.8)*(.4+R());add([c.p[0],.06,c.p[2]],[Math.cos(a)*s,(c.L?3.6:1.7)*(.3+R()),Math.sin(a)*s],c.t,2,.35+R()*.5)}});
 for(let i=0;i<150;i++){const a=R()*6.283,s=1+R()*3.2;add([0,.4,0],[Math.cos(a)*s,2.6+R()*4.2,Math.sin(a)*s],last+R()*.05,0,1.6+R()*1.8)}
 for(let i=0;i<70;i++)add([(R()-.5)*9,S.cy+hh+.5+R()*2.5,(R()-.5)*5+.6],[(R()-.5)*.8,-.9-R()*.7,(R()-.5)*.5],rise+R()*1.1,1,3.2);
 S.parts=new Float32Array(p);S.pn=p.length/10;return S}
function burst(S){for(const c of S.coins){const a=Math.atan2(c.p[2]-.1,c.p[0])+(Math.random()-.5)*1.6,s=1.2+Math.random()*3.4;c.v=[Math.cos(a)*s,1.8+Math.random()*4.6*(.4+c.p[1]),Math.sin(a)*s];c.w=[(Math.random()-.5)*22,(Math.random()-.5)*22]}}
function stepCoins(S,dt){for(const c of S.coins){if(!c.v)continue;c.v[1]-=11*dt;for(let i=0;i<3;i++)c.p[i]+=c.v[i]*dt;c.rx+=c.w[0]*dt;c.rz+=c.w[1]*dt;
 if(c.p[1]<.034&&c.v[1]<0){c.p[1]=.034;if(c.v[1]>-1.1){c.v=[0,0,0];c.w=[0,0];c.rx=Math.round(c.rx/Math.PI)*Math.PI;c.rz=0;c.v=null}else{c.v[1]*=-.38;c.v[0]*=.6;c.v[2]*=.6;c.w=c.w.map(x=>x*.5)}}}}
/* letak kartu i pada detik t → matriks, cahaya, kilap */
function pose(S,i,t){const c=S.at[i],q=S.slot[i],fall=.3;if(t<c.t-fall)return null;const flat=-Math.PI/2;/* terbuka, supaya kartu yakunya langsung terlihat */
 if(t<c.t){const k=1-(c.t-t)/fall,e=k*k;return{m:trs([c.p[0]*(1.5-.5*e),mix(c.L?6.5:4.5,c.p[1],e),c.p[2]*(1.5-.5*e)],c.ry+(1-e)*1.2,flat-(1-e)*(c.L?0:2.4),0,c.L?1.18:1),g:0,s:-1}}
 const t0=S.rise+i*S.step,k=cl((t-t0)/.62);if(k<=0)return{m:trs(c.p,c.ry,flat,0,c.L?1.18:1),g:.6*Math.exp(-(t-c.t)*7),s:-1};
 const e=ss(k),o=out(k),bob=Math.sin((t-t0)*1.7+i)*.035*e,to=[q[0],S.cy+q[3]+bob,q[2]];
 const u=t-t0-.5,g=u<0?0:.45+.85*Math.exp(-u*4.5);
 return{m:trs([mix(c.p[0],to[0],e),mix(c.p[1],to[1],o)+Math.sin(k*Math.PI)*.35,mix(c.p[2],to[2],e)+Math.sin(k*Math.PI)*.7],mix(c.ry,-q[4]*.07,e)+(1-o)*(i%2?-3.1416:3.1416)*(k>0?e:0)*2,flat*(1-o),0,mix(c.L?1.18:1,1,e)),g,s:u<0?-1:-.2+u*2.4}}
function camera(S,t,a){const f=.87,tn=Math.tan(f/2),far=S.tall?1.75:1,bot=S.tall?.36:.4;
 /* bingkai akhir: kartu di bagian atas layar, nama yaku di bawah */
 const D=Math.max(S.hw/(tn*a),S.hh/(tn*(1-bot)))+.7,dn=D*tn*bot;
 const A={e:[-2.9*far*.8,.75,4.3*far],l:[0,.75,0]},B={e:[-1.1,1.15,3.9*far],l:[0,.6,0]},C={e:[.35,S.cy-dn+.9,D],l:[0,S.cy-dn,0]};
 let e,l;if(t<S.last){const k=ss(t/S.last);e=mix3(A.e,B.e,k);l=mix3(A.l,B.l,k)}else{const k=ss((t-S.last-.08)/1.05);e=mix3(B.e,C.e,k);l=mix3(B.l,C.l,k);e[0]-=Math.max(0,t-S.last-1)*.13;e[2]-=Math.max(0,t-S.title)*.1}
 const u=t-S.last;if(u>0&&u<.5){const s=.16*Math.exp(-u*8);e[0]+=Math.sin(u*75)*s;e[1]+=Math.cos(u*88)*s;l[1]+=Math.sin(u*80)*s*.6}
 e[1]=Math.max(e[1],.35);const v=look(e,l);return{e,v,a,tn,VP:mul(persp(f,a,.1,90),v.m)}}
const MIR=new Float32Array([1,0,0,0,0,-1,0,0,0,0,1,0,0,0,0,1]);
function draw(S,t,A,B){const w=cv.width,h=cv.height,c=camera(S,t,w/h),{P}=K,V=c.VP;gl.viewport(0,0,w,h);gl.disable(gl.BLEND);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
 let q=P.sky;gl.useProgram(q.p);gl.bindVertexArray(K.none);gl.disable(gl.DEPTH_TEST);gl.uniform3fv(q.u.X,c.v.x);gl.uniform3fv(q.u.Y,c.v.y);gl.uniform3fv(q.u.Z,c.v.z);gl.uniform2f(q.u.F,c.tn*c.a,c.tn);gl.uniform1f(q.u.T,t);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.DEPTH_TEST);const ps=S.at.map((_,i)=>pose(S,i,t));
 gl.bindBuffer(gl.ARRAY_BUFFER,K.inst);const im=S.im||(S.im=new Float32Array(NC*16));S.coins.forEach((k,i)=>im.set(trs(k.p,k.ry,k.rx,k.rz),i*16));gl.bufferSubData(gl.ARRAY_BUFFER,0,im);
 const cards=D=>{const q=P.crd;gl.useProgram(q.p);gl.bindVertexArray(K.card);gl.uniform1i(q.u.A,0);gl.uniform1i(q.u.B,1);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,B);gl.activeTexture(gl.TEXTURE0);
  gl.uniformMatrix4fv(q.u.V,false,D?mul(V,MIR):V);gl.uniform1f(q.u.D,D);ps.forEach((p,i)=>{if(!p)return;gl.bindTexture(gl.TEXTURE_2D,A[i]);gl.uniformMatrix4fv(q.u.M,false,p.m);gl.uniform1f(q.u.G,p.g);gl.uniform1f(q.u.S,p.s);gl.drawArrays(gl.TRIANGLES,0,36)})};
 const coins=D=>{const q=P.cin;gl.useProgram(q.p);gl.bindVertexArray(K.coin);gl.uniformMatrix4fv(q.u.V,false,V);gl.uniform1f(q.u.D,D);gl.drawArraysInstanced(gl.TRIANGLES,0,K.cn,S.coins.length)};
 cards(1);coins(1);
 /* lantai menutup pantulan, tembus sedikit */
 gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);q=P.flr;gl.useProgram(q.p);gl.bindVertexArray(K.none);gl.uniformMatrix4fv(q.u.V,false,V);const R=new Float32Array(39).fill(1e3);S.ring.forEach((r,i)=>R.set(r,(i===S.n-1?12:i)*3));gl.uniform3fv(q.u.R,R);gl.uniform1f(q.u.T,t);gl.uniform1f(q.u.L,ss((t-S.rise)/1));gl.uniform3fv(q.u.E,c.e);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 gl.disable(gl.BLEND);coins(0);
 /* cahaya, lalu kartu di depannya */
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);q=P.glo;gl.useProgram(q.p);gl.bindVertexArray(K.none);gl.uniformMatrix4fv(q.u.V,false,V);gl.uniform2f(q.u.Q,W+.75,HH+.75);gl.uniform2f(q.u.I,W,HH);gl.uniform3f(q.u.C,1,.55,.18);
 ps.forEach(p=>{if(!p||p.g<.02)return;gl.uniformMatrix4fv(q.u.M,false,p.m);gl.uniform1f(q.u.G,p.g*.75);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)});
 gl.depthMask(true);gl.disable(gl.BLEND);cards(0);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);q=P.prt;gl.useProgram(q.p);gl.bindVertexArray(K.part);gl.uniformMatrix4fv(q.u.V,false,V);gl.uniform1f(q.u.T,t);gl.uniform1f(q.u.P,h/c.tn);gl.drawArrays(gl.POINTS,0,S.pn);gl.depthMask(true);gl.bindVertexArray(null)}

const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function panel(o){const p=el.querySelector('.y3p'),e=EN(),ch=[...o.k];
 p.innerHTML=`<div class="y3k${ch.length>3?' n4':''}">${ch.map(c=>`<b>${esc(c)}</b>`).join('')}</div><div class="y3l"><span>${esc(o.t)}${o.more?`<small>${esc(o.more)}</small>`:''}</span><em>+${+o.pts}文</em></div><div class="y3b">${esc(o.opp)} ${e?'is bankrupt!':'bangkrut!'}</div>`;
 el.querySelector('.y3s').textContent=e?'Tap to skip':'Ketuk untuk lewati';return p}
function show(p){[...p.querySelectorAll('.y3k b')].forEach((b,i)=>b.animate([{opacity:0,transform:'scale(2.1) translateY(-.2em)'},{opacity:1,transform:'scale(.94)',offset:.7},{opacity:1,transform:'none'}],{duration:260,delay:i*90,easing:'cubic-bezier(.5,0,.8,.4)',fill:'both'}));
 const n=p.querySelectorAll('.y3k b').length*90;p.querySelector('.y3l').animate([{opacity:0,clipPath:'inset(0 50%)'},{opacity:1,clipPath:'inset(0 0)'}],{duration:300,delay:n+80,easing:'ease-out',fill:'both'});
 p.querySelector('.y3b').animate([{opacity:0,transform:'rotate(7deg) scale(1.9)'},{opacity:1,transform:'rotate(7deg) scale(.95)',offset:.75},{opacity:1,transform:'rotate(7deg)'}],{duration:260,delay:n+420,fill:'both'});hit('pachi',(n+420+150)/1000)}

/* o.clock (uji): fungsi → detik, supaya satu saat adegan bisa difoto */
async function play(o){const w=why();if(w&&!(o.force&&(w==='lemah'||w==='tersendat')))return false;if(run)run.stop(false);SD=o.snd||null;
 let live=true,fin;const done=new Promise(r=>fin=r),me=run={stop:v=>{if(!live)return;live=false;if(run===me)run=null;fin(v)}};let A=[],B=null;
 try{if(!root())throw new Error('webgl2');const src=o.cards.slice(0,12),im=await Promise.all([...src,o.back||'cards/back.webp'].map(pic));if(!live)return done;
  A=im.slice(0,-1).map(tex);B=tex(im[im.length-1]);const S=scene(src.length),p=panel(o),dt0=[];
  gl.bindBuffer(gl.ARRAY_BUFFER,K.pb);gl.bufferData(gl.ARRAY_BUFFER,S.parts,gl.DYNAMIC_DRAW);
  const fit=()=>{const d=Math.min(devicePixelRatio||1,1.5);cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d)};
  el.hidden=false;fit();draw(S,0,A,B);void el.offsetWidth;el.classList.add('on');
  el.onclick=()=>me.stop(true);const spd=o.spd||1;let t0=0,pt=0,pn=0,i=0,boom=false,named=false;
  const frame=now=>{if(!live)return;try{if(gl.isContextLost())return me.stop(false);if(!t0){t0=now;pn=now}
    const t=o.clock?o.clock():(now-t0)/1000/spd;if(!o.clock){dt0.push(now-pn);pn=now;
     /* 24 gambar pertama: kalau rata-rata di bawah ±20 per detik, berhenti dan catat */
     if(dt0.length===26){const a=dt0.slice(4).sort((x,y)=>x-y)[11];S.ms=a;if(a>50&&!document.hidden){LS(SLOW,String((+LS(SLOW)||0)+1));if(!o.force)return me.stop(false)}}}
    while(i<S.n&&t>=S.at[i].t){const c=S.at[i++];hit('pachi');if(c.L)vib([30,40,70])}
    let k=Math.max(0,t-pt);pt=t;if(!boom&&t>=S.last){boom=true;burst(S);k=t-S.last}for(;k>0&&boom;k-=1/60)stepCoins(S,Math.min(k,1/60));
    if(!named&&t>=S.title){named=true;show(p);try{snd().playYaku(true,10)}catch(e){}}
    draw(S,t,A,B);if(t>=S.end)return me.stop(true);requestAnimationFrame(frame)}catch(e){console.warn(e);me.stop(false)}};
  addEventListener('resize',fit);done.then(()=>removeEventListener('resize',fit));requestAnimationFrame(frame);
  /* tab disembunyikan / gambar macet: permainan tidak boleh menunggu selamanya */
  if(!o.clock)setTimeout(()=>me.stop(true),(S.end*spd+2.5)*1000);
  const r=await done;last.ms=S.ms||0;return r
 }catch(e){console.warn(e);if(live)me.stop(false);return false}
 finally{if(gl&&A)[...A,B].forEach(t=>t&&gl.deleteTexture(t));if(!run&&el){el.classList.remove('on');el.onclick=null;const x=el;setTimeout(()=>{if(!run){x.hidden=true;x.querySelector('.y3p').innerHTML=''}},180)}}}
const last={ms:0};
window.HPO_Y3D={play,on,set,why,last,slowReset:()=>LS(SLOW,null),hide:()=>run&&run.stop(false)};
})();
