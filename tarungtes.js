/* Hanafuda Play — Developer → Tes duel 2 orang (#tarungtes, permintaan Zaenal 31 Des 16.30: "yang 1 nya aku").
   Satu HP: Zaenal main biasa, lawannya "teman" buatan tanpa layar yang masuk room lewat jalur online yang sama persis
   (Supabase + WebRTC, tarungnet.js), dengan otak bot2 dari tarungpet.js. Teman bisa jadi tuan room atau tamu. */
(function(){
const LV={mudah:'Mudah',normal:'Normal',sulit:'Sulit'},SINYAL={bagus:[0,0,'Bagus'],biasa:[60,.03,'Biasa'],jelek:[160,.1,'Jelek']};
function teman({sig,kode,host,lv,putus}){const P=HPO_TP,N=HPO_TPN,K=Object.keys(P.GAYA);let r=0,ar='bulan',D=null,T=null,C=null,pet=K[Math.random()*K.length|0],la=null,RD,akhir=0,kt=0,tm=0,lama=performance.now(),acc=0,IN={x:0,down:false,up:false},mati=false,siapT=0;const st={over:0};
 const otak=()=>D.otak(0,lv),lobi=()=>l.kirim({t:'lobi',p:pet,s:performance.now()>siapT?r+1:0,r}),acakPet=()=>{do pet=K[Math.random()*K.length|0];while(la&&pet===la.p)};
 const usai=()=>{D=T=C=null;acakPet();siapT=performance.now()+900;kt=0};
 function ronde(){r++;T=N.tuan();const t=T;let d;if(RD.n===1){const L=Object.keys(P.ARENA);ar=L[Math.random()*L.length|0]}d=D=P.duel({mode:2,aba:P.SIAGA,arena:ar,pets:[pet,la.p],ai:[lv,null],on:(n,e)=>{t.catat(d,n,e);if(n==='over'){st.over++;if(e.w<0){RD.m[0]++;RD.m[1]++}else RD.m[e.w]++;akhir=2.6}}});acc=0}
 const l=N.sambung({kode,host,sig,masuk(){siapT=performance.now()+900;lobi()},putus:w=>{henti();putus&&putus(w)},pesan(m){
  if(m.t==='lobi'){if(!P.GAYA[m.p])return;la=m;if(host&&!D&&performance.now()>siapT&&m.s===r+1){RD={n:1,m:[0,0]};ronde()}}
  else if(m.t==='k'&&!host){if(m.r>r&&Array.isArray(m.pt)){r=m.r;IN={x:0,down:false,up:false};D=P.duel({mode:2,aba:P.SIAGA,arena:m.ar,cermin:1,pets:[m.pt[1],m.pt[0]],ai:[null,null]});C=N.tamu(D,n=>{if(n==='over'){st.over++;akhir=2.6}});acc=0}if(m.r===r&&C)C.terima(m)}
  else if(m.t==='i'&&host&&T&&m.r===r)T.terima(D,m,performance.now())}});
 function tik(){const now=performance.now(),dt=Math.min(.25,(now-lama)/1e3);lama=now;if(!l.ok)return;
  if(D){acc+=dt;while(D&&acc>=1/60){acc-=1/60;if(host){T.langkah(D);D.step(1/60)}else{if(C.siap&&!D.over){const o=otak();IN=o;for(const[k,d]of o.p)C.tekan(k,d)}C.tik(IN)}}
   if(D.over&&(akhir-=dt)<=0){if(Math.max(...(host?RD.m:[0]))<2&&host){RD.n++;ronde()}else usai()}}
  kt-=dt;if(kt>0)return;const lw=l.lewat;if(D){if(host){T.diam(D,now);l.kirim({...T.kirim(D),r,ar,pt:[pet,la.p],mt:[RD.n,...RD.m]});kt=D.over?.12:lw?.1:.045}else{l.kirim({...C.paket(),r});kt=lw?.1:.03}}else{lobi();kt=.7}}
 tm=setInterval(tik,16);function henti(){if(mati)return;mati=true;clearInterval(tm)}
 return{st,l,get D(){return D},get r(){return r},get lawan(){return la},tutup(){henti();l.tutup()}}}
/* halaman pilihan */
const A={host:1,sinyal:'bagus',jalur:'p2p',lv:'normal'};
function halaman(b,main,catatan){const g=(k,L)=>`<div class="seg" style="margin:6px 0 14px">${L.map(([v,t])=>`<button data-tk="${k}" data-tv="${v}" class="${String(A[k])===String(v)?'on':''}">${t}</button>`).join('')}</div>`;
 b.innerHTML=`<p class="small">Kamu melawan teman buatan lewat jalur online asli. Jalurnya sama dengan Vs Teman.</p>${catatan?`<p><b>${catatan}</b></p>`:''}<b>Peranmu</b>${g('host',[[1,'Buat room'],[0,'Gabung']])}<b>Sinyal</b>${g('sinyal',Object.entries(SINYAL).map(([k,v])=>[k,v[2]]))}<b>Jalur</b>${g('jalur',[['p2p','Langsung'],['server','Lewat server']])}<b>Teman</b>${g('lv',Object.entries(LV))}<button class="btn pri" data-tm>Mulai tes</button>`;
 b.onclick=e=>{const q=e.target.closest('button');if(!q)return;if(q.dataset.tk){A[q.dataset.tk]=q.dataset.tk==='host'?+q.dataset.tv:q.dataset.tv;halaman(b,main)}else if('tm'in q.dataset){q.disabled=true;q.textContent='Memuat…';main({...A})}}}
/* o: {a pilihan, pet, snd, set, sigA, sigB, done(alasan)} */
function mulai(o){const U=HPO_TPN.uji,lama={...U},[jeda,hilang,nama]=SINYAL[o.a.sinyal],kode=HPO_TPN.kodeBaru();Object.assign(U,{jeda,hilang,tanpaP2P:o.a.jalur==='server'});let sebab='';
 const buat=()=>teman({sig:o.sigB,kode,host:!o.a.host,lv:o.a.lv}),M={T:null};
 if(!o.a.host)M.T=buat();/* teman membuat room dulu */
 M.game=HPO_TP.open({pet:o.pet,snd:o.snd,set:o.set,net:async()=>{if(!M.T)M.T=buat();return o.sigA},room:{host:!!o.a.host,kode,info:()=>'Sinyal '+nama.toLowerCase(),usai:w=>{sebab=w}},done(){if(M.T)M.T.tutup();setTimeout(()=>Object.assign(U,{tanpaP2P:false},lama),400);o.done(sebab)}});return M}
window.HPO_TPT={teman,halaman,mulai};
})();
