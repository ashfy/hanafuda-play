/* Uji keseimbangan Tarung Pet tanpa layar: node tools/tarung-uji.mjs [jumlah] */
await import('../tarungpet.js');const {duel,GAYA}=globalThis.HPO_TP,N=+process.argv[2]||2000;
const run=(pets,ai)=>{let w=[0,0,0],t=0,long=0,ev={};for(let n=0;n<N;n++){const d=duel({pets,ai,on:(k,e)=>{const q=k==='hit'&&e.A.j?'jurus kena':k;ev[q]=(ev[q]||0)+1}});let g=0;while(!d.over){d.step(1/60);if(++g>60*200)throw Error('tidak selesai');for(const s of d.S){const all=[...s.hand,...s.deck,...s.used,...s.burn,...s.stock];if(all.length!==16||new Set(all).size!==16)throw Error('kartu hilang/dobel')}}w[d.over.w<0?2:d.over.w]++;t+=d.t;long=Math.max(long,d.t)}
 console.log(pets.join(' vs '),ai.join('/'),'| menang',w.map(x=>(x/N*100).toFixed(1)+'%').join(' '),'| rata',(t/N).toFixed(0)+'s','maks',long.toFixed(0)+'s |',Object.entries(ev).map(([k,v])=>k+' '+(v/N).toFixed(1)).join(', '))};
for(const l of['mudah','normal','sulit']){run(['yuki','mikan'],[l,l]);run(['mikan','yuki'],[l,l])}
run(['yuki','mikan'],['normal','mudah']);run(['yuki','mikan'],['normal','sulit']);
