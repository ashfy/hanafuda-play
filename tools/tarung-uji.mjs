/* Uji otak Tarung Pet tanpa layar: node tools/tarung-uji.mjs [jumlah] [berkas]. "asal" = pemain yang memencet semua tombol acak. */
await import(process.argv[3]||'../tarungpet.js');const {duel,LIMIT}=globalThis.HPO_TP,N=+process.argv[2]||150,R=(a,b)=>a+Math.random()*(b-a);
const run=(nama,ai,asal)=>{const w=[0,0,0],ev={};let t=0,hb=0;for(let n=0;n<N;n++){const d=duel({pets:['yuki','mikan'],ai,on:(k,e)=>{const q=k==='jurus'?'jurus '+(e.A.y||'campur'):k==='hit'?'kena':k;ev[q]=(ev[q]||0)+1}});let g=0,c=0;
  while(!d.over){if(asal&&(c-=1/60)<=0){c=R(.12,.4);const s=d.S[0];s.in.x=Math.random()<.65?Math.sign(d.S[1].x-s.x):R(-1,1);const q=Math.random();q<.6?d.attack(0):q<.8?d.jump(0):d.jurus(0)}
   d.step(1/60);if(++g>60*(LIMIT+60))throw Error('tidak selesai');for(const s of d.S){const all=[...s.deck,...s.used,...s.stock];if(all.length!==16||new Set(all).size!==16)throw Error('kartu hilang');if(!Number.isFinite(s.x+s.y+s.vx)||s.y<0||Math.abs(s.x)>5.91)throw Error('posisi '+s.x+','+s.y)}}
  w[d.over.w<0?2:d.over.w]++;t+=d.t}
 console.log(nama.padEnd(16),'menang',w.map(x=>(x/N*100).toFixed(0)+'%').join(' '),'|',(t/N).toFixed(0)+'s |',Object.entries(ev).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+(v/N).toFixed(1)).join(', '))};
for(const l of['mudah','normal','sulit']){run(l+' = '+l,[l,l]);run('asal vs '+l,[null,l],1)}run('normal vs mudah',['normal','mudah']);run('normal vs sulit',['normal','sulit']);
