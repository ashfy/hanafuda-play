/* Hanafuda Play — layar bergetar saat kartu dibanting (pachi) atau saat yaku jadi, seperti di video iklan. MASIH UJI: hanya menyala di akun
   developer (shop_admins) yang memilihnya di Developer → #getar. Pilihan per perangkat: '' mati, 'pachi' (tiap kartu dibanting), 'yaku' (hanya saat spanduk yaku).
   Rumusnya sama dengan video: 12 px (pachi) / 26 px (yaku) di lebar 1080, mereda dalam setengah detik. Hormati reduced-motion. */
(function(){
const K='hpo-getar',RM=matchMedia('(prefers-reduced-motion: reduce)');
const mode=()=>{try{const v=JSON.parse(localStorage.getItem(K));return v==='semua'?'pachi':v==='kasu'?'yaku':v||''/* nama lama v217 */}catch(e){return ''}};
const set=v=>{try{v?localStorage.setItem(K,JSON.stringify(v)):localStorage.removeItem(K)}catch(e){}};
const PX={pachi:12,yaku:26};
function run(el,k,delay){if(!el||!el.animate||RM.matches)return;
 const A=PX[k]/1080*Math.min(innerWidth,560),T=500,f=[];
 for(let ms=0;ms<T;ms+=10){const u=ms/1000,a=A*Math.exp(-u*9);f.push({transform:`translate(${(a*Math.sin(u*70)).toFixed(2)}px,${(a*Math.cos(u*83)).toFixed(2)}px)`,offset:ms/T})}
 f.push({transform:'none',offset:1});el.animate(f,{duration:T,delay:delay||0})}
/* dari meja: yang digoyang bingkai game-nya, jadi posisi kartu di dalamnya tidak ikut terhitung bergeser */
function hit(k,delay){const T=window.HPO_THEME;if(!T||!T.isAdmin()||mode()!==k)return;
 let el=null;try{el=window.frameElement}catch(e){}if(!el||RM.matches)return run(document.getElementById('game'),k,delay);
 /* celah di tepi layar diisi warna meja supaya tidak tampak garis gelap */
 const p=el.parentElement;p.style.background=getComputedStyle(document.body).backgroundColor;run(el,k,delay);
 window.parent.clearTimeout(p._gt);p._gt=window.parent.setTimeout(()=>{p.style.background=''},(delay||0)+520)}
window.HPO_GETAR={mode,set,run,hit,still:()=>RM.matches};
})();
