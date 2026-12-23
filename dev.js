/* Hanafuda Play — halaman Developer: Perlu dicek (#cek), Catatan error (#galat), Pengumuman (#umumkan),
   Cari pemain (#cari), Coba sebagai pemain baru (#pemainbaru), Layar bergetar (#getar). Semua data dari rpc dev_* / announce_admin, yang
   memeriksa shop_admins lagi di server (supabase/migrations/20261223a_menu_developer.sql). */
(function(){
const ON=()=>window.HPO_ON,TH=()=>window.HPO_THEME,$=s=>document.querySelector(s);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const at=t=>t?new Date(t).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'–';
const day=t=>t?new Date(t).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Jakarta'}):'';
const wib=t=>t?new Date(t).toLocaleDateString('sv-SE',{timeZone:'Asia/Jakarta'}):'';
const rp=n=>'Rp'+(+n||0).toLocaleString('id-ID'),N=n=>(+n||0).toLocaleString('id-ID');
const rpc=async(fn,a)=>{const c=await ON().client();const{data,error}=await c.rpc(fn,a||{});if(error)throw new Error(error.message);return data};
const item=id=>{const T=TH();if(id==='*')return'Semua tema';try{if(/^art:/.test(id))return T.artName(id)||id;const t=T.LIST.find(x=>x.id===id);if(t)return T.name(t);const p=(T.PACKS||[]).find&&T.PACKS.find(x=>x.id===id);if(p)return p.n||id}catch(e){}return id};
const css=document.createElement('style');css.textContent=`
.dvc{padding:12px 14px;margin:0 0 10px;border-radius:14px;background:light-dark(#fff,#2a1d1a);border:2px solid light-dark(#1c14101a,#ffffff1a);font-size:14px;overflow-wrap:anywhere}.dvc>b{font-size:15.5px}.dvc small{display:block;opacity:.75;font-size:13px}.dvc .ops{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.dvc .ops button,.dvc .ops a{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:12px;border:2px solid light-dark(#1c141030,#f3e9d840);background:none;color:inherit;font:inherit;font-weight:700;font-size:14px;text-decoration:none}.dvc .ops .pri{background:#b3262b;border-color:#b3262b;color:#fff}.dvc button:disabled{opacity:.5}
.dvc ul{margin:8px 0 0;padding-left:18px}.dvc pre{white-space:pre-wrap;font-size:12px;margin:8px 0 0;opacity:.8}.dvc.dim{opacity:.6}
.dvrow{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid light-dark(#1c141018,#ffffff20);font-size:14px}.dvrow>span:last-child{text-align:right;flex:none;max-width:55%}.dvrow small{display:block;opacity:.7;font-size:12.5px}.dvrow .win{color:light-dark(#1f7a4d,#6fd3a0);font-weight:700}.dvrow .lose{color:light-dark(#b3262b,#ff8a8a);font-weight:700}
.dvp{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;text-align:left;padding:8px 12px;margin:0 0 8px;border-radius:14px;border:2px solid light-dark(#1c14101a,#ffffff1a);background:light-dark(#fff,#2a1d1a);color:inherit;font:inherit}.dvp>div{flex:1}.dvp.on{border-color:#b3262b}.dvgt{display:flex;justify-content:center;gap:48px;padding:44px 0 8px}.dvgt>div{position:relative;width:84px}.dvgt .y{width:150px;align-self:center;padding:12px 0;text-align:center;background:#fbf5e8;color:#b3262b;border:solid #b3262b;border-width:5px 0}.dvgt .y b{display:block;font:800 38px/1.1 serif}.dvgt .y small{color:#1c1410;font-weight:700}.dvgt img{display:block;width:84px;border-radius:8px}.dvgt .k{position:absolute;left:12px;top:-12px;box-shadow:0 2px 6px #0006}.dvp b,.dvp small{display:block}.dvp small{opacity:.7;font-size:13px}
.dvav{flex:none;width:44px;height:44px;border-radius:50%;object-fit:cover;background:#e9b84c;color:#2a1a08;display:grid;place-items:center;font-weight:800;font-size:20px}
.dvf textarea{width:100%;min-height:76px;padding:10px;border-radius:10px;border:2px solid light-dark(#1c141026,#f3e9d826);background:light-dark(#fff,#2a1d1a);color:inherit;font:inherit;margin:4px 0 0}
.anlink .dvn{background:#e5312f;color:#fff;font:800 13px/22px system-ui,sans-serif;min-width:22px;padding:0 6px;border-radius:11px;text-align:center;font-style:normal;margin:0;opacity:1}.anlink .dvn[hidden]{display:none}`;
document.head.appendChild(css);
const load=async(b,fn)=>{b.innerHTML='<p class="small">Memuat…</p>';try{await fn()}catch(e){b.innerHTML=`<p class="small err">Gagal memuat: ${esc(e.message||e)}</p>`}};
/* tombol dua ketuk untuk langkah yang tidak bisa ditarik */
const sure=(b,t)=>{if(b.dataset.sure)return true;b.dataset.sure=1;b.textContent=t;return false};
const fail=(b,e)=>{b.disabled=false;b.textContent='Gagal: '+(e.message||e)};
const av=p=>p.avatar?`<img class="dvav" src="${esc(p.avatar)}" alt="" referrerpolicy="no-referrer">`:`<span class="dvav">${esc(([...String(p.name||'?')][0]||'?').toUpperCase())}</span>`;

/* ---------- angka merah ---------- */
let n=0,tn=0;
function badge(){document.querySelectorAll('[data-dbdg]').forEach(b=>{b.hidden=!n;b.textContent=n>99?'99+':n});if(window.HPO_FRB)HPO_FRB()}
async function count(force){const T=TH();if(!T||!T.isAdmin()||!ON()||!ON().user()){n=0;return badge()}badge();if(!force&&Date.now()-tn<60000)return;tn=Date.now();try{n=(await rpc('dev_inbox')).n||0}catch(e){}badge()}
addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')count()});

/* ---------- 1. Perlu dicek ---------- */
const WHY={error:['Order gagal dibuat','Midtrans menolak saat checkout. Pemain belum membayar.'],undelivered:['Sudah lunas, barang belum masuk','Beri barangnya lewat Dashboard Toko › Beri.'],pending:['Belum lunas lebih dari 1 jam','Bisa jadi batal bayar, atau kabar dari Midtrans terlewat. Cek ulang dulu.']};
function cek(b){return load(b,async()=>{const r=await rpc('dev_inbox',{p_full:true});n=r.n;tn=Date.now();badge();
 b.innerHTML=(r.n?'':'<p>Semua beres. Tidak ada yang perlu dicek 👍</p>')+
 (r.photo?`<div class="dvc"><b>🖼 ${r.photo} foto profil dilaporkan</b><small>Putuskan: aman, hapus, atau blokir upload.</small><div class="ops"><a class="pri" href="#foto">Tinjau foto</a></div></div>`:'')+
 r.chats.map(c=>`<div class="dvc" data-k="chat" data-r="${c.id}"><b>💬 Chat ${esc(c.who)} dilaporkan</b><small>Oleh ${esc(c.by)} · ${at(c.at)}${c.total>1?` · total ${c.total} laporan`:''}</small>${(c.lines||[]).length?`<ul>${c.lines.map(l=>`<li>${esc(typeof l==='string'?l:JSON.stringify(l))}</li>`).join('')}</ul>`:'<small>Tidak ada teks yang tersimpan.</small>'}<div class="ops">${c.pid?`<button data-p="${esc(c.uid)}">Lihat pemain</button>`:''}<button class="pri" data-ok>Sudah dicek</button></div></div>`).join('')+
 r.orders.map(o=>{const w=WHY[o.why];return `<div class="dvc" data-k="order" data-r="${esc(o.id)}"><b>🛒 ${w[0]}</b><small>${esc(item(o.p))} · ${rp(o.rp)} · ${esc(o.who)} · ${at(o.at)}</small><small>${esc(o.id)}</small><small>${w[1]}</small><div class="ops">${o.why==='undelivered'?'<a href="#jualan">Dashboard Toko</a>':o.why==='pending'?'<button data-re>Cek ulang</button>':''}<button data-p="${esc(o.uid)}">Lihat pemain</button><button class="pri" data-ok>Sudah dicek</button></div></div>`}).join('');
 b.onclick=async e=>{const t=e.target.closest('button');if(!t)return;const c=t.closest('.dvc');
  if(t.dataset.p)return open(t.dataset.p);
  t.disabled=true;
  try{if('ok' in t.dataset){await rpc('dev_ack_set',{p_kind:c.dataset.k,p_ref:c.dataset.r});return cek(b)}
   if('re' in t.dataset){t.textContent='Memeriksa…';const y=await ON().shop({action:'recheck',order_id:c.dataset.r});if(y.status!=='pending')return cek(b);t.textContent='Masih belum dibayar'}}
  catch(x){fail(t,x)}}})}

/* ---------- 3. Catatan error ---------- */
let gd=30,gall=false;
function galat(b){return load(b,async()=>{const L=await rpc('dev_errors',{p_days:gd}),S=L.filter(x=>gall||!x.acked),hid=L.length-L.filter(x=>!x.acked).length;
 b.innerHTML=`<div class="jlchips">${[7,30,90].map(d=>`<button data-d="${d}" class="${d===gd?'on':''}">${d} hari</button>`).join('')}${hid?`<button data-all class="${gall?'on':''}">Yang beres (${hid})</button>`:''}</div><p class="small">“Beres” menyembunyikan error sampai muncul lagi.</p>`+
 (S.length?S.map(x=>`<div class="dvc${x.acked?' dim':''}" data-r="${esc(x.ref)}"><b>${esc(x.m)}</b><small>${N(x.n)}× · ${N(x.vis)} perangkat · terakhir ${at(x.last)}${x.mine?' · hanya di perangkatmu':''}${x.back&&!x.acked?' · ⚠ muncul lagi':''}</small>
 <small>📱 ${esc((x.dv||[]).join(', ')||'tidak diketahui')}</small><small>Versi app: ${esc((x.v||[]).join(', ')||'belum tercatat')}${(x.pg||[]).length?` · Halaman: ${esc(x.pg.join(', '))}`:''}</small>${x.src?`<small>Lokasi: ${esc(x.src)}</small>`:''}${x.st?`<details><summary>Rincian kode</summary><pre>${esc(x.st)}</pre></details>`:''}
 <div class="ops"><button data-cp>Salin</button>${x.acked?'':'<button class="pri" data-ok>Beres</button>'}</div></div>`).join(''):'<p>Tidak ada error 👍</p>');
 b.onclick=async e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.d){gd=+t.dataset.d;return galat(b)}if('all' in t.dataset){gall=!gall;return galat(b)}
  const c=t.closest('.dvc'),x=c&&L.find(y=>y.ref===c.dataset.r);if(!x)return;
  if('cp' in t.dataset){const s=[x.m,`${x.n}x, terakhir ${at(x.last)}`,'Perangkat: '+(x.dv||[]).join(', '),'Versi: '+(x.v||[]).join(', '),'Halaman: '+(x.pg||[]).join(', '),'Lokasi: '+(x.src||'-'),x.st||''].join('\n');try{await navigator.clipboard.writeText(s);t.textContent='Tersalin ✓'}catch(y){t.textContent='Gagal menyalin'}return}
  t.disabled=true;try{await rpc('dev_ack_set',{p_kind:'error',p_ref:x.ref});galat(b)}catch(y){fail(t,y)}}})}

/* ---------- 4. Pengumuman ---------- */
const LINK=[['','Tanpa tombol'],['story','Story'],['arena','Seasonal Arena'],['ranked','Ranked'],['hitung','Score Counter'],['toko','Toko'],['koleksi','Koleksi kartu'],['tutorial','Tutorial'],['teman','Teman & chat'],['dukung','Dukung']];
let ed=null;
function umumkan(b){ed=null;return load(b,async()=>umDraw(b,await rpc('announce_admin')))}
function umDraw(b,L,msg,bad){const x=ed||{},now=Date.now(),
 stt=a=>a.now?'🟢 Sedang tampil':!a.live?'Draf / dimatikan':a.u&&new Date(a.u)<now?'Selesai':a.f&&new Date(a.f)>now?'⏳ Terjadwal':'Tertutup pengumuman yang lebih baru';
 b.innerHTML=`<p class="small">Muncul di atas menu pemain, satu pengumuman saja (yang terbaru). Pemain bisa menutupnya.</p>
 <div class="dvf"><label class="pxf">Teks Indonesia<textarea id="umI" maxlength="200" placeholder="Contoh: Ninja dibuka 5 Januari">${esc(x.i||'')}</textarea></label>
 <label class="pxf">Teks Inggris<textarea id="umE" maxlength="200" placeholder="Example: Ninja opens January 5">${esc(x.e||'')}</textarea></label>
 <div class="jlf2"><label>Mulai (kosong = sekarang)<input type="date" id="umF" value="${wib(x.f)}"></label><label>Selesai (kosong = tanpa batas)<input type="date" id="umU" value="${wib(x.u)}"></label></div>
 <div class="jlf2"><label>Tombol menuju<select id="umL">${LINK.map(([v,t])=>`<option value="${v}"${v===(x.l||'')?' selected':''}>${t}</option>`).join('')}</select></label></div>
 <div class="pxbt"><button data-u="live">${x.id&&x.live?'Simpan & tetap tampil':'Tampilkan ke pemain'}</button><button class="alt" data-u="draft">Simpan draf</button>${x.id?'<button class="alt" data-u="new">Batal</button>':''}</div>
 <p class="small${bad?' err':''}" role="status">${esc(msg||(x.id?'Mengubah pengumuman yang dipilih.':'Tanggal memakai WIB. Hari selesai ikut dihitung.'))}</p></div>
 ${L.length?'<h3 class="sub">Daftar</h3>':''}${L.map(a=>`<div class="dvc${a.now?'':' dim'}" data-i="${a.id}"><b>${stt(a)}</b><div>${esc(a.i)}</div><small>EN: ${esc(a.e||'belum diisi')}</small><small>${a.f?day(a.f):'Langsung'} s/d ${a.u?day(a.u):'tanpa batas'}${a.l?` · tombol ke ${esc((LINK.find(y=>y[0]===a.l)||[0,a.l])[1])}`:''}</small><div class="ops"><button data-u="edit">Ubah</button>${a.live?'<button data-u="off">Matikan</button>':''}<button data-u="del">Hapus</button></div></div>`).join('')}`;
 b.onclick=async e=>{const t=e.target.closest('[data-u]');if(!t)return;const k=t.dataset.u,c=t.closest('.dvc'),a=c&&L.find(y=>y.id===+c.dataset.i);
  if(k==='edit'){ed=a;umDraw(b,L);scrollTo(0,0);return}if(k==='new'){ed=null;return umDraw(b,L)}
  if(k==='del'&&!sure(t,'Yakin hapus?')||k==='live'&&!sure(t,'Yakin? Semua pemain melihatnya'))return;
  const f=$('#umF').value,u=$('#umU').value,p=k==='off'||k==='del'?{id:a.id}:{id:x.id||null,i:$('#umI').value,e:$('#umE').value,l:$('#umL').value,f:f?f+'T00:00:00+07:00':null,u:u?u+'T23:59:59+07:00':null,live:k==='live'};
  t.disabled=true;
  try{const r=await rpc('announce_admin',{p_act:k==='off'||k==='del'?k:'save',p});if(!c||ed&&a&&ed.id===a.id)ed=null;if(window.HPO_ANN)HPO_ANN(true);umDraw(b,r,k==='live'?'✓ Tersimpan dan tampil sesuai tanggalnya.':k==='off'?'✓ Dimatikan.':k==='del'?'✓ Dihapus.':'✓ Draf tersimpan, belum tampil.')}
  catch(y){if(!c)ed={...x,...p,live:x.live};umDraw(b,L,y.message||String(y),1)}}}

/* ---------- 5. Cari pemain ---------- */
let who=null,q='';
function open(uid){who=uid;if(location.hash==='#cari')cari($('#dvCari'));else location.hash='cari'}
function cari(b){if(who){const u=who;who=null;return detail(b,u)}
 b.innerHTML=`<form><input class="jlq" type="search" placeholder="Nama, Profil ID, atau email" aria-label="Cari pemain" value="${esc(q)}" autocomplete="off" maxlength="80"><div class="pxbt" style="margin-top:0"><button>Cari</button></div></form><p class="small">Hanya pemain yang login Google. Email harus lengkap.</p><div id="dvL"></div>`;
 const run=()=>{const l=$('#dvL');return load(l,async()=>{const L=await rpc('dev_player_find',{p_q:q});l.innerHTML=(q?'':'<h3 class="sub">Terakhir aktif</h3>')+(L.length?L.map(p=>`<button class="dvp" data-p="${esc(p.uid)}">${av(p)}<div><b>${esc(p.name)}</b><small>ID ${esc(p.pid)} · aktif ${at(p.seen)}</small></div></button>`).join(''):'<p>Tidak ketemu.</p>')})};
 b.onclick=e=>{const t=e.target.closest('[data-p]');if(t)detail(b,t.dataset.p)};
 b.querySelector('form').onsubmit=e=>{e.preventDefault();q=b.querySelector('input').value.trim();run()};return run()}
const RES={win:'Menang',lose:'Kalah',draw:'Seri'},MODE={story:'Story',kaisar:'Istana Kaisar',bebas:'Main bebas',teman:'Lawan teman',ranked:'Ranked',arena:'Arena'},
 RWHY={timeout:'waktu habis',resign:'menyerah',left:'keluar'},OST={paid:'lunas',pending:'belum dibayar',refunded:'dikembalikan',error:'gagal dibuat',expire:'kedaluwarsa',cancel:'batal',deny:'ditolak'},SRC={midtrans:'dibeli',admin:'diberi admin',arena:'hadiah Arena'};
const row=(a,b)=>`<div class="dvrow"><span>${a}</span><span>${b}</span></div>`;
function detail(b,uid){scrollTo(0,0);return load(b,async()=>{const p=await rpc('dev_player',{p_uid:uid});if(!p){b.innerHTML='<p>Pemain ini tidak punya profil (tamu atau sudah dihapus).</p><div class="pxbt"><button class="alt" data-x>← Daftar pemain</button></div>';b.onclick=e=>{if(e.target.closest('[data-x]'))cari(b)};return}
 const s=p.save||{},S=s.story||{},m=S.m||{},K=Array.isArray(S.k)?S.k:[],dj=[...Array(12).keys()].filter(i=>((m[i]||[])[3]||0)>0).length,stars=Object.values(m).flat().reduce((a,x)=>a+(+x||0),0),f=s.stats||{},R=p.rank,A=p.arena,T=(window.ARENA&&ARENA.TIERS)||[],rep=p.reports;
 b.innerHTML=`<div class="dvp">${av(p)}<div><b>${esc(p.name)}</b><small>ID ${esc(p.pid)} · ${p.privacy==='friends'?'profil teman saja':'profil publik'}</small></div></div>
 ${rep.chat||rep.photo||rep.blocked?`<p class="jlwarn">⚑ Dilaporkan: ${rep.chat} chat, ${rep.photo} foto${rep.blocked?' · upload foto diblokir':''}</p>`:''}
 ${row('Bergabung',day(p.joined))}${row('Terakhir aktif',at(p.seen))}${row('Teman',N(p.friends))}${p.bio?row('Bio',esc(p.bio)):''}
 <h3 class="sub">Progres</h3>${row('Tutorial',s.tut?'tamat':'belum')}${row('Story',`${dj}/12 dojo · ${stars} ★`)}${dj>=12?row('Istana Kaisar',`${K.filter(x=>x>0).length}/7 duel`):''}${row('Kartu Ukiyo-e',`${(S.cards||[]).length}/48`)}${row('Main bebas',`${f.w||0} menang · ${f.l||0} kalah · ${f.d||0} seri`)}
 ${row('Ranked',R?`${N(R.rating)} · puncak ${N(R.peak)}<small>${R.w} menang · ${R.l} kalah · ${R.d} seri${R.placement>0?` · sisa ${R.placement} penempatan`:''}</small>`:'belum main')}${row('Arena bulan ini',A?`${esc((T[A.tier]||{}).n||'Tier '+(A.tier+1))}<small>${A.w} menang · ${A.l} kalah</small>`:'belum main')}${row('Tersimpan di akun',at(s.at))}
 <h3 class="sub">Riwayat duel</h3>${p.duels.length?p.duels.map(d=>row(`${esc(MODE[d.k]||d.k)}${d.k==='story'&&d.dojo!=null?` · Dojo ${+d.dojo+1}, lawan ${(+d.mj||0)+1}`:d.k==='kaisar'?` · duel ${(+d.mj||0)+1}`:d.md?' · '+esc(d.md==='emperor2'?'shogun':d.md):''}${d.o||d.bot?`<small>vs ${d.bot?'bot':esc(d.o)}</small>`:''}`,`<span class="${esc(d.r)}">${RES[d.r]||esc(d.r||'?')}</span>${d.d!=null?` (${d.d>0?'+':''}${d.d})`:''}<small>${RWHY[d.why]?RWHY[d.why]+' · ':''}${at(d.at)}</small>`)).join(''):'<p class="small">Belum ada duel tercatat.</p>'}
 <h3 class="sub">Barang & order</h3>${p.owned.map(o=>row(esc(item(o.t)),`${esc(SRC[o.s]||o.s||'')}<small>${day(o.at)}</small>`)).join('')}${p.orders.map(o=>row(`${esc(item(o.p))} · ${rp(o.rp)}<small>${esc(o.id)}</small>`,`${esc(OST[o.st]||o.st)}<small>${at(o.at)}</small>`)).join('')}${p.owned.length||p.orders.length?'':'<p class="small">Tidak ada.</p>'}
 <h3 class="sub">Perangkat & error</h3>${p.dev.map(d=>row(esc([d.md||(d.dev==='hp'?'HP':d.dev==='pc'?'PC':d.dev),d.os,d.br,d.pwa?'app':''].filter(Boolean).join(' · ')),`${d.v?esc(d.v):''}<small>${at(d.at)}</small>`)).join('')||'<p class="small">Belum tercatat.</p>'}${p.errs.map(x=>row('⚠ '+esc(x.m),`${esc(x.v||'')}<small>${at(x.at)}</small>`)).join('')}
 <div class="pxbt"><button class="alt" data-x>← Daftar pemain</button></div>`;
 b.onclick=e=>{if(e.target.closest('[data-x]'))cari(b)}})}

/* ---------- 2. Coba sebagai pemain baru ---------- */
function baru(b){b.innerHTML=`<p>Game dibuka seperti di HP pemain baru. <b>Progres, setelan, dan akunmu tidak disentuh.</b> Selesai? Ketuk <b>Keluar</b> di bawah layar, atau tutup app.</p><p class="small">Login Google, online, Ranked, dan Arena dimatikan selama mencoba. Statistik tidak dicatat.</p>${HPO_SIM.seeds.map(s=>`<button class="dvp" data-s="${s[0]}"><div><b>${s[1]}</b><small>${s[2]}</small></div><span aria-hidden="true">›</span></button>`).join('')}`;
 b.onclick=async e=>{const t=e.target.closest('[data-s]');if(!t)return;t.disabled=true;try{await ON().push()}catch(x){}HPO_SIM.enter(t.dataset.s)}}

/* ---------- 6. Layar bergetar (uji, getar.js) ---------- */
const GT=[['','Mati','Seperti yang dilihat pemain sekarang'],['pachi','Semua pachi','Bergetar setiap kartu dibanting ke pasangannya'],['yaku','Yaku saja','Bergetar lebih kuat saat kartu yang dibanting menjadikan yaku, punyamu atau punya lawan']];
function getar(b){const S=window.HPO_GETAR,m=S.mode();
 b.innerHTML=`<p class="small">Hanya berlaku di akunmu, di perangkat ini, untuk semua duelmu. Pemain lain tidak melihat perubahan.</p>
 ${S.still()?'<p class="jlwarn">HP ini menyalakan “kurangi gerakan”, jadi layar tidak akan bergetar. Matikan dulu di setelan aksesibilitas HP.</p>':''}
 <div role="radiogroup" aria-label="Kapan layar bergetar">${GT.map(g=>`<button class="dvp${g[0]===m?' on':''}" role="radio" aria-checked="${g[0]===m}" data-g="${g[0]}"><div><b>${g[1]}</b><small>${g[2]}</small></div><span aria-hidden="true">${g[0]===m?'✓':''}</span></button>`).join('')}</div>
 <h3 class="sub">Coba di sini</h3><div class="dvgt"><div><img src="cards/1.webp" alt=""><img class="k" src="cards/0.webp" alt=""></div><div class="y"><b>三光</b><small>Sankō · 5 poin</small></div></div>
 <div class="pxbt dvgb"><button data-h="pachi">Banting biasa</button><button data-h="yaku">Banting jadi yaku</button></div>
 <div class="pxbt"><a class="btn pri big" href="#lawan-bot">Coba di duel lawan bot</a></div>`;
 b.onclick=e=>{const g=e.target.closest('[data-g]');if(g){S.set(g.dataset.g);getar(b);b.querySelector('[aria-checked="true"]').focus();return}
  const h=e.target.closest('[data-h]');if(!h)return;const w=h.dataset.h,Y=w==='yaku',D=520,at=D*.9,N=window.HPO_SND,up='translate(0,-34px) scale(1.12)';
  if(!S.still())b.querySelector('.dvgt .k').animate([{transform:'none'},{transform:up,offset:.6},{transform:up,offset:.78,easing:'cubic-bezier(.7,0,1,1)'},{transform:'translate(0,2px) scale(1.04,.93)',offset:.9},{transform:'none'}],D);
  if(N)N.play('pachi',at/1000);if(m==='pachi'||m===w)S.run(b.closest('[data-view]'),m,at);
  const y=b.querySelector('.dvgt .y');clearTimeout(y._t);y.style.visibility=Y?'hidden':'';if(!Y)return;
  y._t=setTimeout(()=>{y.style.visibility='';if(N)N.playYaku(true,5);if(!S.still())y.animate([{opacity:0,transform:'scale(.5) rotate(-4deg)'},{opacity:1,transform:'scale(1.08) rotate(1deg)',offset:.6},{transform:'none'}],320)},1000)}}

const PG={cek:['#dvCek',cek],galat:['#dvGalat',galat],umumkan:['#dvUmum',umumkan],cari:['#dvCari',cari],pemainbaru:['#dvBaru',baru],getar:['#dvGetar',getar]};
function page(v){const[s,fn]=PG[v],b=$(s),T=TH();b.onclick=null;const say=t=>{b.innerHTML=`<p class="small">${t}</p>`};
 if(!T||!ON()||!ON().user())return say('Masuk dengan Google dulu.');
 if(T.isAdmin())return fn(b);say('Memeriksa akses…');T.refresh().catch(()=>{}).then(()=>{if(location.hash==='#'+v)T.isAdmin()?fn(b):say('Halaman ini khusus developer.')})}
window.HPO_DEV={page,count,n:()=>n};
/* halaman dibuka sebelum berkas ini selesai dimuat */
const v0=location.hash.slice(1);if(PG[v0])page(v0);count();
})();
