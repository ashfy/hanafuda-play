/* Hanafuda Play — pet di meja duel: pintu masuk kecil. Gambar & gerakannya di pet3d.js (WebGL2), model di pet/*.bin.
   Hanya 3D (Zaenal 30 Des: "Yg 3D aja ya"): kalau HP tidak sanggup atau 3D gagal, open3 → null dan pet tidak ditampilkan.
   Pemakai: game.html (petSync, petEv) dan index.html (#petmeja, halaman uji Developer). Tempat memilih: Koleksi (renderPets). */
(function(){
if(window.HPO_PET)return;
const COLORS={putih:{n:'🦊 Yuki (rubah putih)'},oranye:{n:'🦊 Mikan (rubah oranye)'},tanuki:{n:'🍃 Donguri (tanuki)'},kucing:{n:'🐱 Mochi (kucing)'},parrot:{n:'🦜 Hisui (parrot)'},naga:{n:'🐉 Ryūsei (naga)'},homura:{n:'🔥 Homura (Hōō)'},mikazuki:{n:'🌙 Mikazuki (kelinci bulan)'},kaede:{n:'🍁 Kaede (rusa)'},chitose:{n:'🌲 Chitose (bangau)'},shigure:{n:'☂️ Shigure (katak berpayung)'},koki:{n:'👑 Kōki (Kirin)'},mamori:{n:'⛩️ Mamori (komainu)'},shion:{n:'💜 Shion (momonga)'}};
/* lima pet gratis: juga satu-satunya yang dipakai lawan bot */
const FREE=['putih','oranye','tanuki','kucing','parrot'];
const CSS=`.pet{position:relative;width:100%;height:100%;padding:0;border:0;background:none;display:block;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation;-webkit-user-select:none;user-select:none}
.pet:focus-visible{outline:2px solid #ffd66b;outline-offset:2px;border-radius:12px}
.pt-fx{position:absolute;pointer-events:none;z-index:1}.pt-say{left:62%;top:8%;padding:3px 7px;border-radius:9px 9px 9px 2px;background:#fffaf0;color:#1c1012;border:2px solid #1c1012;font:800 13px/1.1 "Shippori Mincho B1",serif;white-space:nowrap}`;
function css(){if(document.getElementById('petcss'))return;const s=document.createElement('style');s.id='petcss';s.textContent=CSS;document.head.appendChild(s)}
let L3=null,bad3=false;const load3=()=>window.HPO_PET3?Promise.resolve():L3=L3||new Promise((r,x)=>{const s=document.createElement('script');s.src='pet3d.js';s.onload=r;s.onerror=()=>{L3=null;s.remove();x(Error('pet3d.js'))};document.head.appendChild(s)});
/* o.jurus = pakai jurus & pose dari petjurus.js; gagal dimuat = gerak biasa */
let LJ=null;const loadJ=()=>window.HPO_PETJ?Promise.resolve():LJ=LJ||new Promise(r=>{const s=document.createElement('script');s.src='petjurus.js';s.onload=r;s.onerror=()=>{LJ=null;s.remove();r()};document.head.appendChild(s)});
/* o.force = tetap coba walau HP dianggap lemah (halaman Developer). o.fail dipanggil kalau 3D menyerah di tengah jalan */
async function open3(box,o){if(bad3)return null;try{await load3();if(o.jurus)await loadJ();if(HPO_PET3.why()&&!o.force)return null;return await HPO_PET3.make(box,Object.assign({},o,{fail:w=>{bad3=true;if(o.fail)o.fail(w)}}))}catch(e){console.warn(e);bad3=true;return null}}
const get=()=>{try{const c=(JSON.parse(localStorage.getItem('hpo-set'))||{}).petk;return COLORS[c]&&(FREE.includes(c)||!window.HPO_THEME||HPO_THEME.petOk(c))?c:'putih'}catch(e){return'putih'}};
/* pilihan ikut tersimpan di akun lewat hpo-set */
window.HPO_PET={css,open3,retry(){bad3=false;if(window.HPO_PET3)HPO_PET3.reset()},COLORS,FREE,get,set:c=>{if(window.HPO_SET)HPO_SET.set({petk:c})}};
})();
