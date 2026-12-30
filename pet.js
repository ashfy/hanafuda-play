/* Hanafuda Play — pet di meja duel. Pet pertama: rubah kitsune, gambar vektor orisinal.
   Ringan: tanpa pustaka, gambar, atau kanvas. Tiap bagian (ekor, badan, kepala, telinga, mata) satu lapisan yang hanya
   digerakkan dengan transform/opacity, jadi dikerjakan GPU. Tidak ada perulangan JavaScript, hanya satu timer untuk kedip/menguap.
   Pemakai: game.html (petSync, petEv) dan index.html (#pet, halaman uji Developer).
   HPO_PET.make(el,{color,play}) → {el, mood(m), react(r), color(c), pause(b), destroy()}
   mood (bertahan): '' tenang · 'koi' tegang · 'sad' lemas.  react (sesaat): 'yaku' · 'win' · 'oops' · 'tap' · 'yawn' */
(function(){
if(window.HPO_PET)return;
const RM=matchMedia('(prefers-reduced-motion: reduce)');
const COLORS={putih:{n:'🦊 Rubah putih',f:'#fffaf0',s:'#efdcc6',m:'#fff',a:'#d8262c',e:'#f7a9a0'},oranye:{n:'🦊 Rubah oranye',f:'#f28a2e',s:'#d96d18',m:'#fff6e6',a:'#7c1f14',e:'#4a2118'},
 /* tanuki, kucing, parrot: bentuknya hanya ada di 3D (pet3d.js). HP lemah memakai rubah 2D dengan warna ini */
 tanuki:{n:'🍃 Tanuki',f:'#c98a4c',s:'#a96d35',m:'#f6e6cb',a:'#5a3a2e',e:'#ec9f96'},kucing:{n:'🐱 Kucing',f:'#fffaf5',s:'#eedfd2',m:'#fff',a:'#f0923a',e:'#f79aa6'},parrot:{n:'🦜 Parrot',f:'#fffaf0',s:'#efdcc6',m:'#fff',a:'#3f9a2c',e:'#f7a9a0'}};
const S=(cls,body)=>`<svg class="${cls}" viewBox="0 0 200 200" aria-hidden="true">${body}</svg>`;
const K='stroke="#1c1012" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round"';
const ART=`<div class="pt-sh"></div><div class="pt-all">
${S('pt-tail',`<g transform="translate(9 -5)"><path d="M116 176C150 190 188 172 190 134C192 104 176 92 178 66C160 74 146 92 146 114C146 134 134 146 112 152Z" fill="var(--f)" ${K}/><path d="M178 66C160 74 149 88 147 106C154 100 158 104 162 98C166 106 172 102 181 103C177 90 176 80 178 66Z" fill="var(--a)" ${K}/><path d="M176 122C178 146 160 164 134 166" fill="none" stroke="var(--s)" stroke-width="6" stroke-linecap="round"/></g>`)}
<div class="pt-bd">${S('',`<path d="M66 112C48 134 40 158 46 178C50 190 62 190 72 189L126 189C140 190 150 184 150 170C150 148 140 128 126 112Z" fill="var(--f)" ${K}/><path d="M47 172C46 160 52 150 62 150M149 172C150 160 142 150 133 150" fill="none" stroke="var(--s)" stroke-width="6" stroke-linecap="round"/><path d="M76 118C74 138 82 150 97 158C112 150 120 138 118 118Z" fill="var(--m)"/><path d="M78 150L76 178C70 180 68 189 76 189L94 189L97 160L100 189L118 189C126 189 124 180 118 178L116 150" fill="var(--f)" ${K}/><path d="M80 184v5M88 184v5M106 184v5M114 184v5" stroke="#1c1012" stroke-width="3" stroke-linecap="round"/>`)}
${S('pt-bell',`<path d="M64 116C82 132 112 132 130 116" fill="none" stroke="#1c1012" stroke-width="15" stroke-linecap="round"/><path d="M64 116C82 132 112 132 130 116" fill="none" stroke="#d8262c" stroke-width="8" stroke-linecap="round"/><circle cx="97" cy="137" r="11" fill="#f2bd3a" ${K}/><path d="M88 137h18M97 140v6" stroke="#1c1012" stroke-width="3.5" stroke-linecap="round"/><circle cx="93" cy="132" r="2.6" fill="#fff3c4"/>`)}</div>
<div class="pt-hd">
${S('pt-el',`<path d="M42 66C34 40 34 18 42 6C60 12 76 28 84 48Z" fill="var(--f)" ${K}/><path d="M50 54C44 38 44 26 47 20C58 27 66 36 71 47Z" fill="var(--e)"/><path d="M37 28C36 18 38 11 42 6C49 8 55 12 61 17C52 18 44 22 37 28Z" fill="var(--a)"/>`)}
${S('pt-er',`<path d="M152 66C160 40 160 18 152 6C134 12 118 28 110 48Z" fill="var(--f)" ${K}/><path d="M144 54C150 38 150 26 147 20C136 27 128 36 123 47Z" fill="var(--e)"/><path d="M157 28C158 18 156 11 152 6C145 8 139 12 133 17C142 18 150 22 157 28Z" fill="var(--a)"/>`)}
${S('',`<path d="M97 34C126 34 150 46 156 68C160 76 170 82 178 86C168 92 164 96 162 100C150 118 124 126 97 126C70 126 44 118 32 100C30 96 26 92 16 86C24 82 34 76 38 68C44 46 68 34 97 34Z" fill="var(--f)" ${K}/><path d="M97 88C108 74 134 76 152 90C154 94 154 98 150 102C138 115 118 121 97 121C76 121 56 115 44 102C40 98 40 94 42 90C60 76 86 74 97 88Z" fill="var(--m)"/><path d="M97 40C102 48 103 56 97 64C91 56 92 48 97 40Z" fill="var(--a)"/><path d="M82 46C88 50 90 56 88 62C82 59 80 53 82 46ZM112 46C106 50 104 56 106 62C112 59 114 53 112 46Z" fill="var(--a)"/><path d="M34 90L52 95M40 103L54 103M160 90L142 95M154 103L140 103" stroke="var(--a)" stroke-width="5" stroke-linecap="round"/>`)}
${S('pt-eo pt-eye',`<g id="e"><path d="M54 84C60 70 78 70 84 88C76 94 62 94 54 84Z" fill="#1c1012"/><path d="M50 82C56 68 76 66 85 86" fill="none" stroke="var(--a)" stroke-width="4" stroke-linecap="round"/><circle cx="67" cy="79" r="4.6" fill="#fff"/><circle cx="75" cy="87" r="2.2" fill="#fff"/></g><path d="M140 84C134 70 116 70 110 88C118 94 132 94 140 84Z" fill="#1c1012"/><path d="M144 82C138 68 118 66 109 86" fill="none" stroke="var(--a)" stroke-width="4" stroke-linecap="round"/><circle cx="121" cy="79" r="4.6" fill="#fff"/><circle cx="129" cy="87" r="2.2" fill="#fff"/>`)}
${S('pt-eh pt-eye',`<path d="M53 88C60 74 76 74 83 88M111 88C118 74 134 74 141 88" fill="none" stroke="#1c1012" stroke-width="6.5" stroke-linecap="round"/><ellipse cx="50" cy="101" rx="9" ry="5" fill="#ff8f8a" opacity=".75"/><ellipse cx="144" cy="101" rx="9" ry="5" fill="#ff8f8a" opacity=".75"/>`)}
${S('pt-ew pt-eye',`<ellipse cx="68" cy="83" rx="15" ry="16" fill="#fff" ${K}/><ellipse cx="126" cy="83" rx="15" ry="16" fill="#fff" ${K}/><circle cx="70" cy="84" r="6" fill="#1c1012"/><circle cx="124" cy="84" r="6" fill="#1c1012"/><path d="M50 60L74 55M144 60L120 55" stroke="#1c1012" stroke-width="5" stroke-linecap="round"/>`)}
${S('pt-es pt-eye',`<path d="M52 82C58 92 76 94 84 86M142 82C136 92 118 94 110 86" fill="none" stroke="#1c1012" stroke-width="6" stroke-linecap="round"/><path d="M52 72L72 64M142 72L122 64" stroke="#1c1012" stroke-width="4.5" stroke-linecap="round"/><path d="M58 96C53 104 53 110 58 111C63 110 63 104 58 96Z" fill="#7cc8f2" stroke="#1c1012" stroke-width="3"/>`)}
${S('pt-ec pt-eye',`<path d="M54 84C62 91 76 92 84 87M140 84C132 91 118 92 110 87" fill="none" stroke="#1c1012" stroke-width="6" stroke-linecap="round"/>`)}
${S('',`<path d="M89 95C93 92 101 92 105 95C104 101 100 104 97 104C94 104 90 101 89 95Z" fill="#1c1012"/>`)}
${S('pt-mn pt-mo',`<path d="M97 103C97 112 86 114 82 108M97 103C97 112 108 114 112 108" fill="none" stroke="#1c1012" stroke-width="4.5" stroke-linecap="round"/>`)}
${S('pt-my pt-mo',`<path d="M83 107C90 110 104 110 111 107C111 122 105 130 97 130C89 130 83 122 83 107Z" fill="#8f1d21" ${K}/><path d="M89 123C93 117 101 117 105 123C103 127 100 129 97 129C94 129 91 127 89 123Z" fill="#ff8f8a"/>`)}
${S('pt-mw pt-mo',`<path d="M82 113C86 107 90 107 93 112C96 117 99 117 102 112C105 107 109 107 113 113" fill="none" stroke="#1c1012" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`)}
${S('pt-ms pt-mo',`<path d="M86 115C91 108 103 108 108 115" fill="none" stroke="#1c1012" stroke-width="4.5" stroke-linecap="round"/>`)}
${S('pt-sw',`<path d="M170 34C160 48 160 58 170 60C180 58 180 48 170 34Z" fill="#7cc8f2" ${K}/>`)}
</div></div>`.replace('<g id="e">','<g>');
const CSS=`.pet{position:relative;width:100%;height:100%;padding:0;border:0;background:none;display:block;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;-webkit-user-select:none;user-select:none}
.pet3 .pt-say{top:8%}
.pet:focus-visible{outline:2px solid #ffd66b;outline-offset:2px;border-radius:12px}
.pet svg,.pet .pt-all,.pet .pt-bd,.pet .pt-hd{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.pet .pt-sh{position:absolute;left:20%;right:16%;bottom:2%;height:9%;border-radius:50%;background:#0006}
.pet .pt-all{transform-origin:50% 95%}.pet .pt-bd{transform-origin:50% 95%;animation:ptbr 3.4s ease-in-out infinite}.pet .pt-hd{transform-origin:49% 62%;transition:transform .45s cubic-bezier(.3,1.4,.5,1);animation:pthd 3.4s ease-in-out infinite}
.pet .pt-tail{transform-origin:59% 86%;transition:transform .5s;animation:pttl 2.6s ease-in-out infinite}
.pet .pt-el{transform-origin:31% 30%;transition:transform .35s;animation:ptel 5.3s ease-in-out infinite}.pet .pt-er{transform-origin:66% 30%;transition:transform .35s;animation:pter 7.1s ease-in-out infinite}
.pet .pt-bell{transform-origin:49% 60%}
.pet .pt-eye,.pet .pt-mo,.pet .pt-sw{opacity:0}.pet .pt-eo,.pet .pt-mn{opacity:1}
.pet[data-f=blink] .pt-eye{opacity:0}.pet[data-f=blink] .pt-ec{opacity:1}
.pet[data-f=happy] .pt-eye,.pet[data-f=happy] .pt-mo{opacity:0}.pet[data-f=happy] .pt-eh,.pet[data-f=happy] .pt-my{opacity:1}
.pet[data-f=yawn] .pt-eye,.pet[data-f=yawn] .pt-mo{opacity:0}.pet[data-f=yawn] .pt-ec,.pet[data-f=yawn] .pt-my{opacity:1}
.pet[data-f=wide] .pt-eye,.pet[data-f=wide] .pt-mo{opacity:0}.pet[data-f=wide] .pt-ew,.pet[data-f=wide] .pt-mw{opacity:1}
.pet[data-f=sad] .pt-eye,.pet[data-f=sad] .pt-mo{opacity:0}.pet[data-f=sad] .pt-es,.pet[data-f=sad] .pt-ms{opacity:1}
.pet[data-m=koi] .pt-sw{opacity:1;animation:ptsw 1.9s ease-in infinite}
.pet[data-m=koi] .pt-tail{animation:pttk .34s ease-in-out infinite alternate}.pet[data-m=koi] .pt-hd{animation:ptsk .16s linear infinite alternate}.pet[data-m=koi] .pt-bd{animation-duration:1.1s}
.pet[data-m=koi] .pt-el{animation:none;transform:rotate(-20deg) scaleY(.88)}.pet[data-m=koi] .pt-er{animation:none;transform:rotate(20deg) scaleY(.88)}
.pet[data-m=sad] .pt-hd{animation:none;transform:translateY(13%) rotate(-7deg)}.pet[data-m=sad] .pt-tail{animation:none;transform:rotate(38deg) scale(.92)}.pet[data-m=sad] .pt-bd{animation-duration:5s}
.pet[data-m=sad] .pt-el{animation:none;transform:rotate(-46deg) scaleY(.82)}.pet[data-m=sad] .pt-er{animation:none;transform:rotate(46deg) scaleY(.82)}
.pet.off *{animation-play-state:paused!important}
.pt-fx{position:absolute;pointer-events:none;z-index:1}.pt-say{left:62%;top:-6%;padding:3px 7px;border-radius:9px 9px 9px 2px;background:#fffaf0;color:#1c1012;border:2px solid #1c1012;font:800 13px/1.1 "Shippori Mincho B1",serif;white-space:nowrap}
.pt-st{width:9px;height:9px;margin:-4px;background:#ffe08a;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)}
@keyframes ptbr{50%{transform:scale(1.015,.975)}}@keyframes pthd{50%{transform:translateY(1.6%)}}@keyframes pttl{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(7deg)}}@keyframes pttk{from{transform:rotate(-4deg) scale(1.07)}to{transform:rotate(3deg) scale(1.1)}}
@keyframes ptel{0%,86%,94%,100%{transform:none}90%{transform:rotate(-13deg)}97%{transform:rotate(-9deg)}}@keyframes pter{0%,88%,100%{transform:none}92%{transform:rotate(14deg)}}
@keyframes ptsk{from{transform:translate(-.6%,2%)}to{transform:translate(.6%,2.4%)}}@keyframes ptsw{0%{transform:translateY(-6%);opacity:0}25%{opacity:1}80%{opacity:1}100%{transform:translateY(16%);opacity:0}}
@media (prefers-reduced-motion:reduce){.pet *{animation:none!important;transition:none!important}}`;
function css(d){if(d.getElementById('petcss'))return;const s=d.createElement('style');s.id='petcss';s.textContent=CSS;d.head.appendChild(s)}
/* lompat dengan ancang-ancang dan mendarat empuk; h = tinggi (% badan), n = berapa kali */
const HOP=h=>[{transform:'none',easing:'ease-out'},{transform:'scale(1.1,.84)',offset:.2,easing:'cubic-bezier(.2,.7,.4,1)'},{transform:`translateY(-${h}%) scale(.95,1.07)`,offset:.52,easing:'cubic-bezier(.6,0,.9,.5)'},{transform:'scale(1.12,.86)',offset:.82,easing:'ease-out'},{transform:'none'}];
function make(box,o={}){css(document);const el=document.createElement('button');el.type='button';el.className='pet';el.setAttribute('aria-label',o.label||'Rubah');el.innerHTML=ART;box.appendChild(el);
 const q=s=>el.querySelector(s),all=q('.pt-all'),hd=q('.pt-hd'),tail=q('.pt-tail'),bell=q('.pt-bell'),sh=q('.pt-sh');
 let m='',t=0,idle=0,dead=false,off=false,n=0,lastTap=0;
 const rest=()=>({koi:'wide',sad:'sad'})[m]||'',face=f=>{el.dataset.f=f};
 const an=(e,k,d,x)=>{if(!RM.matches&&e.animate)return e.animate(k,Object.assign({duration:d},x))};
 const hold=(f,ms)=>{clearTimeout(t);face(f);t=setTimeout(()=>face(rest()),ms)};
 const hop=(h,d,k)=>{an(all,HOP(h),d,{iterations:k});an(sh,[{transform:'none'},{transform:'none',offset:.2},{transform:'scale(.62)',opacity:.5,offset:.52},{transform:'scale(1.08)',offset:.82},{transform:'none'}],d,{iterations:k});an(bell,[{transform:'rotate(0)'},{transform:'rotate(9deg)'},{transform:'rotate(-7deg)'},{transform:'none'}],d,{iterations:k})};
 const stars=k=>{if(RM.matches)return;for(let i=0;i<k;i++){const s=document.createElement('i'),a=-Math.PI*(.08+.84*(i+.5)/k),r=48+Math.random()*22;s.className='pt-fx pt-st';s.style.left='50%';s.style.top='45%';el.appendChild(s);
  const w=el.offsetWidth/100||.7,x=Math.cos(a)*r*w,y=Math.sin(a)*r*w,f=an(s,[{transform:'scale(0)',opacity:1},{transform:`translate(${x*.8}px,${y*.8}px) scale(1.2) rotate(60deg)`,opacity:1,offset:.5},{transform:`translate(${x}px,${y}px) scale(0) rotate(140deg)`,opacity:0}],700+Math.random()*250,{delay:120+i*25,fill:'both',easing:'ease-out'});if(f)f.onfinish=()=>s.remove();else s.remove()}};
 const say=x=>{el.querySelectorAll('.pt-say').forEach(e=>e.remove());const s=document.createElement('span');s.className='pt-fx pt-say';s.textContent=x;s.setAttribute('translate','no');el.appendChild(s);an(s,[{transform:'scale(.3)',opacity:0},{transform:'scale(1.12)',opacity:1,offset:.2},{transform:'none',opacity:1,offset:.8},{transform:'translateY(-6px)',opacity:0}],900,{fill:'both'});setTimeout(()=>s.remove(),900)};
 const R={
  yaku(){hold('happy',1700);hop(30,620,2);stars(7)},
  win(){hold('happy',2600);hop(36,600,4);stars(9)},
  oops(){hold('wide',1300);an(all,[{transform:'none'},{transform:'translateX(-5%) rotate(-5deg)',offset:.15},{transform:'translateX(-4%) rotate(-3deg)',offset:.7},{transform:'none'}],1000)},
  /* mengetuk saat lemas atau tegang: ditanggapi sebentar, lalu kembali ke suasananya */
  tap(){const x=performance.now();if(x-lastTap<260)return;lastTap=x;n++;if(o.play)o.play(m==='sad'?'konSad':'kon',n);say(m==='sad'?'くぅん…':n%5===0?'コンコン♪':'コン！');if(m==='sad'){an(hd,[{transform:'translateY(13%) rotate(-7deg)'},{transform:'translateY(6%) rotate(5deg)',offset:.4},{transform:'translateY(13%) rotate(-7deg)'}],800);return}
   hold('happy',850);hop(n%5===0?24:13,n%5===0?520:420,n%5===0?2:1);if(n%5===0)stars(5)},
  yawn(){hold('yawn',1700);an(hd,[{transform:'none'},{transform:'translateY(-3%) rotate(-9deg)',offset:.3},{transform:'translateY(-3%) rotate(-9deg)',offset:.75},{transform:'none'}],1800,{easing:'ease-in-out'})},
  sleep(){R.yawn()},walk(){R.look()},
  look(){const s=Math.random()<.5?-1:1;an(hd,[{transform:'none'},{transform:`translateX(${s*2}%) rotate(${s*9}deg)`,offset:.2},{transform:`translateX(${s*2}%) rotate(${s*9}deg)`,offset:.8},{transform:'none'}],1500,{easing:'ease-in-out'})}};
 let y=0;const tick=()=>{if(dead)return;idle=setTimeout(tick,2200+Math.random()*2600);if(off||RM.matches||document.hidden||el.dataset.f||!el.offsetWidth)return;
  y++;if(y>=6&&Math.random()<.4){y=0;R.yawn()}else if(Math.random()<.22)R.look();else hold('blink',130)};
 const A={el,mood(x){x=x||'';if(x===m)return;m=x;el.dataset.m=x;clearTimeout(t);face(rest())},react(r){if(!dead&&!off&&R[r])R[r]()},
  color(c){const C=COLORS[c]||COLORS.putih;for(const k of 'fsmae')el.style.setProperty('--'+k,C[k])},
  pause(b){if(off===!!b)return;off=!!b;el.classList.toggle('off',off)},destroy(){dead=true;clearTimeout(t);clearTimeout(idle);el.remove()}};
 A.color(o.color);el.dataset.m='';face('');el.onclick=()=>A.react('tap');idle=setTimeout(tick,1800);return A}
/* 3D kalau HP sanggup (pet3d.js), kalau tidak atau gagal versi 2D. o3 = pilihan khusus 3D. Selalu berhasil; fail3 dipanggil kalau 3D menyerah di tengah jalan */
let L3=null;const load3=()=>window.HPO_PET3?Promise.resolve():L3=L3||new Promise((r,x)=>{const s=document.createElement('script');s.src='pet3d.js';s.onload=r;s.onerror=()=>{L3=null;s.remove();x(Error('pet3d.js'))};document.head.appendChild(s)});
const style=()=>{try{return localStorage.getItem('hpo-pet-gaya')==='2d'?'2d':'3d'}catch(e){return'3d'}};
let bad3=false;
async function open3(box,o){if(style()==='2d'||bad3)return null;try{await load3();if(HPO_PET3.why()&&!o.force)return null;return await HPO_PET3.make(box,Object.assign({},o,{fail:w=>{bad3=true;if(o.fail)o.fail(w)}}))}catch(e){console.warn(e);bad3=true;return null}}
window.HPO_PET={make,css:()=>css(document),open3,style,retry(){bad3=false;if(window.HPO_PET3)HPO_PET3.reset()},setStyle:v=>{try{v==='2d'?localStorage.setItem('hpo-pet-gaya','2d'):localStorage.removeItem('hpo-pet-gaya')}catch(e){}},COLORS,get:()=>{try{const c=localStorage.getItem('hpo-pet-warna');return COLORS[c]?c:'putih'}catch(e){return'putih'}},set:c=>{try{localStorage.setItem('hpo-pet-warna',c)}catch(e){}}};
})();
