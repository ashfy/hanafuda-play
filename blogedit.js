/* Hanafuda Play — Developer > Blog (#blogdev): tulis, pratinjau, dan terbitkan artikel. Dimuat hanya saat halaman ini dibuka.
   Data: rpc blog_admin (shop_admins). Halaman publiknya dibuat GitHub Action dari artikel terbit (tools/blog-build.mjs). */
(function(){
const B=window.HPO_BLOG,esc=B.esc,LS='hpo-blog-draf',SITE=location.origin;
const css=document.createElement('style');css.textContent=`
.bge input,.bge textarea{display:block;width:100%;padding:10px;border-radius:10px;border:2px solid light-dark(#1c141026,#f3e9d826);background:light-dark(#fff,#2a1d1a);color:inherit;font:inherit;font-size:16px;font-weight:400;margin:4px 0 2px}
.bge textarea{resize:vertical;line-height:1.55}.bge .bbody{min-height:52vh}.bge .pxf small{display:block}.bge .jlchips button{min-height:44px}
.bgtb{position:sticky;top:0;z-index:3;display:flex;gap:6px;overflow-x:auto;padding:8px 0;background:var(--washi);scrollbar-width:none}.bgtb button{flex:none;min-height:44px;min-width:44px;padding:0 12px;border-radius:10px;border:2px solid light-dark(#1c141030,#f3e9d830);background:none;color:inherit;font-size:14px;font-weight:700}
.bge .cov{display:flex;justify-content:center;align-items:center;overflow:hidden;aspect-ratio:16/8;max-width:420px;border-radius:14px;background:radial-gradient(circle at 50% 20%,#a82a2f,#6d1217)}.bge .cov img{width:17%;margin:0 -1.5%;border-radius:4px}.bge .cov .ph{width:100%;height:100%;margin:0;object-fit:cover;border-radius:0}
.bge iframe{display:block;width:100%;min-height:70vh;border:2px solid light-dark(#1c141026,#f3e9d826);border-radius:14px}
.bgpk{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;background:var(--washi);color:var(--ink);padding:max(12px,env(safe-area-inset-top)) 14px max(12px,env(safe-area-inset-bottom))}.bgpk p{margin:0 0 8px;font-weight:700}.bgpk .g{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(68px,1fr));gap:8px;align-content:start}
.bgpk .g button{position:relative;padding:3px;border:3px solid transparent;border-radius:9px;background:none}.bgpk .g img{display:block;width:100%;border-radius:4px}.bgpk .g button[data-n]{border-color:#b3262b}.bgpk .g button[data-n]::after{content:attr(data-n);position:absolute;top:-2px;right:-2px;min-width:24px;border-radius:12px;background:#b3262b;color:#fff;font:700 14px/24px system-ui}`;
document.head.appendChild(css);
const slugify=s=>B.anchor(s).slice(0,70).replace(/-$/,'');
const EMPTY={id:null,si:'',se:'',ti:'',te:'',di:'',de:'',bi:'',be:'',cover:'',live:false,pub:null,upd:null},KEYS=['si','se','ti','te','di','de','bi','be','cover'];
const same=(a,b)=>KEYS.every(k=>(a[k]||'')===(b[k]||''));
const readL=()=>{try{return JSON.parse(localStorage.getItem(LS))}catch(e){return null}},writeL=v=>{try{v?localStorage.setItem(LS,JSON.stringify(v)):localStorage.removeItem(LS)}catch(e){}};

/* Kembali (geser di iPhone, tombol Android, tautan ← di atas) dari editor = ke daftar artikel, bukan keluar halaman.
   Editor punya langkah riwayat sendiri dengan alamat yang sama; LEAVE = fungsi kembali ke daftar selama editor terbuka. */
let LEAVE=null,BT=null;const inEd=()=>!!(history.state&&history.state.bged),bk=()=>document.querySelector('[data-view="blogdev"] a.back');
addEventListener('popstate',()=>{if(LEAVE)LEAVE()});
document.addEventListener('click',e=>{if(LEAVE&&e.target.closest('[data-view="blogdev"] a.back')){e.preventDefault();LEAVE();if(inEd())history.back()}},true);

window.HPO_BLOGED=function(b,H){
 const{rpc,sure,fail,load,at}=H;let L=[],x=null,base=null,tab='id',msg='',bad=0,tmr=0;
 const call=async(act,p)=>{const r=await rpc('blog_admin',{p_act:act,p:p||{}});L=r.list;return r};
 const dirty=()=>x&&!same(x,base);
 const keep=()=>{clearTimeout(tmr);tmr=setTimeout(()=>writeL(dirty()?{x,upd:base.upd,t:Date.now()}:null),400)};

 /* ---- daftar ---- */
 function list(){x=null;LEAVE=null;if(BT!=null&&bk())bk().textContent=BT;BT=null;const loc=readL(),mine=loc&&loc.x;
  b.innerHTML=`<p class="small">Artikel muncul di <a href="/blog/" target="_blank" rel="noopener">hanafudaplay.com/blog</a> dan bisa ditemukan Google. Setelah diterbitkan, halamannya siap dalam 15 menit sampai 1 jam.</p>
  <div class="pxbt"><button data-b="new">+ Artikel baru</button></div>${msg?`<p class="small${bad?' err':''}" role="status">${esc(msg)}</p>`:''}
  ${mine&&!mine.id?`<div class="dvc"><b>✏️ ${esc(mine.ti||'Tanpa judul')}</b><small>Belum disimpan, hanya ada di perangkat ini · ${at(loc.t)}</small><div class="ops"><button class="pri" data-b="cont">Lanjutkan</button><button data-b="drop">Buang</button></div></div>`:''}
  ${L.map(a=>`<div class="dvc" data-i="${a.id}"><b>${esc(a.ti)}</b><small data-st="${a.id}">${a.live?'🟢 Terbit':a.pub?'⚪ Ditarik':'📝 Draf'}${a.te?'':' · tanpa versi Inggris'}</small><small>${a.live?'Terbit '+at(a.pub)+' · ':''}diubah ${at(a.upd)}${mine&&mine.id===a.id?' · ✏️ ada perubahan belum disimpan':''}</small><div class="ops"><button data-b="read">${a.live?'Pratinjau':'Baca'}</button><button data-b="edit">Ubah</button>${a.live?`<a href="${B.path(a,'id')}" target="_blank" rel="noopener">Buka</a><button data-b="off">Tarik</button>`:'<button class="pri" data-b="pub">Terbitkan</button><button data-b="del">Hapus</button>'}</div></div>`).join('')||'<p>Belum ada artikel.</p>'}`;
  msg='';bad=0;check()}
 /* apakah halaman di situs sudah versi terakhir */
 function check(){L.filter(a=>a.live).slice(0,20).forEach(async a=>{let ok=false,old=false;try{const r=await fetch(B.path(a,'id')+'?t='+Date.now(),{cache:'no-store'});if(r.ok){const h=await r.text();old=/name="blog-rev"/.test(h);ok=h.includes(`name="blog-rev" content="${B.rev(a)}"`)}}catch(e){return}
  const s=b.querySelector(`[data-st="${a.id}"]`);if(s)s.textContent=(ok?'🟢 Tampil di situs':old?'⏳ Tampil, perubahan terbaru sedang dibuat':'⏳ Diterbitkan, halamannya sedang dibuat')+(a.te?'':' · tanpa versi Inggris')})}

 /* ---- editor ---- */
 const toList=()=>{list();if(inEd())history.back()};
 const leave=()=>{clearTimeout(tmr);if(dirty()){writeL({x,upd:base.upd,t:Date.now()});msg='Perubahan belum disimpan ke server, tapi aman di perangkat ini.'}list()};
 function edit(a,t,note){if(!inEd())history.pushState({bged:1},'');if(!LEAVE&&bk()){BT=bk().textContent;bk().textContent='← Daftar artikel'}LEAVE=leave;base={...EMPTY,...a};x={...base};tab=t||'id';const loc=readL();msg=note||'';
  if(loc&&loc.x&&(loc.x.id||null)===(base.id||null)&&!same(loc.x,base)){x={...x,...Object.fromEntries(KEYS.map(k=>[k,loc.x[k]||'']))};msg='Tulisanmu yang belum disimpan dikembalikan.'+(base.upd&&loc.upd!==base.upd?' Perhatian: artikel ini sempat disimpan dari tempat lain sesudahnya.':'')}
  draw();scrollTo(0,0)}
 function draw(){const en=tab==='en',pv=tab==='pi'||tab==='pe',k=en?'e':'i';
  b.innerHTML=`<div class="bge"><div class="jlchips">${[['id','Indonesia'],['en','English'],['pi','Pratinjau ID'],['pe','Pratinjau EN']].map(([v,t])=>`<button data-t="${v}" class="${tab===v?'on':''}">${t}</button>`).join('')}</div>
  ${pv?'<iframe title="Pratinjau artikel" sandbox="allow-same-origin"></iframe>':`
  <label class="pxf">Judul<input data-f="t${k}" maxlength="120" value="${esc(x['t'+k])}" placeholder="${en?'How to play Koi-Koi':'Cara main Koi-Koi'}"></label>
  <label class="pxf">Ringkasan<textarea data-f="d${k}" maxlength="300" rows="3" placeholder="1–2 kalimat">${esc(x['d'+k])}</textarea><small>Tampil di Google di bawah judul. <span data-c></span></small></label>
  <div class="pxf" style="margin:0"><span id="bgl">Isi</span></div>
  <div class="bgtb" role="toolbar" aria-label="Format tulisan"><button data-m="h">Judul</button><button data-m="b" aria-label="Tebal"><b>B</b></button><button data-m="i" aria-label="Miring"><i>I</i></button><button data-m="l">• Daftar</button><button data-m="n">1. Daftar</button><button data-m="a">Link</button><button data-m="k">Kartu</button><button data-m="g">Foto</button><button data-m="p">Tombol main</button></div>
  <textarea class="bbody" data-f="b${k}" maxlength="60000" aria-labelledby="bgl" placeholder="Tulis di sini. Baris kosong = paragraf baru.">${esc(x['b'+k])}</textarea>
  ${en?'<p class="small">Boleh dikosongkan. Artikel tetap bisa terbit hanya dalam bahasa Indonesia.</p>':''}
  <label class="pxf">Alamat<input data-f="s${k}" maxlength="80" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(x['s'+k])}"${base.pub&&base['s'+k]?' disabled':''}><small>hanafudaplay.com/blog/${en?'en/':''}<span data-s>${esc(x['s'+k])}</span>${base.pub&&base['s'+k]?' · terkunci karena sudah pernah terbit':''}</small></label>
  <div class="pxf">Gambar sampul<div style="margin:6px 0">${B.cover(x,'id')}</div></div><div class="pxbt" style="margin-top:0"><button class="alt" data-b="cvk">Pilih kartu</button><button class="alt" data-b="cvg">Upload foto</button></div>`}
  <div class="pxbt">${base.live?'<button data-b="save1">Simpan perubahan</button>':'<button data-b="save1">Terbitkan</button><button class="alt" data-b="save0">Simpan draf</button>'}<button class="alt" data-b="back">← Daftar</button></div>
  <p class="small${bad?' err':''}" role="status">${esc(msg||(base.live?'Artikel ini sudah terbit. Perubahan tampil di situs dalam 15 menit sampai 1 jam.':'Tulisan tersimpan otomatis di perangkat ini sampai kamu menekan Simpan draf.'))}</p></div>`;
  bad=0;msg='';count();if(pv)preview(tab==='pe'?'en':'id')}
 const count=()=>{const c=b.querySelector('[data-c]');if(c){const n=(x[tab==='en'?'de':'di']||'').length;c.textContent=`${n} huruf${n>160?', Google biasanya memotong setelah ±155':''}`}};
 function preview(l){const f=b.querySelector('iframe'),now=new Date().toISOString();
  if(l==='en'&&!x.te&&!x.be.trim()){f.replaceWith(Object.assign(document.createElement('p'),{textContent:'Versi Inggris belum ditulis.'}));return}
  f.onload=()=>{try{const d=f.contentDocument;const s=d.createElement('style');s.textContent='a{pointer-events:none}';d.head.appendChild(s);const th=document.documentElement.dataset.theme;if(th)d.documentElement.style.colorScheme=th;const fit=()=>{f.style.height=d.documentElement.scrollHeight+4+'px'};fit();d.querySelectorAll('img').forEach(i=>i.addEventListener('load',fit));setTimeout(fit,1200)}catch(e){}};
  f.srcdoc=B.article({...x,id:x.id||0,si:x.si||'artikel',se:x.se||'article',pub:x.pub||now,upd:x.upd||now},l,L.filter(p=>p.live),L)}

 /* ---- pilih kartu ---- */
 function pick(max,cur,title){return new Promise(res=>{let S=cur.slice();const d=document.createElement('div');d.className='bgpk';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('translate','no');
  d.innerHTML=`<p>${title}</p><div class="g">${[...Array(48).keys()].map(c=>`<button data-c="${c}" aria-label="${esc(B.cname(c,'id'))}"><img src="cards/${c}.webp" alt=""></button>`).join('')}</div><div class="pxbt"><button data-ok>Pakai</button><button class="alt" data-no>Batal</button></div>`;
  const pt=()=>d.querySelectorAll('[data-c]').forEach(e=>{const i=S.indexOf(+e.dataset.c);if(i<0){delete e.dataset.n;e.setAttribute('aria-pressed','false')}else{e.dataset.n=i+1;e.setAttribute('aria-pressed','true')}});
  const end=v=>{d.remove();res(v)};d.onclick=e=>{const t=e.target.closest('button');if(!t)return;if('ok' in t.dataset)return end(S);if('no' in t.dataset)return end(null);const c=+t.dataset.c,i=S.indexOf(c);if(i>=0)S.splice(i,1);else if(S.length<max)S.push(c);pt()};
  pt();document.body.appendChild(d)})}
 /* ---- upload foto: diperkecil di perangkat, jadi JPEG ---- */
 function photo(){return new Promise((res,rej)=>{const i=document.createElement('input');i.type='file';i.accept='image/*';i.hidden=true;document.body.appendChild(i);i.addEventListener('cancel',()=>{i.remove();res(null)});
  i.onchange=async()=>{const f=i.files[0];i.remove();if(!f)return res(null);const u=URL.createObjectURL(f);try{const im=new Image();im.src=u;await im.decode();const k=Math.min(1,1400/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);
   const bl=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));if(!bl)throw new Error('Foto tidak terbaca.');const n=[...crypto.getRandomValues(new Uint8Array(10))].map(v=>v.toString(16).padStart(2,'0')).join('')+'.jpg',cl=await HPO_ON.client(),{error}=await cl.storage.from('blog').upload(n,bl,{contentType:'image/jpeg',cacheControl:'31536000'});if(error)throw new Error(error.message);res(cl.storage.from('blog').getPublicUrl(n).data.publicUrl)}
   catch(e){rej(e.message?e:new Error('Foto tidak terbaca.'))}finally{URL.revokeObjectURL(u)}};i.click()})}

 const body=()=>b.querySelector('.bbody');
 const say=(t,e)=>{const s=b.querySelector('[role=status]');if(s){s.textContent=t;s.classList.toggle('err',!!e)}};
 const put=(e,v,s,t)=>{const f=e.dataset.f;e.focus({preventScroll:true});e.setRangeText(v,s,t,'end');x[f]=e.value;keep()};
 /* sisipkan baris sendiri di posisi kursor */
 const block=(e,v)=>{const p=e.selectionEnd,A=e.value.slice(0,p),Z=e.value.slice(p);put(e,(A&&!A.endsWith('\n\n')?(A.endsWith('\n')?'\n':'\n\n'):'')+v+(Z.startsWith('\n\n')?'':Z.startsWith('\n')?'\n':'\n\n'),p,p)};
 async function mark(k,btn){const e=body(),s=e.selectionStart,t=e.selectionEnd,sel=e.value.slice(s,t);
  const line=pre=>{const a=e.value.lastIndexOf('\n',s-1)+1;let z=e.value.indexOf('\n',t);if(z<0)z=e.value.length;const Q=e.value.slice(a,z).split('\n');put(e,Q.map((q,i)=>(pre==='1. '?i+1+'. ':pre)+q.replace(/^(#{2,3} |[-*] |\d+\. )/,'')).join('\n'),a,z)};
  if(k==='h')return line('## ');if(k==='l')return line('- ');if(k==='n')return line('1. ');
  if(k==='b'||k==='i'){const w=k==='b'?'**':'*';put(e,w+(sel||'teks')+w,s,t);if(!sel)e.setSelectionRange(s+w.length,s+w.length+4);return}
  if(k==='a'){const url=/^https?:\/\/\S+$/.test(sel);put(e,url?`[teks link](${sel})`:`[${sel||'teks link'}](https://)`,s,t);if(url)e.setSelectionRange(s+1,s+10);else{const q=s+(sel||'teks link').length+11;e.setSelectionRange(q,q)}return}
  if(k==='p')return block(e,'[main | '+(tab==='en'?'Play now, free':'Main sekarang, gratis')+']');
  if(k==='k'){const c=await pick(24,[],'Ketuk kartu sesuai urutan');if(c&&c.length)block(e,`[kartu ${c.join(' ')}]`);return}
  if(k==='g'){btn.disabled=true;say('Mengunggah foto…');try{const u=await photo();if(u)block(e,`![keterangan foto](${u})`);say(u?'✓ Foto masuk. Ganti tulisan “keterangan foto”.':'')}catch(y){say('Gagal: '+y.message,1)}btn.disabled=false}}

 b.oninput=e=>{const f=e.target.dataset.f;if(!f||!x)return;const o=x[f];x[f]=e.target.value;
  if(f==='si'||f==='se'){x[f]=e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g,'-');if(x[f]!==e.target.value)e.target.value=x[f]}
  /* alamat mengikuti judul sampai diubah sendiri atau artikel pernah terbit */
  if((f==='ti'||f==='te')&&!(base.pub&&base['s'+f[1]])&&(!x['s'+f[1]]||x['s'+f[1]]===slugify(o))){x['s'+f[1]]=slugify(x[f]);const i=b.querySelector(`[data-f="s${f[1]}"]`);if(i)i.value=x['s'+f[1]]}
  const s=b.querySelector('[data-s]');if(s)s.textContent=x[tab==='en'?'se':'si'];count();keep()};
 b.onpointerdown=e=>{if(e.target.closest('[data-m]')&&e.pointerType==='mouse')e.preventDefault()};
 b.onmousedown=e=>{if(e.target.closest('[data-m]'))e.preventDefault()};/* kursor tetap di tulisan */
 b.onclick=async e=>{const t=e.target.closest('button');if(!t)return;
  if(t.dataset.t){tab=t.dataset.t;return draw()}if(t.dataset.m)return mark(t.dataset.m,t);
  const k=t.dataset.b,c=t.closest('.dvc'),a=c&&L.find(y=>y.id===+c.dataset.i);if(!k)return;
  if(k==='new'){const l=readL();if(l&&l.x&&!l.x.id&&!sure(t,'Buang tulisan yang belum disimpan?'))return;if(l&&l.x&&!l.x.id)writeL(null);return edit(EMPTY)}
  if(k==='cont')return edit(EMPTY);if(k==='edit')return edit(a);if(k==='read')return edit(a,'pi');
  if(k==='back'){leave();if(inEd())history.back();return}
  if(k==='drop'){if(!sure(t,'Yakin buang?'))return;writeL(null);return list()}
  if(k==='cvk'){const v=await pick(5,/^cards:/.test(x.cover)?B.cards(x.cover):[],'Pilih sampai 5 kartu untuk sampul');if(v){x.cover=v.length?'cards:'+v.join(','):'';keep();draw()}return}
  if(k==='cvg'){t.disabled=true;say('Mengunggah foto…');try{const u=await photo();if(u){x.cover=u;keep();msg='✓ Sampul diganti. Jangan lupa simpan.';draw()}else say('')}catch(y){say('Gagal: '+y.message,1)}t.disabled=false;return}
  if(k==='del'&&!sure(t,'Yakin hapus selamanya?')||k==='off'&&!sure(t,'Yakin? Hilang dari situs')||k==='pub'&&!sure(t,'Yakin terbitkan?')||k==='save1'&&!base.live&&!sure(t,'Yakin terbitkan?'))return;
  t.disabled=true;
  try{
   if(k==='del'||k==='off'){await call(k,{id:a.id});const l=readL();if(k==='del'&&l&&l.x&&l.x.id===a.id)writeL(null);msg=k==='del'?'✓ Dihapus.':'✓ Ditarik. Halamannya hilang dari situs dalam 15 menit sampai 1 jam.';return list()}
   if(k==='pub'){const l=readL();if(l&&l.x&&l.x.id===a.id){edit(a,'id');msg='Ada perubahan yang belum disimpan. Periksa dulu, lalu terbitkan dari sini.';return draw()}await call('save',{...a,live:true});msg='✓ Diterbitkan. Halamannya siap dalam 15 menit sampai 1 jam.';return list()}
   if(k==='save0'||k==='save1'){clearTimeout(tmr);x.si=slugify(x.si||x.ti);x.se=slugify(x.se||x.te);const was=base.live,r=await call('save',{...x,live:k==='save1'});writeL(null);
    if(k==='save1'){msg=was?'✓ Tersimpan. Situs ikut berubah dalam 15 menit sampai 1 jam.':'✓ Diterbitkan. Halamannya siap dalam 15 menit sampai 1 jam.';return toList()}
    edit(L.find(y=>y.id===r.id),tab,'✓ Draf tersimpan. Belum tampil di situs.')}
  }catch(y){if(c)fail(t,y);else{writeL({x,upd:base.upd,t:Date.now()});msg='Gagal: '+(y.message||y);bad=1;draw()}}};
 return load(b,async()=>{await call('list');list()})};
})();
