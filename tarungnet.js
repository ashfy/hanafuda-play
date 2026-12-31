/* Hanafuda Play — Tarung Pet online (KHUSUS DEVELOPER, permintaan Zaenal 31 Des 2026): lawan teman dengan kode room.
   HP ke HP langsung (WebRTC); Supabase Realtime hanya mempertemukan (saluran umum `tp-<kode>`). Kalau jaringan menolak
   sambungan langsung, data lewat Supabase dengan laju lebih rendah. Tidak ada tabel atau perubahan server.
   Pembuat room (tuan) menghitung pertarungan; tamu mengirim tombol, menebak gerakannya sendiri, lalu dibetulkan paket tuan.
   Di HP tamu semuanya dicerminkan (kiri-kanan dan nomor petarung), jadi setiap orang selalu melihat petnya di kiri. */
(function(){
const G=typeof window!=='undefined'?window:globalThis;if(G.HPO_TPN)return;
const LIHAT={A:['n','pf'],q:['dus']};/* catatan milik tampilan, jangan ditimpa paket */
const bul=v=>typeof v==='number'?Math.round(v*1e3)/1e3:v,polos=(o,buang)=>{const r={};for(const k in o)if(!buang.includes(k)&&o[k]!==undefined&&typeof o[k]!=='function')r[k]=bul(o[k]);return r};
const no=(D,o)=>o.$||(o.$=D.no=(D.no||0)+1);
const pA=(D,A)=>{no(D,A);return polos(A,LIHAT.A)},pQ=(D,q)=>{no(D,q);const r=polos(q,['A','own','dus']);r.A=no(D,q.A);if(q.own)r.o=q.own.i;return r};
const SB=['g','ai','deck','used','stock','atk','invA','buf','in','hand','kocok','rl','rel'];
/* keadaan pertarungan → data polos */
function paket(D){const A=new Map,cat=a=>a&&(A.has(a.$)&&a.$||A.set(no(D,a),pA(D,a)),a.$)||0;
 const S=D.S.map(s=>{const r=polos(s,SB);r.atk=cat(s.atk);r.ivA=s.invA?no(D,s.invA):0;r.hand=s.hand;r.buf=polos(s.buf,[]);r.in={x:bul(s.in.x),down:!!s.in.down,up:!!s.in.up};return r}),shots=D.shots.map(q=>{cat(q.A);return pQ(D,q)});
 return{S,shots,A:[...A.values()],items:D.items.map(q=>polos(q,[])),bom:D.bom.map(q=>polos(q,[])),nb:D.nb,wk:D.t,frz:bul(D.frz),over:D.over,no:D.no||0,n:D.n||0}}
const b=(o,...k)=>{for(const x of k)if(typeof o[x]==='number')o[x]=-o[x]},T=i=>i===0?1:i===1?0:i;
const cA=a=>{a.by=T(a.by);b(a,'dir','tx','x0','jd','d0');return a},cQ=q=>{q.by=T(q.by);if('o'in q)q.o=T(q.o);b(q,'x','vx','off');return q};
/* cermin untuk tamu (mengubah p) */
function cermin(p){p.S.forEach(s=>{s.i=T(s.i);b(s,'x','vx','dir','rd','jd');b(s.in,'x')});p.S.reverse();p.shots.forEach(cQ);p.A.forEach(cA);p.items.forEach(q=>{q.by=T(q.by);b(q,'x','vx')});(p.bom||[]).forEach(q=>{q.ow=T(q.ow);b(q,'x','vx')});if(p.over)p.over={w:T(p.over.w)};return p}
const timpa=(o,n,simpan)=>{for(const k in o)if(!(k in n)&&!simpan.includes(k))delete o[k];return Object.assign(o,n)};
/* data polos → keadaan pertarungan, benda lama dipakai lagi supaya tampilannya tidak berkedip */
const tandaA=D=>{const m=new Map,t=a=>{if(a&&a.$)m.set(a.$,a)};D.S.forEach(s=>{t(s.atk);t(s.invA)});D.shots.forEach(q=>t(q.A));return m};
function pasangS(D,n,i,M,lamaA){const deck=G.HPO_TP.DECK,s=D.S[i],{atk,ivA,hand,buf,...r}=n;for(const k of['ice','lc','rd','jd'])if(!(k in r))delete s[k];const inn=r.in;delete r.in;Object.assign(s,r);s.i=i;s.in={x:+inn.x||0,down:!!inn.down,up:!!inn.up};s.atk=atk?M(atk)||null:null;s.invA=ivA?M(ivA)||lamaA.get(ivA)||{$:ivA}:null;s.hand=hand.filter(x=>deck.includes(x)).slice(0,5);s.buf={...buf};if(s.st==='atk'&&!s.atk)s.st='idle'}
function pasangQ(D,L,M,lama,liar){return L.filter(q=>M(q.A)).map(q=>{let o=lama.get(q.$);if(!o&&liar){const i=liar.findIndex(z=>z.k===q.k&&z.by===q.by);if(i>=0)o=liar.splice(i,1)[0]}const n={...q,A:M(q.A)};if('o'in q){n.own=D.S[q.o];delete n.o}return timpa(o||{},n,LIHAT.q)})}
/* Zaenal 31 Des 16.42 (jeda 291 ms): "sering tiba2 pindah tempat, tiba2 di atas tiba2 di bawah, kartu tidak terambil". Sebabnya dulu lawan ikut
   ditebak maju, dan langkah tamu dihitung dua kali. Sekarang: petku, seranganku, dan kartu = ditebak tepat per langkah; lawan & serangannya = rekaman
   tuan room yang diputar mulus sedikit di belakang (lawan()). */
function pasang(D,p){const deck=G.HPO_TP.DECK,lamaA=tandaA(D),s0=D.S[0],tebakA=s0.atk&&!s0.atk.$?s0.atk:null;let tb=tebakA;const X=new Map(p.A.map(a=>[a.$,a])),J=new Map,
 M=k=>{if(J.has(k))return J.get(k);const a=X.get(k);if(!a)return null;let o=lamaA.get(k);if(!o&&a.by===0&&tb&&tb.k===a.k){o=tb;tb=null}o=timpa(o||{},a,LIHAT.A);J.set(k,o);return o};
 const aku=D.shots.filter(q=>!q.by),dia=D.shots.filter(q=>q.by);pasangS(D,p.S[0],0,M,lamaA);D.shots=pasangQ(D,p.shots.filter(q=>!q.by),M,new Map(aku.filter(q=>q.$).map(q=>[q.$,q])),aku.filter(q=>!q.$)).concat(dia);
 D.items=p.items.filter(q=>deck.includes(q.id)).map(q=>({...q}));{const L=new Map(D.bom.map(z=>[z.n,z]));D.bom=(p.bom||[]).map(z=>Object.assign(L.get(z.n)||{},z));D.nb=p.nb}D.t=p.wk;D.frz=p.frz;D.over=p.over;D.no=p.no+1e6;D.n=p.n+1;D.tata&&D.tata()}
/* lawan pada langkah ke-w menurut dua catatan tuan room a (sebelum) dan b (sesudah) */
function lawan(D,a,b,w){const u=b.h>a.h?Math.max(0,Math.min(1,(w-a.h)/(b.h-a.h))):1,A=a.S[1],B=b.S[1],sisa=Math.max(0,b.h-w)/60,lewat=Math.max(0,Math.min(w,b.h)-a.h)/60,beda=A.st!==B.st||A.atk!==B.atk,pakaiB=u>=1||beda&&B.t>=sisa,n={...(pakaiB?B:A)};
 n.t=pakaiB?Math.max(0,B.t-sisa):beda?A.t+lewat:A.t+(B.t-A.t)*u;const jauh=Math.hypot(B.x-A.x,B.y-A.y)>4.5;if(!jauh){n.x=A.x+(B.x-A.x)*u;n.y=A.y+(B.y-A.y)*u}n.gr=u<.5?A.gr:B.gr;
 const X=new Map([...a.A,...b.A].map(q=>[q.$,q])),lamaA=tandaA(D),J=new Map,M=k=>{if(J.has(k))return J.get(k);const q=X.get(k);if(!q)return null;const o=timpa(lamaA.get(k)||{},q,LIHAT.A);J.set(k,o);return o};
 pasangS(D,n,1,M,lamaA);/* lawan berdiri di pijakan yang bergerak: kakinya ikut pijakan yang kulihat */if(n.gr&&n.pf>=0&&D.pl&&D.pl[n.pf])D.S[1].y=D.pl[n.pf][2];if(D.S[1].st==='gendong'&&D.S[0].st==='angkat'){D.S[1].x=D.S[0].x;D.S[1].y=D.S[0].y+1.42}
 const qa=new Map(a.shots.filter(q=>q.by).map(q=>[q.$,q])),L=[];for(const q of b.shots)if(q.by){const p=qa.get(q.$);if(p){qa.delete(q.$);L.push({...q,t:p.t+(q.t-p.t)*u,x:p.x+(q.x-p.x)*u,y:p.y+(q.y-p.y)*u,hit:u<1?p.hit:q.hit})}else if(q.t>=sisa)L.push({...q,t:q.t-sisa,x:q.x-(q.vx||0)*sisa,y:q.y-(q.vy||0)*sisa})}
 if(u<1)for(const q of qa.values())if(!('delay'in q)||q.t+lewat<q.delay+q.life)L.push({...q,t:q.t+lewat,x:q.x+(q.vx||0)*lewat,y:q.y+(q.vy||0)*lewat});
 const dia=D.shots.filter(q=>q.by);D.shots=D.shots.filter(q=>!q.by).concat(pasangQ(D,L,M,new Map(dia.map(q=>[q.$,q]))))}
/* kejadian (bunyi & efek) */
const kemas=(D,n,e)=>{const r=polos(e,['A','q','p']);if(e.A)r.A=pA(D,e.A);if(e.B)r.B=pA(D,e.B);if(e.q)r.q=pQ(D,e.q);return[n,r]};
const buka=([n,e])=>{for(const k of['i','by','to'])if(k in e)e[k]=T(e[k]);if('w'in e)e.w=T(e.w);b(e,'x0');if(e.A)cA(e.A);if(e.B)cA(e.B);if(e.q)cQ(e.q);return[n,e]};
const TEKAN={akt:(D,i)=>D.angkat(i),atk:(D,i)=>D.attack(i),jump:(D,i)=>D.jump(i),jur:(D,i,d)=>D.jurus(i,d),next:(D,i)=>D.tembak(i),roll:(D,i,d)=>D.roll(i,d)};
/* ---- tuan: menerima langkah tamu, membuat paket ----
   Tamu mengirim tombolnya per langkah (1/60 dtk). Tuan menjalankan satu langkah tamu untuk satu langkah pertarungan, jadi tebakan tamu persis sama. */
const MAJU=new Set(['jump','akt','atk','jur','next','roll']);
function tuan(){let ack=0,ev=[],no=0,sq=0,akhir=0,h=0,mulai=false,lih=0,lihN=0,kering=0;const Q=new Map,tk=new Map,kn=new Map,arsip=new Map,jejak=[],isi=[],jalan=(D,n)=>{const q=Q.get(n);if(!q)return false;Q.delete(n);const s=D.S[1];s.in.x=-q[0];s.in.down=!!(q[1]&1);s.in.up=!!(q[1]&2);for(const[k,d]of tk.get(n)||[])TEKAN[k](D,1,d?d>0?-1:1:0);tk.delete(n);const c=kn.get(n);if(c){kn.delete(n);const q=arsip.get(c[0]);if(q&&!D.over)D.kena(1,q,c[1]>0?-1:1,!!c[2],n+1)}ack=n;return true};
 return{get isi(){return Q.size},
 catat(D,n,e){ev.push([++no,...kemas(D,n,e),h]);if(ev.length>160)ev.shift()},
 terima(D,m,now){akhir=now;ev=ev.filter(x=>x[0]>(m.e||0));if(!Array.isArray(m.h))return;let n=m.n0|0;for(const[c,x,f]of m.h.slice(0,200))for(let i=0;i<Math.min(c,200);i++,n++)if(n>ack&&!Q.has(n)&&Q.size<240)Q.set(n,[Math.max(-1,Math.min(1,+x||0)),f|0]);
  for(const[n,k,d]of m.p||[])if(n>ack&&MAJU.has(k)){const L=tk.get(n)||[];if(!L.some(z=>z[0]===k)){L.push([k,d]);tk.set(n,L)}}for(const[n,k,d,z]of m.c||[])if(n>ack)kn.set(n,[k,d,z]);if(m.n>lihN){lihN=m.n;lih=+m.w||0}},
 /* dipanggil sebelum tiap D.step */
 langkah(D){h++;D.klaim=1;for(const q of D.shots)if(!q.by&&q.$&&!arsip.has(q.$)){arsip.set(q.$,q);if(arsip.size>80)arsip.delete(arsip.keys().next().value)}const f=D.S[0];jejak.push([f.x,f.y]);if(jejak.length>40)jejak.shift();
  /* pukulan tamu dinilai terhadap posisi yang dilihat tamu (paling lama 0,3 dtk lalu) */
  D.mundur=()=>{const l=lih?h-(lih-(lihN-ack)):0,q=jejak[jejak.length-1-Math.max(0,Math.min(18,Math.round(l)))]||jejak[0];return{x:q[0],y:q[1]}};
  if(!mulai){if(Q.size<4)return;mulai=true;ack=Math.min(...Q.keys())-1}
  if(!Q.has(ack+1)&&Q.size){/* langkah yang hilang di jalan: lompati */const a=Math.min(...Q.keys());if(a<=ack+1||++kering>3){ack=a-1;kering=0}}
  if(jalan(D,ack+1))kering=0;
  /* simpanan berlebih = jeda tak perlu: susul satu langkah */
  isi.push(Q.size);if(isi.length>90)isi.shift();if(isi.length===90&&Math.min(...isi)>2||Q.size>45){jalan(D,ack+1);isi.length=Math.min(isi.length,60)}},
 diam(D,now){if(now-akhir>600){D.S[1].in.x=0;D.S[1].in.down=D.S[1].in.up=false}},
 kirim(D){return{t:'k',q:++sq,a:ack,h,e:ev.slice(0,40),...paket(D)}}}}
/* ---- tamu: menebak gerak sendiri, membetulkan dengan paket ---- */
function tamu(D,on){D.tebak=1;let n=0,sq=0,akhirE=0,his=[],ant=[],siap=false,w=0,snap=[],tl=[],nt=[],kena=null;const pk=new Map,catat=q=>{let c=pk.get(q.$);if(!c){c={n:q.hit?0:q.mul||1,lg:0};pk.set(q.$,c);if(pk.size>80)pk.delete(pk.keys().next().value)}return c},st={koreksi:0,jeda:0};
 const main1=h=>{const s=D.S[0];s.in.x=h.x;s.in.down=h.d;s.in.up=h.u;for(const[k,d]of h.p)TEKAN[k](D,0,d);if(h.c)D.kena(0,h.c.q,h.c.sd,h.c.habis,h.n+1);D.step(1/60)};
 const sasar=()=>{let o=1e9,g=2;for(const x of tl){if(x[0]<o)o=x[0];if(x[1]>g)g=x[1]}return n+o-Math.min(g,16)};
 function putar(){if(!snap.length)return;const t=sasar(),d=t-w;w=Math.abs(d)>40?t:w+1+Math.max(-.5,Math.min(.5,d*.06));const z=snap[snap.length-1];if(w>z.h)w=z.h;while(snap.length>2&&snap[1].h<=w)snap.shift();const a=snap[0],b=snap[1]||a;lawan(D,a,b,Math.max(w,a.h));
  while(nt.length&&(nt[0][3]<=w+1||nt.length>80)){const[,x,e]=nt.shift();on(x,e,1)}}
 return{st,get siap(){return siap},get tunda(){return snap.length?snap[snap.length-1].h-w:0},tekan(k,d){if(k==='jur'&&!d)d=D.S[1].x<D.S[0].x?-1:1;ant.push([k,d])},
 tik(IN){n++;const h={n,x:Math.round(Math.max(-1,Math.min(1,IN.x||0))*20)/20,d:!!IN.down,u:!!IN.up,p:ant,c:kena};ant=[];kena=null;his.push(h);if(his.length>120)his.shift();D.bisu=0;if(siap){main1(h);putar();const k=D.cekKena(catat);if(k){const q={...k.q,own:k.q.own};kena={q,sd:k.sd,habis:k.habis}}}},
 paket(){const p=[],r=[],c=[];for(const h of his){if(h.c)c.push([h.n,h.c.q.$,h.c.sd,h.c.habis?1:0]);for(const[k,d]of h.p)p.push([h.n,k,d||0]);const f=(h.d?1:0)|(h.u?2:0),l=r[r.length-1];l&&l[1]===h.x&&l[2]===f?l[0]++:r.push([1,h.x,f])}return{t:'i',n,n0:his.length?his[0].n:n,h:r,p:p.slice(-24),c:c.slice(-8),w:Math.round(w*10)/10,e:akhirE}},
 terima(m){if(!(m.q>sq))return null;sq=m.q;const l=[D.S[0].x,D.S[0].y];cermin(m);const z=snap[snap.length-1];tl.push([m.h-n,z?m.h-z.h:3]);if(tl.length>30)tl.shift();snap.push({h:m.h,S:m.S,shots:m.shots,A:m.A});if(snap.length>40)snap.shift();
  if(!siap){pasang(D,m);w=m.h}else pasang(D,m);his=his.filter(h=>h.n>m.a);st.jeda=his.length;D.bisu=1;for(const h of his){if(D.over)break;main1(h)}D.bisu=0;
  for(const x of m.e)if(x[0]>akhirE){akhirE=x[0];const[a,e]=buka([x[1],x[2]]);nt.push([x[0],a,e,x[3]||0])}
  const g=siap?[[l[0]-D.S[0].x,l[1]-D.S[0].y],[0,0]]:[[0,0],[0,0]];siap=true;st.koreksi=Math.hypot(...g[0]);return g}}}
/* ================= SAMBUNGAN ================= */
const ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}];
const acak=()=>{const a=new Uint32Array(2);crypto.getRandomValues(a);return a[0].toString(36)+a[1].toString(36)},kodeBaru=()=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return String(10000+a[0]%90000)};
/* sig(topik, terima, siap, gagal) → {send(o), close()}. h: masuk() tersambung, pesan(m), putus(alasan) */
function sambung({kode,host,sig,masuk,pesan,putus}){const me=acak();let S=null,peer='',pc=null,dc=null,lewat=false,ok=false,mati=false,dengar=0,dengarL=0,tm=[],ices=[],mulai=0;
 const kirimS=o=>{try{S&&S.send({...o,dari:me,ke:peer})}catch(e){}},langsung=()=>!!dc&&dc.readyState==='open';
 const selesai=w=>{if(mati)return;mati=true;tm.forEach(clearInterval);try{dc&&dc.close()}catch(e){}try{pc&&pc.close()}catch(e){}const s=S;S=null;if(s)setTimeout(()=>{try{s.close()}catch(e){}},300);if(w)putus(w)};
 const hidup=()=>{if(ok||mati)return;ok=true;dengar=Date.now();masuk()};
 const terima=(m,l)=>{if(mati||!m||typeof m!=='object')return;dengar=Date.now();if(l)dengarL=dengar;hidup();if(m.t==='dadah')return selesai('keluar');if(m.t==='.')return;if(m.t==='p')return api.kirim({t:'P',n:m.n});if(m.t==='P'){const p=performance.now()-m.n;if(p>=0&&p<2e4)api.ping=api.ping?api.ping*.7+p*.3:p;return}try{pesan(m)}catch(e){console.warn(e)}};
 function pasangDc(c){dc=c;c.onopen=()=>{dengarL=Date.now();hidup();api.kirim({t:'.'})};c.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}terima(m,1)}}
 function buatPc(){if(typeof RTCPeerConnection==='undefined'||G.HPO_TPN.uji.tanpaP2P){lewat=host;return}
  try{pc=new RTCPeerConnection({iceServers:ICE});pc.onicecandidate=e=>{if(e.candidate)kirimS({t:'ice',c:e.candidate.toJSON()})};pc.ondatachannel=e=>pasangDc(e.channel)}catch(e){pc=null;lewat=host}}
 const kumpul=()=>new Promise(r=>{if(!pc||pc.iceGatheringState==='complete')return r();const t=setTimeout(r,900);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}})});
 const pakaiIce=()=>{if(pc&&pc.remoteDescription)ices.splice(0).forEach(c=>pc.addIceCandidate(c).catch(()=>{}))};
 async function tawar(){try{buatPc();mulai=Date.now();if(!pc)return kirimS({t:'lewat'});pasangDc(pc.createDataChannel('t',{ordered:false,maxRetransmits:0}));await pc.setLocalDescription(await pc.createOffer());await kumpul();if(!mati)kirimS({t:'tawar',s:pc.localDescription.sdp})}catch(e){console.warn(e);lewat=true;kirimS({t:'lewat'})}}
 async function jawab(m){if(mulai)return pc&&pc.localDescription&&kirimS({t:'jawab',s:pc.localDescription.sdp});mulai=Date.now();try{buatPc();if(!pc)return;await pc.setRemoteDescription({type:'offer',sdp:m.s});pakaiIce();await pc.setLocalDescription(await pc.createAnswer());await kumpul();if(!mati)kirimS({t:'jawab',s:pc.localDescription.sdp})}catch(e){console.warn(e)}}
 function dariS(m){if(mati||!m||m.dari===me||m.ke&&m.ke!==me)return;
  if(host){if(m.t==='hai'){if(!peer){peer=m.dari;tawar()}else if(m.dari!==peer)S.send({t:'penuh',dari:me,ke:m.dari});else if(lewat)kirimS({t:'lewat'});else if(pc&&pc.localDescription&&!pc.remoteDescription&&Date.now()-mulai>1500)kirimS({t:'tawar',s:pc.localDescription.sdp});return}}
  else if(!peer){if(m.t==='penuh')return selesai('penuh');if(m.t==='tawar'||m.t==='lewat')peer=m.dari;else return}
  if(m.dari!==peer)return;
  if(m.t==='tawar'&&!host)jawab(m);else if(m.t==='jawab'&&host){if(pc&&!pc.remoteDescription)pc.setRemoteDescription({type:'answer',sdp:m.s}).then(pakaiIce).catch(e=>console.warn(e))}
  else if(m.t==='ice'){if(ices.length<60)ices.push(m.c);pakaiIce()}else if(m.t==='lewat'){if(!lewat){lewat=true;api.kirim({t:'.'})}}else if(m.t==='d'){lewat=lewat||!langsung();terima(m.d)}}
 const api={host,kode,ping:0,get lewat(){return !langsung()||lewat&&Date.now()-dengarL>2500},get ok(){return ok},sepi:()=>Date.now()-dengar,
  kirim(o){if(mati)return;const u=G.HPO_TPN.uji,f=()=>{if(mati)return;if(langsung()&&!api.lewat){try{if(dc.bufferedAmount<6e4)dc.send(JSON.stringify(o))}catch(e){}}else if(lewat)kirimS({t:'d',d:o})};if(u.hilang&&Math.random()<u.hilang)return;u.jeda?setTimeout(f,u.jeda*(1+Math.random()*.3)):f()},
  tutup(){if(mati)return;const o={t:'dadah'};try{if(langsung())dc.send(JSON.stringify(o))}catch(e){}if(peer)kirimS({t:'d',d:o});const x=mati;selesai();return x}};
 S=sig('tp5-'+kode,dariS,()=>{if(mati)return;if(!host){const h=()=>{if(!ok)kirimS({t:'hai'})};h();tm.push(setInterval(h,1200));tm.push(setInterval(()=>{if(!peer)selesai('kosong')},11000))}},()=>selesai('jaringan'));
 tm.push(setInterval(()=>{const now=Date.now();
  /* 7 dtk belum tersambung langsung, atau sambungan langsung mendadak bisu 3 dtk → lewat Supabase */
  if(host&&peer&&!langsung()&&!lewat&&now-mulai>7000){lewat=true;kirimS({t:'lewat'})}if(ok&&!lewat&&now-dengarL>3000){lewat=true;kirimS({t:'lewat'})}
  if(ok&&now-dengar>15000)return selesai('putus');if(!ok&&mulai&&now-mulai>25000)return selesai('gagal');if(ok){api.kirim({t:'.'});api.kirim({t:'p',n:performance.now()})}},1000));
 return api}
/* perantara: saluran umum Supabase Realtime */
const lewatSupabase=cl=>(topik,terima,siap,gagal)=>{const ch=cl.channel(topik,{config:{broadcast:{self:false}}}).on('broadcast',{event:'m'},m=>terima(m&&m.payload));let jadi=false;ch.subscribe(s=>{if(s==='SUBSCRIBED'){if(!jadi){jadi=true;siap()}}else if((s==='CHANNEL_ERROR'||s==='TIMED_OUT')&&!jadi)gagal()});return{send:o=>ch.send({type:'broadcast',event:'m',payload:o}),close:()=>cl.removeChannel(ch)}};
G.HPO_TPN={paket,cermin,pasang,tuan,tamu,sambung,lewatSupabase,kodeBaru,HALUS:{k:9,maks:6},uji:{jeda:0,hilang:0}};
})();
