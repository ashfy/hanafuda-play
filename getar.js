/* Hanafuda Play — layar bergetar saat kartu yang dibanting menjadikan (atau menambah) yaku, seperti di video iklan.
   Dipanggil game.html show() lewat slamYaku. Kuatnya sama dengan video: 26 px di lebar 1080, mereda dalam setengah detik.
   Hormati reduced-motion. */
(function(){
const RM=matchMedia('(prefers-reduced-motion: reduce)'),PX=26,T=500;
function shake(delay){if(RM.matches)return;delay=delay||0;
 const A=PX/1080*Math.min(innerWidth,560),f=[];
 for(let ms=0;ms<T;ms+=10){const u=ms/1000,a=A*Math.exp(-u*9);f.push({transform:`translate(${(a*Math.sin(u*70)).toFixed(2)}px,${(a*Math.cos(u*83)).toFixed(2)}px)`,offset:ms/T})}
 f.push({transform:'none',offset:1});
 /* yang digoyang bingkai game-nya, jadi posisi kartu di dalamnya tidak ikut terhitung bergeser */
 let el=null;try{el=window.frameElement}catch(e){}
 const g=el||document.getElementById('game');if(!g||!g.animate)return;g.animate(f,{duration:T,delay});if(!el)return;
 /* celah di tepi layar diisi warna meja supaya tidak tampak garis gelap */
 const p=el.parentElement,W=window.parent;p.style.background=getComputedStyle(document.body).backgroundColor;
 W.clearTimeout(p._gt);p._gt=W.setTimeout(()=>{p.style.background=''},delay+T+20)}
window.HPO_GETAR={shake};
})();
