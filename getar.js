/* Hanafuda Play — layar bergetar saat kartu dibanting (pachi), seperti di video iklan. MASIH UJI: hanya menyala di akun
   developer (shop_admins) yang memilihnya di Developer → #getar. Pilihan per perangkat: '' mati, 'semua', 'kasu'.
   Rumusnya sama dengan video: 12 px di lebar 1080, mereda dalam setengah detik. Hormati reduced-motion. */
(function(){
const K='hpo-getar',RM=matchMedia('(prefers-reduced-motion: reduce)');
const mode=()=>{try{return JSON.parse(localStorage.getItem(K))||''}catch(e){return ''}};
const set=v=>{try{v?localStorage.setItem(K,JSON.stringify(v)):localStorage.removeItem(K)}catch(e){}};
const want=c=>{const m=mode();return m==='semua'||m==='kasu'&&!!c&&c.t==='C'};
function run(el,delay){if(!el||!el.animate||RM.matches)return;
 const A=12/1080*Math.min(innerWidth,560),T=500,f=[];
 for(let ms=0;ms<T;ms+=10){const u=ms/1000,a=A*Math.exp(-u*9);f.push({transform:`translate(${(a*Math.sin(u*70)).toFixed(2)}px,${(a*Math.cos(u*83)).toFixed(2)}px)`,offset:ms/T})}
 f.push({transform:'none',offset:1});el.animate(f,{duration:T,delay:delay||0})}
/* dari meja: yang digoyang bingkai game-nya, jadi posisi kartu di dalamnya tidak ikut terhitung bergeser */
function slam(c,delay){const T=window.HPO_THEME;if(!T||!T.isAdmin()||!want(c))return;
 let el=null;try{el=window.frameElement}catch(e){}if(!el||RM.matches)return run(document.getElementById('game'),delay);
 /* celah di tepi layar diisi warna meja supaya tidak tampak garis gelap */
 const p=el.parentElement;p.style.background=getComputedStyle(document.body).backgroundColor;run(el,delay);
 window.parent.clearTimeout(p._gt);p._gt=window.parent.setTimeout(()=>{p.style.background=''},(delay||0)+520)}
window.HPO_GETAR={mode,set,want,run,slam,still:()=>RM.matches};
})();
