/* Uji sambungan tarung pet online tanpa layar: dua HP tiruan dengan jeda & paket hilang. node tools/tarung-net-uji.mjs [ronde] */
import fs from 'fs';import vm from 'vm';import path from 'path';const dir=path.join(path.dirname(new URL(import.meta.url).pathname),'..');
globalThis.window=undefined;for(const f of['tarungpet.js','tarungnet.js'])vm.runInThisContext(fs.readFileSync(path.join(dir,f),'utf8'),f);
const{HPO_TP:P,HPO_TPN:N}=globalThis,K=Object.keys(P.GAYA),R=+process.argv[2]||12,pct=(a,q)=>a.sort((x,y)=>x-y)[a.length*q|0]||0;let gagal=0;
for(const[nama,jeda,goyang,hilang]of[['bagus',2,1,0],['biasa',5,3,.03],['jelek',10,8,.12]]){const kor=[],bd=[];let ukuran=0,nk=0,evH=0,evG=0,beda=0,lama=0;
 for(let g=0;g<R;g++){const pets=[K[g%K.length],K[(g*5+3)%K.length]],T=N.tuan(),hit=[0,0],arena=Object.keys(P.ARENA)[g%6];
  const H=P.duel({mode:2,arena,pets,ai:['normal',null],on:(n,e)=>{T.catat(H,n,e);if(['hit','alam','ambil','jurus','over','gendong','lepas'].includes(n))hit[0]++}}),B=P.duel({mode:2,arena,cermin:1,pets:[pets[1],pets[0]],ai:[null,null]}),C=N.tamu(B,n=>{if(['hit','alam','ambil','jurus','over','gendong','lepas'].includes(n))hit[1]++});
  const pipa=[],kirim=(k,o,t)=>{if(Math.random()<hilang)return;pipa.push({k,t:t+jeda+Math.random()*goyang|0,s:JSON.stringify(o)})},IN={x:0,down:false};let sesudah=0;
  for(let t=0;t<60*170&&sesudah<120;t++){
   if(B.over||H.over)sesudah++;const s=B.S[0],f=B.S[1];if(t%9===0&&!B.over){const it=B.items[0],d=(it?it.x:f.x)-s.x;IN.x=Math.abs(d)>.5?Math.sign(d):0;const r=Math.random();IN.up=Math.random()<.2;IN.down=Math.random()<.15;if(r<.35)C.tekan('atk');else if(r<.42)C.tekan('akt');else if(r<.5)C.tekan('jump');else if(r<.6)C.tekan('next');else if(r<.65)C.tekan('roll',Math.random()<.5?1:-1);if(s.hand.length>2)C.tekan('jur')}
   T.langkah(H);H.step(1/60);C.tik(IN);if(t%3===0)kirim('k',T.kirim(H),t);if(t%2===0)kirim('i',C.paket(),t);
   for(let i=0;i<pipa.length;i++){const p=pipa[i];if(p.t>t)continue;pipa.splice(i--,1);const m=JSON.parse(p.s);if(p.k==='k'){ukuran+=p.s.length;nk++;C.terima(m);if(!H.over)kor.push(C.st.koreksi)}else T.terima(H,m,t*16.7)}
   if(!H.over&&C.siap)bd.push(Math.abs(B.S[0].hp-H.S[1].hp))}
  lama+=H.t;evH+=hit[0];evG+=hit[1];const w=H.over&&H.over.w,x=B.over&&B.over.w;if(!H.over||!B.over||(w<0?x!==-1:x!==1-w)||hit[0]!==hit[1]||Math.abs(B.S[0].hp-H.S[1].hp)>.01||B.S[0].hand.join()!==H.S[1].hand.join())beda++}
 gagal+=beda;console.log(nama.padEnd(6),`pulang-pergi ±${Math.round((jeda*2+goyang)*16.7)} ms, hilang ${hilang*100}% | koreksi posisi p50 ${pct(kor,.5).toFixed(2)} p90 ${pct(kor,.9).toFixed(2)} p99 ${pct(kor,.99).toFixed(2)} (pet lebar ±1,3) | kejadian ${evH}/${evG} | paket ${(ukuran/nk/1024).toFixed(1)} KB | tarung ${(lama/R).toFixed(0)} dtk | hasil beda ${beda}/${R}`)}
process.exit(gagal?1:0);
