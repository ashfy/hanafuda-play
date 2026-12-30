/* Hanafuda Play — foto profil: pop-up "Ubah foto profil" (#pengaturan, atau ketuk foto di #profil) dan halaman tinjauan Developer (#foto).
   Pilihan: foto Google (bawaan), tanpa foto (huruf awal), gambar dari game (bunga, sensei yang sudah dikalahkan, skin milik),
   atau upload sendiri. Upload dipotong persegi di browser jadi JPEG 256 px (EXIF/lokasi ikut hilang) sebelum dikirim ke
   storage bucket "avatars". Aturan & pemeriksaan ada di server: supabase/migrations/20261222d_foto_profil.sql. */
(function(){
const FR=()=>window.HPO_FR,ON=()=>window.HPO_ON,TH=()=>window.HPO_THEME;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const SENSEI=['Matsuo','Umeko','Haruma','Fujino','Shōbu','Botan','Hagimaru','Tsukikage','Kikumaro','Kaede','Yanagi','Kiri'];
const BUNGA=['Pinus','Plum','Sakura','Wisteria','Iris','Peony','Hagi','Susuki','Krisan','Maple','Willow','Paulownia'];
const UP='https://kqlqewzwdbbupbewpbye.supabase.co/storage/v1/object/public/avatars/',SIZE=256;
const css=document.createElement('style');css.textContent=`
.psetbtn i.avb{border-radius:50%;overflow:hidden;background:var(--gold);color:#2a1a08}.psetbtn i.avb img{width:44px;height:44px;object-fit:cover}
.avrep{display:block;margin:18px auto 0;min-height:44px;padding:0 14px;border:0;background:none;color:inherit;opacity:.75;font:inherit;font-size:14px;text-decoration:underline;cursor:pointer}
.avbox{overflow-y:auto}.avnow{display:flex;align-items:center;gap:14px}.avnow .big{flex:none;width:84px;height:84px;border-radius:50%;overflow:hidden;background:var(--gold);color:#2a1a08;display:grid;place-items:center;font:800 36px/1 "Shippori Mincho B1",serif}.avnow .big img{width:100%;height:100%;object-fit:cover;display:block}
.avnow .ops{display:flex;flex-wrap:wrap;gap:8px}.avbox .mini.on{background:#b3262b;border-color:#b3262b;color:#fff}
.avg{display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:10px;margin:2px 0 8px}
.avg button{position:relative;aspect-ratio:1;border-radius:50%;border:0;padding:0;background:#efe4cf;cursor:pointer;box-shadow:0 0 0 1px #1c141026}
.avg button img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}.avg button.on{box-shadow:0 0 0 3px #b3262b}
.avg button.lk{cursor:default}.avg button.lk img{filter:grayscale(1) brightness(.55)}.avg button.lk::after{content:"🔒";position:absolute;inset:0;display:grid;place-items:center;font-size:18px}
.avg button:focus-visible{outline:3px solid var(--gold);outline-offset:3px}
.avmsg{min-height:20px;margin:0;font-size:14px}.avmsg.err{color:#b3262b;font-weight:700}
.avcrop{display:grid;justify-items:center;gap:12px}.avcrop canvas{width:min(260px,70vw);aspect-ratio:1;border-radius:50%;touch-action:none;cursor:grab;background:#efe4cf;box-shadow:0 0 0 3px #b3262b}.avcrop input[type=range]{width:min(260px,70vw);accent-color:#b3262b;min-height:44px}
.avadm{display:flex;gap:12px;align-items:center;padding:12px 0;border-top:1px solid light-dark(#1c141020,#ffffff25)}.avadm .ph1{flex:none;width:72px;height:72px;border-radius:50%;object-fit:cover;background:#efe4cf}.avadm b,.avadm small{display:block}.avadm .ops{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.avadm .warn{color:light-dark(#b3262b,#ffb3a8);font-weight:700}`;
document.head.appendChild(css);

let D=null,ST=null,busy=false,CR=null,msg='',bad=false;
const story=()=>{try{const s=JSON.parse(localStorage.getItem('kk-story'));return s&&s.v===2?s:{}}catch(e){return{}}};
const boss=i=>(((story().m||{})[i]||[])[3]||0)>0,kaisar=()=>((story().k||[])[6]||0)>0;
const skins=()=>{const T=TH();return T&&T.ARTS?T.ARTS.filter(a=>T.ownsArt(a.id)):[]};
const pic=(u,n)=>u?`<img src="${esc(u)}" alt="" referrerpolicy="no-referrer">`:esc(([...String(n||'?')][0]||'?').toUpperCase());
function item(sel,src,label,lock){const on=ST&&ST.sel===sel;return `<button type="button" class="${on?'on':''}${lock?' lk':''}" ${lock?`data-lock="${esc(lock)}"`:`data-sel="${esc(sel)}"`} aria-label="${esc(label)}" ${on?'aria-pressed="true"':''}><img src="${esc(src)}" alt="" loading="lazy"></button>`}
function draw(){if(!D)return;const me=FR().me(),b=D.querySelector('.pkbox'),top=b.scrollTop;
 if(CR){b.innerHTML=`<div class="row"><h3>Atur posisi foto</h3><button class="mini" data-av="cancel">Batal</button></div>
 <div class="avcrop"><canvas width="${SIZE}" height="${SIZE}"></canvas><input type="range" min="1" max="4" step="0.01" value="${CR.z}" aria-label="Perbesar"><p class="small" style="margin:0;text-align:center">Geser foto untuk mengatur posisi. Foto terlihat oleh semua pemain. Jangan pakai foto yang tidak pantas atau foto orang lain tanpa izin.</p></div>
 <p class="avmsg${bad?' err':''}" aria-live="polite">${esc(msg)}</p><button class="mini pri" data-av="useup" ${busy?'disabled':''}>Pakai foto ini</button>`;cropBind(b.querySelector('canvas'),b.querySelector('input'));return}
 const s=ST||{},off=s.blocked?'Upload foto dimatikan untuk akunmu.':s.held?'Fotomu dilaporkan dan sedang ditinjau. Sementara itu, pilih gambar lain.':'',K=skins();
 b.innerHTML=`<div class="row"><h3>Ubah foto profil</h3><button class="mini" data-av="close">Tutup</button></div>
 <div class="avnow"><span class="big">${pic(me&&me.avatar,me&&me.name)}</span><div class="ops">
 <button class="mini ${ST&&String(s.sel).startsWith('up:')?'on':''}" data-av="pick" ${off||!ST?'disabled':''}>📷 Upload foto</button>${s.g?`<button class="mini ${ST&&s.sel==null?'on':''}" data-sel="">Foto Google</button>`:''}<button class="mini ${s.sel==='none'||ST&&s.sel==null&&!s.g?'on':''}" data-sel="none">Tanpa foto</button></div></div>
 <p class="avmsg${bad||off&&!msg?' err':''}" aria-live="polite">${esc(msg||off)}</p>
 <p class="fq"><b>Bunga kartu</b></p><div class="avg">${BUNGA.map((n,i)=>item('g:f'+(i+1),`avatars/f${i+1}.webp`,n)).join('')}</div>
 <p class="fq"><b>Sensei</b> (kalahkan di Story untuk membuka)</p><div class="avg">${SENSEI.map((n,i)=>item('g:s'+(i+1),`avatars/s${i+1}.webp`,'Sensei '+n,boss(i)?'':'Kalahkan sensei ini di Story dulu.')).join('')}${item('g:kaisar','avatars/kaisar.webp','Kaisar Hanafuda',kaisar()?'':'Kalahkan Kaisar di Story dulu.')}</div>
 ${K.length?`<p class="fq"><b>Skin milikmu</b></p><div class="avg">${K.map(a=>item('a:'+a.id.slice(4),TH().artPreview(a.id),TH().artName(a.id))).join('')}</div>`:''}
 <input type="file" accept="image/*" hidden>`;b.scrollTop=top;
 b.querySelector('input[type=file]').onchange=e=>{const f=e.target.files&&e.target.files[0];if(f)load(f)}}
function say(t,b){msg=t;bad=!!b;draw()}
async function open(){if(!FR()||!FR().me())return;close();D=document.createElement('div');D.className='pkdlg';D.innerHTML='<div class="pkbox avbox" role="dialog" aria-modal="true" aria-label="Ubah foto profil"></div>';document.body.appendChild(D);
 ST=null;CR=null;busy=false;say('');D.addEventListener('click',click);
 try{ST=await FR().avatar()||{};if(D)draw()}catch(e){if(D)say(e.message||String(e),1)}}
function close(){if(D){D.remove();D=null}CR=null}
addEventListener('hashchange',close);addEventListener('keydown',e=>{if(e.key==='Escape'&&D)close()});
async function click(e){if(e.target===D){if(!CR)close();return}const b=e.target.closest('button');if(!b||busy)return;const a=b.dataset.av;
 if(b.dataset.lock){say(b.dataset.lock);return}
 if(a==='close')return close();if(a==='cancel'){CR=null;return say('')}
 if(a==='pick'){D.querySelector('input[type=file]').click();return}
 if(a==='useup')return upload();
 if('sel' in b.dataset&&ST)return choose(b.dataset.sel||null)}
async function choose(sel){busy=true;say('Menyimpan…');try{await FR().setAvatar(sel);ST.sel=sel;busy=false;say('Tersimpan ✓');after(sel)}catch(e){busy=false;say(e.message||String(e),1)}}
function after(sel){if(window.HPO_AV.saved)try{HPO_AV.saved('avatar_set',sel==null?'google':sel.split(':')[0])}catch(e){}clean(sel).catch(()=>{})}
/* only the photo in use stays in storage */
async function clean(sel){const id=FR().me().id,c=await ON().client(),st=c.storage.from('avatars'),{data}=await st.list(id,{limit:20});
 const keep=String(sel||'').startsWith('up:')?sel.slice(3):'',old=(data||[]).map(f=>id+'/'+f.name).filter(p=>p!==keep);if(old.length)await st.remove(old)}
/* ---- pick a photo, then drag / zoom it inside the circle ---- */
function load(f){if(!/^image\//.test(f.type||'image/')){say('Berkas ini bukan gambar.',1);return}if(f.size>25e6){say('Foto terlalu besar (maksimal 25 MB).',1);return}
 const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);if(!D)return;CR={i,z:1,x:0,y:0};say('')};i.onerror=()=>{URL.revokeObjectURL(u);say('Foto tidak bisa dibuka. Coba foto JPG atau PNG.',1)};i.src=u}
function paint(cv){const{i}=CR,k=SIZE/Math.min(i.naturalWidth,i.naturalHeight)*CR.z,w=i.naturalWidth*k,h=i.naturalHeight*k,mx=(w-SIZE)/2,my=(h-SIZE)/2;
 CR.x=Math.max(-mx,Math.min(mx,CR.x));CR.y=Math.max(-my,Math.min(my,CR.y));const g=cv.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#efe4cf';g.fillRect(0,0,SIZE,SIZE);g.drawImage(i,(SIZE-w)/2+CR.x,(SIZE-h)/2+CR.y,w,h)}
function cropBind(cv,rg){paint(cv);let p=null;cv.onpointerdown=e=>{p=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)};
 cv.onpointermove=e=>{if(!p||busy)return;const k=SIZE/cv.clientWidth;CR.x+=(e.clientX-p[0])*k;CR.y+=(e.clientY-p[1])*k;p=[e.clientX,e.clientY];paint(cv)};cv.onpointerup=cv.onpointercancel=()=>{p=null};
 rg.oninput=()=>{const z=+rg.value;CR.x*=z/CR.z;CR.y*=z/CR.z;CR.z=z;paint(cv)}}
async function upload(){const cv=D.querySelector('canvas');busy=true;
 try{const bl=await new Promise(r=>cv.toBlob(r,'image/jpeg',.86));if(!bl)throw new Error('Foto tidak bisa diproses.');say('Mengunggah…');
  await clean(ST.sel).catch(()=>{});
  const id=FR().me().id,n=[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join(''),path=`${id}/${n}.jpg`,c=await ON().client();
  const{error}=await c.storage.from('avatars').upload(path,bl,{contentType:'image/jpeg',cacheControl:'31536000'});if(error)throw new Error(/security|policy|403/i.test(error.message)?'Upload ditolak. Coba lagi nanti.':error.message);
  await FR().setAvatar('up:'+path);ST.sel='up:'+path;busy=false;CR=null;say('Tersimpan ✓');after(ST.sel)}
 catch(e){busy=false;say(e.message||String(e),1)}}

/* ---------- Developer → Foto profil (#foto): the server checks shop_admins again ---------- */
async function admin(){const b=document.getElementById('avAdm');if(!b)return;const wait=t=>{b.innerHTML=`<p class="small">${t}</p>`};
 if(!TH()||!ON()||!ON().user())return wait('Masuk dengan Google dulu.');wait('Memuat…');
 const run=async(act,uid,path)=>{try{list(await FR().avatarAdmin(act,uid,path))}catch(e){wait(esc(e.message||String(e)))}};
 const list=L=>{b.innerHTML=`<p class="small">Foto disembunyikan otomatis setelah dilaporkan 2 pemain berbeda, sampai kamu tinjau. “Foto aman” menampilkannya lagi.</p>`+(L.length?L.map((x,i)=>`<div class="avadm">${x.path?`<img class="ph1" src="${UP+esc(x.path)}" alt="">`:'<span class="ph1"></span>'}<div><b translate="no">${esc(x.name)}</b><small>ID ${esc(x.pid)}${x.blocked?' · upload diblokir':''}</small>${x.n?`<small class="warn">⚑ ${x.n} laporan${x.hidden?' · sedang disembunyikan':''}</small>`:''}<div class="ops">${x.n?`<button class="mini" data-i="${i}" data-do="ok">Foto aman</button>`:''}${x.path?`<button class="mini pri" data-i="${i}" data-do="remove">Hapus foto</button>`:''}<button class="mini" data-i="${i}" data-do="${x.blocked?'unblock':'block'}">${x.blocked?'Buka blokir':'Blokir upload'}</button></div></div></div>`).join(''):'<p>Belum ada foto upload.</p>');
  b.onclick=async e=>{const t=e.target.closest('[data-do]');if(!t)return;const x=L[+t.dataset.i],d=t.dataset.do;if(d==='remove'&&!t.dataset.sure){t.dataset.sure=1;t.textContent='Yakin hapus?';return}
   b.querySelectorAll('button').forEach(q=>q.disabled=true);await run(d,x.uid,x.path);
   if(d==='remove')try{const c=await ON().client();await c.storage.from('avatars').remove([x.path])}catch(e){}}};
 run('list')}
window.HPO_AV={open,close,admin};
})();
