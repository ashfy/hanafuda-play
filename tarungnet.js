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
 return{S,shots,A:[...A.values()],items:D.items.map(q=>polos(q,[])),wk:D.t,frz:bul(D.frz),over:D.over,no:D.no||0,n:D.n||0}}
const b=(o,...k)=>{for(const x of k)if(typeof o[x]==='number')o[x]=-o[x]},T=i=>i===0?1:i===1?0:i;
const cA=a=>{a.by=T(a.by);b(a,'dir','tx','x0');return a},cQ=q=>{q.by=T(q.by);if('o'in q)q.o=T(q.o);b(q,'x','vx','off');return q};
/* cermin untuk tamu (mengubah p) */
function cermin(p){p.S.forEach(s=>{s.i=T(s.i);b(s,'x','vx','dir','rd');b(s.in,'x')});p.S.reverse();p.shots.forEach(cQ);p.A.forEach(cA);p.items.forEach(q=>{q.by=T(q.by);b(q,'x','vx')});if(p.over)p.over={w:T(p.over.w)};return p}
const timpa=(o,n,simpan)=>{for(const k in o)if(!(k in n)&&!simpan.includes(k))delete o[k];return Object.assign(o,n)};
/* data polos → keadaan pertarungan, benda lama dipakai lagi supaya tampilannya tidak berkedip */
function pasang(D,p){const deck=G.HPO_TP.DECK,lamaA=new Map,tanda=(a)=>{if(a&&a.$)lamaA.set(a.$,a)};D.S.forEach(s=>{tanda(s.atk);tanda(s.invA)});D.shots.forEach(q=>tanda(q.A));const tebakA=D.S.map(s=>s.atk&&!s.atk.$?s.atk:null);
 const M=new Map;for(const a of p.A){let o=lamaA.get(a.$);if(!o&&tebakA[a.by]&&tebakA[a.by].k===a.k){o=tebakA[a.by];tebakA[a.by]=null}M.set(a.$,timpa(o||{},a,LIHAT.A))}
 const lamaQ=new Map(D.shots.filter(q=>q.$).map(q=>[q.$,q])),liar=D.shots.filter(q=>!q.$);
 D.shots=p.shots.filter(q=>M.has(q.A)).map(q=>{let o=lamaQ.get(q.$);if(!o){const i=liar.findIndex(z=>z.k===q.k&&z.by===q.by);if(i>=0)o=liar.splice(i,1)[0]}const n={...q,A:M.get(q.A)};if('o'in q){n.own=D.S[q.o];delete n.o}return timpa(o||{},n,LIHAT.q)});
 p.S.forEach((n,i)=>{const s=D.S[i],{atk,ivA,hand,buf,...r}=n;for(const k of['ice','lc','rd'])if(!(k in r))delete s[k];const inn=r.in;delete r.in;Object.assign(s,r);s.i=i;s.in={x:+inn.x||0,down:!!inn.down,up:!!inn.up};s.atk=atk?M.get(atk)||null:null;s.invA=ivA?M.get(ivA)||lamaA.get(ivA)||{$:ivA}:null;s.hand=hand.filter(x=>deck.includes(x)).slice(0,5);s.buf=buf;if(s.st==='atk'&&!s.atk)s.st='idle'});
 D.items=p.items.filter(q=>deck.includes(q.id));D.t=p.wk;D.frz=p.frz;D.over=p.over;D.no=p.no+1e6;D.n=p.n+1}
/* kejadian (bunyi & efek) */
const kemas=(D,n,e)=>{const r=polos(e,['A','q','p']);if(e.A)r.A=pA(D,e.A);if(e.B)r.B=pA(D,e.B);if(e.q)r.q=pQ(D,e.q);return[n,r]};
const buka=([n,e])=>{for(const k of['i','by','to'])if(k in e)e[k]=T(e[k]);if('w'in e)e.w=T(e.w);b(e,'x0');if(e.A)cA(e.A);if(e.B)cA(e.B);if(e.q)cQ(e.q);return[n,e]};
const TEKAN={atk:(D,i)=>D.attack(i),jump:(D,i)=>D.jump(i),jur:(D,i)=>D.jurus(i),next:(D,i)=>D.tembak(i),roll:(D,i,d)=>D.roll(i,d)};
/* ---- tuan: menerima tombol tamu, membuat paket ---- */
function tuan(){let ack=0,ev=[],no=0,sq=0,akhir=0;return{
 catat(D,n,e){ev.push([++no,...kemas(D,n,e)]);if(ev.length>160)ev.shift()},
 terima(D,m,now){akhir=now;ev=ev.filter(x=>x[0]>(m.e||0));if(!(m.n>ack))return;if(!D.over){for(const[n,k,d]of m.p||[])if(n>ack&&TEKAN[k])TEKAN[k](D,1,d>0?-1:1);const s=D.S[1];s.in.x=-Math.max(-1,Math.min(1,+m.x||0));s.in.down=!!m.d;s.in.up=!!m.u}ack=m.n},
 diam(D,now){if(now-akhir>600){D.S[1].in.x=0;D.S[1].in.down=D.S[1].in.up=false}},
 kirim(D){return{t:'k',q:++sq,a:ack,e:ev.slice(0,40),...paket(D)}}}}
/* ---- tamu: menebak gerak sendiri, membetulkan dengan paket ---- */
function tamu(D,on){D.tebak=1;let n=0,sq=0,akhirE=0,his=[],ant=[],siap=false;const st={koreksi:0,jeda:0};
 const main1=h=>{const s=D.S[0];s.in.x=h.x;s.in.down=h.d;s.in.up=h.u;for(const[k,d]of h.p)TEKAN[k](D,0,d);D.step(1/60)};
 return{st,get siap(){return siap},tekan(k,d){ant.push([k,d])},
 tik(IN){n++;const h={n,x:bul(IN.x),d:!!IN.down,u:!!IN.up,p:ant};ant=[];his.push(h);if(his.length>90)his.shift();D.bisu=0;if(siap)main1(h)},
 paket(){const p=[];for(const h of his)for(const[k,d]of h.p)p.push([h.n,k,d||0]);const h=his[his.length-1]||{x:0,d:false,u:false};return{t:'i',n,x:h.x,d:h.d,u:h.u,p:p.slice(-12),e:akhirE}},
 terima(m){if(!(m.q>sq))return null;sq=m.q;const l=D.S.map(s=>[s.x,s.y]);pasang(D,cermin(m));his=his.filter(h=>h.n>m.a);st.jeda=his.length;D.bisu=1;for(const h of his.slice(-40)){if(D.over)break;main1(h)}D.bisu=0;
  for(const x of m.e)if(x[0]>akhirE){akhirE=x[0];const[a,e]=buka([x[1],x[2]]);on(a,e,1)}
  const g=siap?D.S.map((s,i)=>[l[i][0]-s.x,l[i][1]-s.y]):[[0,0],[0,0]];siap=true;st.koreksi=Math.hypot(...g[0]);return g}}}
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
 S=sig('tp-'+kode,dariS,()=>{if(mati)return;if(!host){const h=()=>{if(!ok)kirimS({t:'hai'})};h();tm.push(setInterval(h,1200));tm.push(setInterval(()=>{if(!peer)selesai('kosong')},11000))}},()=>selesai('jaringan'));
 tm.push(setInterval(()=>{const now=Date.now();
  /* 7 dtk belum tersambung langsung, atau sambungan langsung mendadak bisu 3 dtk → lewat Supabase */
  if(host&&peer&&!langsung()&&!lewat&&now-mulai>7000){lewat=true;kirimS({t:'lewat'})}if(ok&&!lewat&&now-dengarL>3000){lewat=true;kirimS({t:'lewat'})}
  if(ok&&now-dengar>15000)return selesai('putus');if(!ok&&mulai&&now-mulai>25000)return selesai('gagal');if(ok){api.kirim({t:'.'});api.kirim({t:'p',n:performance.now()})}},1000));
 return api}
/* perantara: saluran umum Supabase Realtime */
const lewatSupabase=cl=>(topik,terima,siap,gagal)=>{const ch=cl.channel(topik,{config:{broadcast:{self:false}}}).on('broadcast',{event:'m'},m=>terima(m&&m.payload));let jadi=false;ch.subscribe(s=>{if(s==='SUBSCRIBED'){if(!jadi){jadi=true;siap()}}else if((s==='CHANNEL_ERROR'||s==='TIMED_OUT')&&!jadi)gagal()});return{send:o=>ch.send({type:'broadcast',event:'m',payload:o}),close:()=>cl.removeChannel(ch)}};
G.HPO_TPN={paket,cermin,pasang,tuan,tamu,sambung,lewatSupabase,kodeBaru,uji:{jeda:0,hilang:0}};
})();
