/* Hanafuda Play — halaman Developer: Perlu dicek (#cek), Catatan error (#galat), Pengumuman (#umumkan),
   Cari pemain (#cari), Reset progres (#resetprogres), Coba sebagai pemain baru (#pemainbaru), Blog (#blogdev, editornya di blogedit.js), Uji bayar QRIS (#ujibayar), Uji bayar dolar (#ujidolar). Semua data dari rpc dev_* / announce_admin, yang
   memeriksa shop_admins lagi di server (supabase/migrations/20261223a_menu_developer.sql). */
(function(){
const ON=()=>window.HPO_ON,TH=()=>window.HPO_THEME,$=s=>document.querySelector(s);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const at=t=>t?new Date(t).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'–';
const day=t=>t?new Date(t).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Jakarta'}):'';
const wib=t=>t?new Date(t).toLocaleDateString('sv-SE',{timeZone:'Asia/Jakarta'}):'';
const rp=n=>'Rp'+(+n||0).toLocaleString('id-ID'),N=n=>(+n||0).toLocaleString('id-ID');
/* order HPP-/HPQ- (Polar) disimpan dalam sen dolar, yang lain rupiah */
const uang=o=>/^HP[PQ]-/.test(o.id)?'$'+((+o.rp||0)/100).toFixed(2):rp(o.rp);
const rpc=async(fn,a)=>{const c=await ON().client();const{data,error}=await c.rpc(fn,a||{});if(error)throw new Error(error.message);return data};
const item=id=>{const T=TH();if(id==='*')return'Semua tema';try{if(/^art:/.test(id))return T.artName(id)||id;const g=T.PETS.find(x=>x.id===id);if(g)return'Pet '+g.n;const t=T.LIST.find(x=>x.id===id);if(t)return T.name(t);const p=(T.PACKS||[]).find&&T.PACKS.find(x=>x.id===id);if(p)return p.n||id}catch(e){}return id};
const css=document.createElement('style');css.textContent=`
.dvc{padding:12px 14px;margin:0 0 10px;border-radius:14px;background:light-dark(#fff,#2a1d1a);border:2px solid light-dark(#1c14101a,#ffffff1a);font-size:14px;overflow-wrap:anywhere}.dvc>b{font-size:15.5px}.dvc small{display:block;opacity:.75;font-size:13px}.dvc .ops{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.dvc .ops button,.dvc .ops a{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:12px;border:2px solid light-dark(#1c141030,#f3e9d840);background:none;color:inherit;font:inherit;font-weight:700;font-size:14px;text-decoration:none}.dvc .ops .pri{background:#b3262b;border-color:#b3262b;color:#fff}.dvc button:disabled{opacity:.5}
.dvc ul{margin:8px 0 0;padding-left:18px}.dvc pre{white-space:pre-wrap;font-size:12px;margin:8px 0 0;opacity:.8}.dvc.dim{opacity:.6}
.dvrow{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid light-dark(#1c141018,#ffffff20);font-size:14px}.dvrow>span:last-child{text-align:right;flex:none;max-width:55%}.dvrow small{display:block;opacity:.7;font-size:12.5px}.dvrow .win{color:light-dark(#1f7a4d,#6fd3a0);font-weight:700}.dvrow .lose{color:light-dark(#b3262b,#ff8a8a);font-weight:700}
.dvp{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;text-align:left;padding:8px 12px;margin:0 0 8px;border-radius:14px;border:2px solid light-dark(#1c14101a,#ffffff1a);background:light-dark(#fff,#2a1d1a);color:inherit;font:inherit}.dvp>div{flex:1}.dvp b,.dvp small{display:block}.dvp small{opacity:.7;font-size:13px}
.dvav{flex:none;width:44px;height:44px;border-radius:50%;object-fit:cover;background:#e9b84c;color:#2a1a08;display:grid;place-items:center;font-weight:800;font-size:20px}
.dvf textarea{width:100%;min-height:76px;padding:10px;border-radius:10px;border:2px solid light-dark(#1c141026,#f3e9d826);background:light-dark(#fff,#2a1d1a);color:inherit;font:inherit;margin:4px 0 0}
.ubs{width:100%;min-height:48px;margin:4px 0 12px;padding:0 10px;border-radius:12px;border:2px solid light-dark(#1c141026,#f3e9d826);background:light-dark(#fff,#2a1d1a);color:inherit;font:inherit}
.dvg .dvn{background:#e5312f;color:#fff;font:800 13px/22px system-ui,sans-serif;min-width:22px;padding:0 6px;border-radius:11px;text-align:center;font-style:normal;margin:0;opacity:1}.dvg .dvn[hidden]{display:none}`;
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
const WHY={error:['Order gagal dibuat','Penyedia pembayaran menolak saat checkout. Pemain belum membayar.'],undelivered:['Sudah lunas, barang belum masuk','Beri barangnya lewat Dashboard Toko › Beri.'],pending:['Belum lunas lebih dari 1 jam','Bisa jadi batal bayar, atau kabar dari penyedia pembayaran terlewat. Cek ulang dulu.']};
function cek(b){return load(b,async()=>{const r=await rpc('dev_inbox',{p_full:true});n=r.n;tn=Date.now();badge();
 b.innerHTML=(r.n?'':'<p>Semua beres. Tidak ada yang perlu dicek 👍</p>')+
 (r.photo?`<div class="dvc"><b>🖼 ${r.photo} foto profil dilaporkan</b><small>Putuskan: aman, hapus, atau blokir upload.</small><div class="ops"><a class="pri" href="#foto">Tinjau foto</a></div></div>`:'')+
 r.chats.map(c=>`<div class="dvc" data-k="chat" data-r="${c.id}"><b>💬 Chat ${esc(c.who)} dilaporkan</b><small>Oleh ${esc(c.by)} · ${at(c.at)}${c.total>1?` · total ${c.total} laporan`:''}</small>${(c.lines||[]).length?`<ul>${c.lines.map(l=>`<li>${esc(typeof l==='string'?l:JSON.stringify(l))}</li>`).join('')}</ul>`:'<small>Tidak ada teks yang tersimpan.</small>'}<div class="ops">${c.pid?`<button data-p="${esc(c.uid)}">Lihat pemain</button>`:''}<button class="pri" data-ok>Sudah dicek</button></div></div>`).join('')+
 r.orders.map(o=>{const w=WHY[o.why];return `<div class="dvc" data-k="order" data-r="${esc(o.id)}"><b>🛒 ${w[0]}</b><small>${esc(item(o.p))} · ${uang(o)} · ${esc(o.who)} · ${at(o.at)}</small><small>${esc(o.id)}</small><small>${w[1]}</small><div class="ops">${o.why==='undelivered'?'<a href="#jualan">Dashboard Toko</a>':o.why==='pending'?'<button data-re>Cek ulang</button>':''}<button data-p="${esc(o.uid)}">Lihat pemain</button><button class="pri" data-ok>Sudah dicek</button></div></div>`}).join('');
 b.onclick=async e=>{const t=e.target.closest('button');if(!t)return;const c=t.closest('.dvc');
  if(t.dataset.p)return open(t.dataset.p);
  t.disabled=true;
  try{if('ok' in t.dataset){await rpc('dev_ack_set',{p_kind:c.dataset.k,p_ref:c.dataset.r});return cek(b)}
   if('re' in t.dataset){t.textContent='Memeriksa…';const y=await ON().shop({action:'recheck',order_id:c.dataset.r});if(y.status!=='pending')return cek(b);t.textContent='Masih belum dibayar'}}
  catch(x){fail(t,x)}}})}

/* ---------- 3. Catatan error ---------- */
let gd=30,gall=false,gext=false;
function galat(b){return load(b,async()=>{const L=await rpc('dev_errors',{p_days:gd}),G=L.filter(x=>!x.ext),E=L.filter(x=>x.ext),P=gext?E:G,S=P.filter(x=>gall||!x.acked),hid=P.filter(x=>x.acked).length;
 b.innerHTML=`<div class="jlchips">${[7,30,90].map(d=>`<button data-d="${d}" class="${d===gd?'on':''}">${d} hari</button>`).join('')}${hid?`<button data-all class="${gall?'on':''}">Yang beres (${hid})</button>`:''}${E.length||gext?`<button data-ext class="${gext?'on':''}">Dari luar game (${E.length})</button>`:''}</div>${gext?'<p class="small">Dari browser atau ekstensi pengunjung, bukan kode game. Tidak dihitung di dashboard.</p>':''}<p class="small">“Beres” menyembunyikan error sampai muncul lagi.</p>`+
 (S.length?S.map(x=>`<div class="dvc${x.acked?' dim':''}" data-r="${esc(x.ref)}"><b>${esc(x.m)}</b><small>${N(x.n)}× · ${N(x.vis)} perangkat · terakhir ${at(x.last)}${x.mine?' · hanya di perangkatmu':''}${x.back&&!x.acked?' · ⚠ muncul lagi':''}</small>
 <small>📱 ${esc((x.dv||[]).join(', ')||'tidak diketahui')}</small><small>Versi app: ${esc((x.v||[]).join(', ')||'belum tercatat')}${(x.pg||[]).length?` · Halaman: ${esc(x.pg.join(', '))}`:''}</small>${x.src?`<small>Lokasi: ${esc(x.src)}</small>`:''}${x.st?`<details><summary>Rincian kode</summary><pre>${esc(x.st)}</pre></details>`:''}
 <div class="ops"><button data-cp>Salin</button>${x.acked?'':'<button class="pri" data-ok>Beres</button>'}</div></div>`).join(''):`<p>Tidak ada error ${gext?'dari luar':'game'} 👍</p>`);
 b.onclick=async e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.d){gd=+t.dataset.d;return galat(b)}if('ext' in t.dataset){gext=!gext;gall=false;return galat(b)}if('all' in t.dataset){gall=!gall;return galat(b)}
  const c=t.closest('.dvc'),x=c&&L.find(y=>y.ref===c.dataset.r);if(!x)return;
  if('cp' in t.dataset){const s=[x.m,`${x.n}x, terakhir ${at(x.last)}`,'Perangkat: '+(x.dv||[]).join(', '),'Versi: '+(x.v||[]).join(', '),'Halaman: '+(x.pg||[]).join(', '),'Lokasi: '+(x.src||'-'),x.st||''].join('\n');try{await navigator.clipboard.writeText(s);t.textContent='Tersalin ✓'}catch(y){t.textContent='Gagal menyalin'}return}
  t.disabled=true;try{await rpc('dev_ack_set',{p_kind:'error',p_ref:x.ref});galat(b)}catch(y){fail(t,y)}}})}

/* ---------- 4. Pengumuman ---------- */
const LINK=[['','Tanpa tombol'],['story','Story'],['tarungpet','Hanafuda Fight (kartu bergambar)'],['arena','Seasonal Arena'],['ranked','Ranked'],['hitung','Score Counter'],['toko','Toko'],['koleksi','Koleksi kartu'],['tutorial','Tutorial'],['teman','Teman & chat'],['dukung','Dukung']];
let ed=null;
function umumkan(b){ed=null;return load(b,async()=>umDraw(b,await rpc('announce_admin')))}
function umDraw(b,L,msg,bad){const x=ed||{},now=Date.now(),
 stt=a=>a.now?'🟢 Sedang tampil':!a.live?'Draf / dimatikan':a.u&&new Date(a.u)<now?'Selesai':a.f&&new Date(a.f)>now?'⏳ Terjadwal':'Tertutup pengumuman yang lebih baru';
 b.innerHTML=`<p class="small">Muncul di atas menu pemain, satu pengumuman saja (yang terbaru). Pemain bisa menutupnya. Baris pertama jadi judul, baris berikutnya jadi isi.</p>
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
 RWHY={timeout:'waktu habis',resign:'menyerah',left:'keluar'},OST={paid:'lunas',pending:'belum dibayar',refunded:'dikembalikan',error:'gagal dibuat',expire:'kedaluwarsa',cancel:'batal',deny:'ditolak'},SRC={midtrans:'dibeli',wijayapay:'dibeli',admin:'diberi admin',arena:'hadiah Arena'};
const row=(a,b)=>`<div class="dvrow"><span>${a}</span><span>${b}</span></div>`;
function detail(b,uid){scrollTo(0,0);return load(b,async()=>{const p=await rpc('dev_player',{p_uid:uid});if(!p){b.innerHTML='<p>Pemain ini tidak punya profil (tamu atau sudah dihapus).</p><div class="pxbt"><button class="alt" data-x>← Daftar pemain</button></div>';b.onclick=e=>{if(e.target.closest('[data-x]'))cari(b)};return}
 const s=p.save||{},S=s.story||{},m=S.m||{},K=Array.isArray(S.k)?S.k:[],dj=[...Array(12).keys()].filter(i=>((m[i]||[])[3]||0)>0).length,stars=Object.values(m).flat().reduce((a,x)=>a+(+x||0),0),f=s.stats||{},R=p.rank,A=p.arena,T=(window.ARENA&&ARENA.TIERS)||[],rep=p.reports;
 b.innerHTML=`<div class="dvp">${av(p)}<div><b>${esc(p.name)}</b><small>ID ${esc(p.pid)} · ${p.privacy==='friends'?'profil teman saja':'profil publik'}</small></div></div>
 ${rep.chat||rep.photo||rep.blocked?`<p class="jlwarn">⚑ Dilaporkan: ${rep.chat} chat, ${rep.photo} foto${rep.blocked?' · upload foto diblokir':''}</p>`:''}
 ${row('Bergabung',day(p.joined))}${row('Terakhir aktif',at(p.seen))}${row('Teman',N(p.friends))}${p.bio?row('Bio',esc(p.bio)):''}
 <h3 class="sub">Progres</h3>${row('Tutorial',s.tut?'tamat':'belum')}${row('Story',`${dj}/12 dojo · ${stars} ★`)}${dj>=12?row('Istana Kaisar',`${K.filter(x=>x>0).length}/7 duel`):''}${row('Kartu Ukiyo-e',`${(S.cards||[]).length}/48`)}${row('Main bebas',`${f.w||0} menang · ${f.l||0} kalah · ${f.d||0} seri`)}
 ${row('Ranked',R?`${N(R.rating)} · puncak ${N(R.peak)}<small>${R.w} menang · ${R.l} kalah · ${R.d} seri${R.placement>0?` · sisa ${R.placement} penempatan`:''}</small>`:'belum main')}${row('Arena bulan ini',A?`${esc((T[A.tier]||{}).n||'Tier '+(A.tier+1))}<small>${A.w} menang · ${A.l} kalah</small>`:'belum main')}${row('Tersimpan di akun',at(s.at))}
 <h3 class="sub">Riwayat duel</h3>${p.duels.length?p.duels.map(d=>row(`${esc(MODE[d.k]||d.k)}${d.k==='story'&&d.dojo!=null?` · Dojo ${+d.dojo+1}, lawan ${(+d.mj||0)+1}`:d.k==='kaisar'?` · duel ${(+d.mj||0)+1}`:d.md?' · '+esc(d.md==='emperor2'?'shogun':d.md):''}${d.o||d.bot?`<small>vs ${d.bot?'bot':esc(d.o)}</small>`:''}`,`<span class="${esc(d.r)}">${RES[d.r]||esc(d.r||'?')}</span>${d.d!=null?` (${d.d>0?'+':''}${d.d})`:''}<small>${RWHY[d.why]?RWHY[d.why]+' · ':''}${at(d.at)}</small>`)).join(''):'<p class="small">Belum ada duel tercatat.</p>'}
 <h3 class="sub">Barang & order</h3>${p.owned.map(o=>row(esc(item(o.t)),`${esc(SRC[o.s]||o.s||'')}<small>${day(o.at)}</small>`)).join('')}${p.orders.map(o=>row(`${esc(item(o.p))} · ${uang(o)}<small>${esc(o.id)}</small>`,`${esc(OST[o.st]||o.st)}<small>${at(o.at)}</small>`)).join('')}${p.owned.length||p.orders.length?'':'<p class="small">Tidak ada.</p>'}
 <h3 class="sub">Perangkat & error</h3>${p.dev.map(d=>row(esc([d.md||(d.dev==='hp'?'HP':d.dev==='pc'?'PC':d.dev),d.os,d.br,d.pwa?'app':''].filter(Boolean).join(' · ')),`${d.v?esc(d.v):''}<small>${at(d.at)}</small>`)).join('')||'<p class="small">Belum tercatat.</p>'}${p.errs.map(x=>row('⚠ '+esc(x.m),`${esc(x.v||'')}<small>${at(x.at)}</small>`)).join('')}
 <div class="pxbt"><button class="alt" data-x>← Daftar pemain</button></div>`;
 b.onclick=e=>{if(e.target.closest('[data-x]'))cari(b)}})}

/* ---------- 2. Coba sebagai pemain baru ---------- */
function baru(b){b.innerHTML=`<p>Game dibuka seperti di HP pemain baru. <b>Progres, setelan, dan akunmu tidak disentuh.</b> Selesai? Ketuk <b>Keluar</b> di bawah layar, atau tutup app.</p><p class="small">Login Google, online, Ranked, dan Arena dimatikan selama mencoba. Statistik tidak dicatat.</p>${HPO_SIM.seeds.map(s=>`<button class="dvp" data-s="${s[0]}"><div><b>${s[1]}</b><small>${s[2]}</small></div><span aria-hidden="true">›</span></button>`).join('')}`;
 b.onclick=async e=>{const t=e.target.closest('[data-s]');if(!t)return;t.disabled=true;try{await ON().push()}catch(x){}HPO_SIM.enter(t.dataset.s)}}

/* ---------- Reset progres (akun sendiri; 20261228e_reset_progres.sql) ----------
   Setiap reset dicadangkan dulu di server (dev_backup). keys = isi cloud save; tanpa keys = tabel di server. */
const TIER=t=>((window.ARENA&&ARENA.TIERS[t])||{n:'Kasu'}).n,ARM={ninja:'Ninja',samurai:'Samurai',emperor2:'Shogun',emperor:'Emperor',matsuri:'Matsuri'};
const arS=L=>L&&L.length?L.map(a=>`${ARM[a.mode]||a.mode}: ${TIER(a.tier)}, ${a.wins} menang ${a.losses} kalah`).join(' · '):'';
const sum=o=>Object.values(o||{}).reduce((a,x)=>a+(+x||0),0);
const RK=[
 ['story','📖','Story & Istana Kaisar',['kk-story','kk-prog','hpo-back'],'Dojo, kartu Ukiyo-e, dan motif belakang mulai dari nol',d=>{const s=d['kk-story'];if(!s)return'';const n=Object.values(s.m||{}).filter(x=>x[3]>0).length,k=(s.k||[]).filter(x=>x>0).length;return `${n}/12 dojo · ${new Set(s.cards||[]).size}/48 kartu · Istana ${k}/7`}],
 ['ranked','🏅','Ranked',null,'Rating kembali ke 1000 dan 5 laga penempatan diulang',d=>d?`Rating ${d.rating} · ${d.wins} menang ${d.losses} kalah`:''],
 ['arena','🏟️','Seasonal Arena',null,'Tangga musim bulan ini kembali ke Kasu',arS],
 ['uji','⚔️','Arena uji',null,'Semua tangga uji developer kembali ke Kasu',arS],
 ['tutorial','🎓','Tutorial',['hpo-tut','hpo-tut-skip'],'Dianggap belum pernah tamat. Ajakan di menu muncul lagi kalau Story juga kosong',d=>d['hpo-tut']?'Sudah tamat':''],
 ['stats','📈','Statistik & yaku',['kk-stats','kk-yaku'],'Hitungan menang, kalah, dan yaku',d=>{const s=d['kk-stats'];return s||d['kk-yaku']?`${(s||{}).w||0} menang ${(s||{}).l||0} kalah · ${sum(d['kk-yaku'])} yaku`:''}],
 ['teman','🤝','Rekor lawan teman',['hpo-h2h'],'Angka menang – kalah di daftar teman',d=>{const n=Object.keys(d['hpo-h2h']||{}).length;return n?`${n} teman`:''}]];
const lsGet=ks=>{const o={};ks.forEach(k=>{try{const v=JSON.parse(localStorage.getItem(k));if(v!=null)o[k]=v}catch(e){}});return o};
/* ambil dulu progres terbaru dari cloud, supaya cadangannya lengkap */
const fresh=async()=>{await ON().pull();const s=ON().sync();if(s.state==='err')throw new Error(s.err||'cloud save tidak terbaca')};
function resetp(b,msg){return load(b,async()=>{await fresh();const R=await rpc('dev_resets').catch(e=>{throw/dev_resets/.test(e.message)?new Error('SQL Reset progres belum dijalankan di Supabase.'):e}),now=k=>k[3]?lsGet(k[3]):R[k[0]],K=id=>RK.find(k=>k[0]===id);
 b.innerHTML=`<p>Hanya untuk <b>akunmu sendiri</b>. Skin dan tema tidak ikut terhapus. Setiap reset dicadangkan dulu dan bisa dikembalikan.</p>${msg?`<p role="status"><b>${esc(msg)}</b></p>`:''}`+
 RK.map(k=>{const t=k[5](now(k));return `<div class="dvc"><b>${k[1]} ${k[2]}</b><small>${k[4]}</small><small><b>Sekarang:</b> ${esc(t||'kosong')}</small><div class="ops"><button data-r="${k[0]}"${t?'':' disabled'}>Reset</button></div></div>`}).join('')+
 (R.backups.length?`<h3 class="sub">Cadangan</h3>${R.backups.map(c=>{const k=K(c.kind);return `<div class="dvc"><b>${k[1]} ${k[2]}</b><small>${at(c.at)} · ${esc(k[5](c.data)||'kosong')}</small><div class="ops"><button data-c="${c.id}">Kembalikan</button></div></div>`}).join('')}`:'');
 b.onclick=async e=>{const t=e.target.closest('button');if(!t||t.disabled)return;const c=t.dataset.c&&R.backups.find(x=>x.id===+t.dataset.c),k=K(c?c.kind:t.dataset.r);if(!k)return;
  if(!sure(t,c?`Yakin? ${k[2]} sekarang akan diganti`:`Yakin reset ${k[2]}?`))return;b.querySelectorAll('button').forEach(x=>x.disabled=true);t.textContent='Memproses…';
  try{if(k[3])await fresh();const d=k[3]?lsGet(k[3]):null;
   if(c)await rpc('dev_restore',{p_id:c.id,p_data:d});else await rpc('dev_reset',{p_kind:k[0],p_data:d});
   if(k[3])await ON().reset(k[3],c?c.data:null);
   await resetp(b,c?`${k[2]} dikembalikan.`:`${k[2]} sudah direset.`);scrollTo(0,0)}
  catch(x){b.querySelectorAll('button').forEach(y=>y.disabled=false);delete t.dataset.sure;fail(t,x)}}})}

/* ---------- 7. Blog ---------- */
const js=u=>new Promise((r,x)=>{const s=document.createElement('script');s.src=u;s.onload=r;s.onerror=()=>{s.remove();x(new Error('editor tidak termuat, cek koneksi'))};document.head.appendChild(s)});
function blog(b){return load(b,async()=>{if(!window.HPO_BLOG)await js('blogmd.js');if(!window.HPO_BLOGED)await js('blogedit.js');await HPO_BLOGED(b,{rpc,sure,fail,load,at})})}

/* ---------- 6. Tutorial baru (tutor3.js) ---------- */
const T3URL='https://hanafudaplay.com/#latihan';
function tutorbaru(b){b.innerHTML=`<p><b>Tutorial 2 ronde:</b> ronde 1 menyamakan bunga, ronde 2 tutorial lama yang diperbaiki. Sudah dipakai semua pemain. Lewat tombol dan link di bawah, progres dan koleksi tidak berubah dan hadiahnya tidak muncul.</p><div class="dvc"><div class="ops" style="margin-top:0"><a class="pri" href="#latihan">▶ Coba sekarang</a><button data-cp>Salin link untuk teman</button></div><small style="margin-top:8px">${T3URL}</small><small>Siapa pun yang punya link ini bisa mencoba, tanpa login. Link ini tidak ada di menu.</small></div><h3 class="sub">Versi 5 ronde (tidak dipakai)</h3><div class="dvc"><div class="ops" style="margin-top:0"><a href="#latihan5">▶ Buka versi 5 ronde</a></div></div><h3 class="sub">Versi 5 ronde: berhenti di mana? (30 hari)</h3><div data-st></div>`;
 b.onclick=async e=>{const t=e.target.closest('[data-cp]');if(!t)return;try{await navigator.clipboard.writeText(T3URL);t.textContent='Tersalin ✓'}catch(x){t.textContent='Gagal, salin link di bawah'}};
 const s=b.querySelector('[data-st]');return load(s,async()=>{const r=await rpc('dev_tut3',{p_days:30}),W=['Ambil kartu','Buat yaku','Stop','Koi-Koi','Main sendiri'];
  s.innerHTML=r.n?`<p><b>${N(r.done)} dari ${N(r.n)}</b> pemain sampai layar akhir.</p>`+r.r.map(x=>`<div class="dvrow"><span><b>Ronde ${x.r}</b> · ${W[x.r-1]}<small>${N(x.in)} masuk · ${N(x.ok)} tamat · ${N(x.skip)} lewati · ${N(x.help)} dibantu</small></span><span class="${x.stop?'lose':''}">${N(x.stop)} berhenti</span></div>`).join(''):'<p>Belum ada yang mencoba. Akunmu sendiri tidak dihitung.</p>'})}

/* ---------- uji bayar QRIS (WijayaPay Sandbox) ---------- */
function ujibayar(b){const T=TH(),o=(id,n)=>`<option value="${esc(id)}">${esc(n)}</option>`,sell=T.ARTS.filter(a=>!a.reward);
 b.innerHTML=`<p>QR muncul di sini, bukan di halaman lain. Pemain belum bisa memakai ini. <b>QR berlabel MODE UJI = bukan uang asli. QR tanpa label = uang asli.</b></p>
<label class="small" for="ubP">Barang</label><select id="ubP" class="ubs">${T.PETS.map(p=>o(p.id,'Pet '+p.n)).join('')}${sell.map(a=>o(a.id,'Skin '+T.artName(a.id))).join('')}${T.PACKS.map(p=>o(p.id,p.n)).join('')}${T.LIST.filter(t=>!T.FREE.includes(t.id)&&t.id!==T.STORY_THEME).map(t=>o(t.id,'Tema '+T.name(t))).join('')}</select>
<div class="dvc"><div class="ops" style="margin:0"><button class="pri" data-go>Beli dengan QRIS</button></div></div>
<h3 class="sub">Cara bayar QR berlabel MODE UJI</h3><ol><li>Ketuk Beli, lalu <b>Salin ID transaksi</b>.</li><li>Buka dashboard WijayaPay dalam mode <b>Sandbox</b> → <b>Payment Simulator</b>. Tempel ID, lalu ketuk Bayar.</li><li>Kembali ke sini. Animasi hadiah muncul dalam beberapa detik.</li></ol>
<p class="small">Order uji ada di <a href="#jualan">Dashboard Toko</a> › Order, kalau order akunmu ikut ditampilkan. Berawalan HPT- = uji, HPW- = uang asli.</p>`;
 b.onclick=e=>{if(e.target.closest('[data-go]'))window.HPO_PAY.open($('#ubP').value,{onPaid:p=>{T.refresh().catch(()=>{});if(typeof payReward==='function'&&window.HPO_REWARD){HPO_PAY.close();payReward(p,T.LIST.find(x=>x.id===p.theme),T.PACKS.find(x=>x.id===p.theme))}}})}}

/* ---------- uji bayar dolar (Polar): Sandbox, atau akun asli dengan diskon 100% ---------- */
const USD=[['pack:ka2-isc','Paket Ino-Shika-Chō · $8'],['pack:ka1-goko','Paket Gokō · $12'],['pack:ka2-tane','Paket Tane · $19'],['pet:naga','Pet Ryūsei · $6'],['pet:homura','Pet Homura · $6'],['pet:mikazuki','Pet Mikazuki · $6'],['pet:kaede','Pet Kaede · $6'],['pet:chitose','Pet Chitose · $6'],['pet:shigure','Pet Shigure · $6'],['pet:shion','Pet Shion · $6'],['pet:koki','Pet Kōki · $6'],['pet:mamori','Pet Mamori · $6']];
let dRun=0;
function ujidolar(b){const T=TH(),P=window.HPO_PAY,open=T.usdOpen();
 b.innerHTML=`<p>Untuk pembeli di luar Indonesia. Kamu dibawa ke halaman bayar Polar, lalu kembali ke sini.</p>
<div class="dvc" data-st role="status" hidden></div>
<label class="small" for="udP">Barang</label><select id="udP" class="ubs">${USD.map(([i,n])=>`<option value="${i}">${n}</option>`).join('')}</select>
<div class="dvc"><b>1. Kartu uji (Polar Sandbox)</b><small>Email bebas, kartu <b>4242 4242 4242 4242</b>, <b>12/30</b>, CVC <b>123</b>. Negara United States, New York, kode pos <b>10001</b>. Order berawalan HPQ-.</small><div class="ops"><button class="pri" data-go="test">Bayar dengan kartu uji</button></div></div>
<div class="dvc"><b>2. Uji gratis di akun Polar asli</b><small>Diskon 100%, total harus <b>$0</b>. Jangan isi kartu, jangan lanjut kalau totalnya bukan $0. Order berawalan HPP-. ${open?'Token akun asli sudah terpasang.':'Perlu POLAR_TOKEN di Supabase.'}</small><div class="ops"><button data-go="free">Uji gratis $0</button></div></div>
<p class="small">Dolar di Toko terbuka untuk pemain kalau secret <b>POLAR_OPEN</b> = on. Jangan pernah membeli dengan kartu aslimu sendiri di akun asli: Polar bisa memblokir akun.</p>`;
 const st=b.querySelector('[data-st]'),say=(h,re)=>{st.hidden=false;st.innerHTML=h+(re?'<div class="ops"><button data-re>Periksa lagi</button><button data-no>Lupakan order ini</button></div>':'')};
 const watch=async()=>{const id=P.last(),me=++dRun;if(!id)return;say(`Memeriksa order <b>${esc(id)}</b>…`);
  for(let i=0;i<10;i++){let r;try{r=await P.polar({action:'confirm',order_id:id})}catch(e){r={}}
   if(me!==dRun||location.hash!=='#ujidolar')return;
   if(r.status==='paid'){P.keep();say(`✓ Order <b>${esc(id)}</b> lunas. Barang sudah terbuka.`);await T.refresh().catch(()=>{});if(typeof payReward==='function')payReward(r,null,T.PACKS.find(x=>x.id===r.theme));return}
   if(r.status&&r.status!=='pending'){P.keep();const w={refunded:'sudah dikembalikan uangnya',expire:'kedaluwarsa, tidak ada tagihan',failure:'gagal, tidak ada tagihan',amount_mismatch:'dibayar dengan jumlah yang berbeda, barang tidak dibuka',error:'gagal dibuat, tidak ada tagihan',unknown:'tidak ditemukan di akun ini'}[r.status]||r.status;say(`Order <b>${esc(id)}</b> ${esc(w)}.`);return}
   if(i<9)await new Promise(z=>setTimeout(z,3000))}
  if(me===dRun)say(`Order <b>${esc(id)}</b> belum dibayar, atau belum terkonfirmasi.`,true)};
 b.onclick=async e=>{if(e.target.closest('[data-re]'))return watch();if(e.target.closest('[data-no]')){P.keep();st.hidden=true;return}
  const g=e.target.closest('[data-go]');if(!g||g.disabled)return;const m=g.dataset.go,t=g.textContent;dRun++;st.hidden=true;g.disabled=true;g.textContent='Membuka halaman bayar…';
  try{await P.dollar($('#udP').value,m)}catch(x){g.disabled=false;g.textContent=t;say('Belum bisa membayar: '+esc(x.message==='not_configured'?`token Polar belum dipasang di Supabase (${m==='test'?'POLAR_SANDBOX_TOKEN':'POLAR_TOKEN'}).`:x.detail||P.dollarErr(x)))}};
 watch()}
/* tombol Kembali di browser bisa menampilkan halaman lama dari memori: gambar ulang supaya tombol dan status benar */
addEventListener('pageshow',e=>{if(e.persisted&&location.hash==='#ujidolar')page('ujidolar')});

const PG={resetprogres:['#dvReset',resetp],ujibayar:['#dvBayar',ujibayar],ujidolar:['#dvDolar',ujidolar],tutorbaru:['#dvTut',tutorbaru],cek:['#dvCek',cek],galat:['#dvGalat',galat],umumkan:['#dvUmum',umumkan],cari:['#dvCari',cari],pemainbaru:['#dvBaru',baru],blogdev:['#dvBlog',blog]};
function page(v){const[s,fn]=PG[v],b=$(s),T=TH();b.onclick=null;const say=t=>{b.innerHTML=`<p class="small">${t}</p>`};
 if(!T||!ON()||!ON().user())return say('Masuk dengan Google dulu.');
 if(T.isAdmin())return fn(b);say('Memeriksa akses…');T.refresh().catch(()=>{}).then(()=>{if(location.hash==='#'+v)T.isAdmin()?fn(b):say('Halaman ini khusus developer.')})}
window.HPO_DEV={page,count,n:()=>n};
/* halaman dibuka sebelum berkas ini selesai dimuat */
const v0=location.hash.slice(1);if(PG[v0])page(v0);count();
})();
