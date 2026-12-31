/* Menyetel IMB (penyeimbang pet mode 2): node tools/tarung-setel.mjs [putaran] [tarung per pasangan]. Awal = IMB di tarungpet.js atau berkas TP_IMB. 0 putaran = hanya mengukur */
import {fork} from 'child_process';import {fileURLToPath} from 'url';import fs from 'fs';
await import('../tarungpet.js');const {duel,IMB,LIMIT}=globalThis.HPO_TP,K=Object.keys(IMB);
if(process.send){process.on('message',({imb,n,l})=>{Object.assign(IMB,imb);const W={};K.forEach(k=>W[k]=0);for(const a of K)for(const b of K)if(a!==b)for(let i=0;i<n;i++){const d=duel({mode:2,pets:[a,b],ai:[l,l]});while(!d.over)d.step(1/60);const w=d.over.w;W[a]+=w<0?.5:w===0;W[b]+=w<0?.5:w===1}process.send({l,W})})}
else{const F=process.env.TP_IMB,imb=F&&fs.existsSync(F)?JSON.parse(fs.readFileSync(F)):JSON.parse(JSON.stringify(IMB)),P=[0,1,2,3].map(()=>fork(fileURLToPath(import.meta.url))),put=+process.argv[2]||0,n=+process.argv[3]||6;
 const ukur=n=>new Promise(r=>{const T={normal:{},sulit:{}};let c=0;P.forEach((p,i)=>{p.once('message',({l,W})=>{K.forEach(k=>T[l][k]=(T[l][k]||0)+W[k]/(4*n*(K.length-1))*100);if(++c===4)r(T)});p.send({imb,n,l:i%2?'sulit':'normal'})})});
 for(let i=0;i<put;i++){const T=await ukur(n),g=.55-.3*i/put;for(const k of K){const a=T.normal[k]-50,b=T.sulit[k]-50;/* biasa mengikuti Normal, jurus mengikuti selisih Sulit */imb[k][0]*=1-g*(a*.8+b*.2)/170;imb[k][1]*=1-g*(b*1.2-a*.2)/45;imb[k]=imb[k].map(x=>+x.toFixed(3))}const S=l=>Math.max(...K.map(k=>Math.abs(T[l][k]-50))).toFixed(1);console.log(i,'selisih terbesar',S('normal'),S('sulit'));if(F)fs.writeFileSync(F,JSON.stringify(imb))}
 if(!put){const T=await ukur(n);for(const k of K)console.log(k.padEnd(9),T.normal[k].toFixed(1),T.sulit[k].toFixed(1))}
 console.log(JSON.stringify(imb));P.forEach(p=>p.kill())}
