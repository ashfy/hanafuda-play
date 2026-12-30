/* Hanafuda Play — bayar QRIS (WijayaPay) tanpa pindah halaman: HPO_PAY.open(idProduk,{onPaid}).
   Harga, tagihan, dan status selalu dari server (edge function shop: checkout gw:'wijaya', confirm).
   Dipakai tombol Beli (thBuy) dan Developer → Uji bayar QRIS. Dolar lewat Polar: HPO_PAY.dollar. Server menjawab 'soon' ke pemain sebelum jam buka (WP_OPEN di shop). */
(function(){
const EN=()=>!!(window.HPO_I18N&&HPO_I18N.get()==='en'),L=(i,e)=>EN()?e:i;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const rp=n=>'Rp'+(+n||0).toLocaleString('id-ID'),shop=b=>HPO_ON.shop(b);
const css=document.createElement('style');css.textContent=`
.bq[hidden]{display:none}.bq{position:fixed;inset:0;z-index:60;background:#000a;display:flex;align-items:flex-end;justify-content:center}
.bqb{position:relative;box-sizing:border-box;width:min(440px,100%);max-height:96dvh;overflow:auto;background:#fbf5e8;color:#1c1410;border-radius:20px 20px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));text-align:center;font-size:15px}
@media(min-width:700px){.bq{align-items:center}.bqb{border-radius:20px}}
.bqb h3{margin:0 44px 2px;font-size:19px}.bqb p{margin:8px 0}.bqb .bqx{position:absolute;top:8px;right:8px;width:44px;height:44px;border:0;background:none;color:inherit;font-size:26px;line-height:1}
.bqb .rp{font-size:28px;font-weight:800;margin:2px 0 8px}.bqb .qr{display:block;width:min(270px,72vw);height:auto;margin:0 auto;background:#fff;border-radius:12px;image-rendering:pixelated}
.bqb .uji{display:inline-block;background:#e9b84a;border-radius:8px;padding:2px 10px;font-weight:800;font-size:13px}
.bqb button.b{display:block;width:100%;min-height:48px;margin:8px 0 0;border-radius:12px;border:2px solid #b3262b;background:#b3262b;color:#fff;font:inherit;font-weight:700}.bqb button.alt{background:none;color:#b3262b}.bqb button:disabled{opacity:.55}
.bqb ol{text-align:left;margin:10px 0;padding-left:22px}.bqb li{margin:3px 0}.bqb .st{font-weight:700}.bqb small{opacity:.75}.bqb .big{font-size:46px;margin:10px 0 0}`;
document.head.appendChild(css);
let lib;const qrLib=()=>lib||(lib=new Promise((ok,no)=>{if(window.qrcode)return ok();const s=document.createElement('script');s.src='qr.js';s.onload=ok;s.onerror=()=>{lib=null;s.remove();no(new Error('qr'))};document.head.appendChild(s)}));
/* QR digambar sendiri: tidak lewat situs gambar luar, dan bisa disimpan sebagai gambar */
function draw(cv,text){const q=window.qrcode(0,'M');q.addData(text,'Byte');q.make();const n=q.getModuleCount(),s=8,m=4,c=cv.getContext('2d');cv.width=cv.height=(n+m*2)*s;
 c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);c.fillStyle='#000';for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))c.fillRect((k+m)*s,(r+m)*s,s,s)}
let run=0,el;
function box(){if(!el){el=document.createElement('div');el.className='bq';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('translate','no');document.body.appendChild(el)}el.hidden=false;return el}
function view(h){box().innerHTML=`<div class="bqb"><button class="bqx" data-x aria-label="${L('Tutup','Close')}">×</button>${h}</div>`}
function close(){run++;if(el)el.hidden=true}
const ERR={owned:['Sudah milikmu.','You already own this.'],login:['Masuk dengan Google dulu.','Sign in with Google first.'],hidden:['Barang ini sedang tidak dijual.','This item is not on sale right now.'],soon:['Pembelian sedang ditutup sebentar. Kami sedang memasang pembayaran QRIS. Coba lagi nanti, ya.','Purchases are closed for a moment while we set up QRIS payments. Please try again later.'],locked:['Masih terkunci. Kalahkan dulu lawannya di Story, lalu buka Profil sekali supaya progresmu tersimpan di akun.','Still locked. Beat its owner in Story first, then open Profile once so your progress is saved to your account.'],many:['Terlalu banyak QR yang belum dibayar. Coba lagi satu jam lagi.','Too many unpaid QR codes. Please try again in an hour.']};
async function open(theme,o={}){const me=++run;let bill;
 view(`<p style="padding:40px 0">${L('Menyiapkan QR…','Preparing the QR…')}</p>`);el.onclick=e=>{if(e.target.closest('[data-x]'))close()};
 try{[bill]=await Promise.all([shop({action:'checkout',gw:'wijaya',theme,cur:'idr'}),qrLib()]);if(!bill.qr)throw new Error('gateway')}
 catch(e){if(me!==run)return;const m=ERR[e.message];view(`<h3>${L('Belum bisa membayar','Payment unavailable')}</h3><p>${m?L(...m):L('QR gagal dibuat. Belum ada tagihan yang masuk. Coba lagi sebentar lagi.','The QR could not be made. You have not been charged. Please try again shortly.')}</p>${m?`<button class="b" data-x>${L('Tutup','Close')}</button>`:`<button class="b" data-re>${L('Coba lagi','Try again')}</button>`}`);
  el.onclick=e=>{if(e.target.closest('[data-re]'))open(theme,o);else if(e.target.closest('[data-x]'))close()};return}
 if(me!==run)return;if(o.name)bill.name=o.name;
 const end=Date.parse(bill.expired.replace(' ','T')+'+07:00')||Date.now()+36e5;
 view(`<h3>${esc(bill.name)}</h3>${bill.test?`<span class="uji">${L('MODE UJI · bukan uang asli','TEST MODE · no real money')}</span>`:''}<div class="rp">${rp(bill.total)}</div>
<canvas class="qr" role="img" aria-label="QRIS"></canvas>
<p class="st" data-st aria-live="polite">${L('Menunggu pembayaran…','Waiting for payment…')} <span data-t></span></p>
<ol><li>${L('Buka aplikasi bank atau e-wallet, pilih <b>QRIS</b>.','Open your bank or e-wallet app and choose <b>QRIS</b>.')}</li><li>${L('Scan QR ini. Bayar dari HP yang sama? Simpan QR, lalu pilih dari galeri di aplikasi bayar.','Scan this QR. Paying on this same phone? Save the QR, then pick it from your gallery in the payment app.')}</li><li>${L('Barang terbuka otomatis setelah lunas.','Your item unlocks automatically once paid.')}</li></ol>
<button class="b" data-save>${L('Simpan QR','Save QR')}</button><button class="b alt" data-chk>${L('Saya sudah bayar','I have paid')}</button>
${bill.test?`<button class="b alt" data-cp="${esc(bill.trx)}">Salin ID transaksi (untuk Simulator)</button>`:''}<p><small>${esc(bill.trx)}</small></p>`);
 const cv=el.querySelector('canvas'),st=el.querySelector('[data-st]');draw(cv,bill.qr);
 if(o.onBill)o.onBill(bill);
 let over=false;
 const done=(s,t)=>{over=true;if(s==='paid'){view(`<div class="big">✓</div><h3>${L('Pembayaran berhasil!','Payment complete!')}</h3><p>${esc(bill.name)} ${L('sudah terbuka di akunmu.','is now unlocked on your account.')}</p><button class="b" data-x>${L('Selesai','Done')}</button>`);if(o.onPaid)o.onPaid({order_id:bill.order_id,theme:t||theme})}
  else if(s==='amount_mismatch')view(`<h3>${L('Jumlah tidak cocok','Amount mismatch')}</h3><p>${L('Pembayaran masuk, tapi jumlahnya berbeda. Hubungi kami dan sebutkan','A payment arrived, but the amount differs. Contact us and mention')} <b>${esc(bill.order_id)}</b>.</p>`);
  else view(`<h3>${L('QR kedaluwarsa','QR expired')}</h3><p>${L('Jangan bayar QR yang lama. Buat QR baru.','Do not pay the old QR. Make a new one.')}</p><button class="b" data-re>${L('Buat QR baru','New QR')}</button>`)};
 /* soft = baca database saja (webhook yang mengisinya); pemeriksaan penuh ke WijayaPay lebih jarang */
 const check=async soft=>{try{const r=await shop({action:'confirm',order_id:bill.order_id,soft}),x=(r.orders||[])[0];if(me!==run||over||!x)return;if(x.status!=='pending')done(x.status,x.theme)}catch(e){}};
 el.onclick=async e=>{const q=s=>e.target.closest(s);
  if(q('[data-x]'))return close();if(q('[data-re]'))return open(theme,o);
  const c=q('[data-cp]');if(c){try{await navigator.clipboard.writeText(c.dataset.cp);c.textContent='Tersalin ✓'}catch(x){c.textContent=c.dataset.cp}return}
  const k=q('[data-chk]');if(k){k.disabled=true;k.textContent=L('Memeriksa…','Checking…');await check(false);if(me===run&&!over){k.textContent=L('Belum masuk. Periksa lagi','Not received yet. Check again');setTimeout(()=>{k.disabled=false},4000)}return}
  if(q('[data-save]'))cv.toBlob(async b=>{const f=new File([b],`QRIS-${bill.order_id}.png`,{type:'image/png'});
   if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return}catch(x){if(x.name==='AbortError')return}}
   const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)})};
 const tick=setInterval(()=>{if(me!==run||over)return clearInterval(tick);const s=Math.max(0,Math.round((end-Date.now())/1000)),t=el.querySelector('[data-t]');if(t)t.textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
  if(!s){clearInterval(tick);check(false).then(()=>{if(me===run&&!over)done('expire')})}},1000);
 for(let i=1;me===run&&!over;i++){await new Promise(z=>setTimeout(z,3000));if(me!==run||over)break;if(document.visibilityState==='visible')await check(i%6!==0)}}
/* dolar (Polar): halaman bayar milik Polar, jadi pembeli pindah halaman lalu kembali ke Toko. Order terakhir diingat di
   perangkat ini (2 jam) supaya hasilnya bisa diperiksa saat kembali; kalau tidak kembali, webhook tetap membuka barangnya. */
const DK='hpo-dolar',keep=id=>{try{id?localStorage.setItem(DK,JSON.stringify({id,t:Date.now()})):localStorage.removeItem(DK)}catch(e){}};
const last=()=>{try{const v=JSON.parse(localStorage.getItem(DK));return v&&Date.now()-v.t<72e5?v.id:null}catch(e){return null}};
async function polar(body){const c=await HPO_ON.client();const{data,error}=await c.functions.invoke('polar',{body});if(error)throw new Error('server');if(data.error){const e=new Error(data.error);e.detail=data.detail;throw e}return data}
async function dollar(theme,mode){const r=await polar({action:'checkout',theme,mode});keep(r.order_id);location.href=r.url;return r}
const DERR={owned:ERR.owned,login:ERR.login,hidden:ERR.hidden,locked:ERR.locked,soon:['Pembayaran dalam dolar belum dibuka.','Payments in dollars are not open yet.'],many:['Terlalu banyak pembayaran yang belum selesai. Coba lagi satu jam lagi.','Too many unfinished payments. Please try again in an hour.']};
const dollarErr=e=>{const m=DERR[e.message];return m?L(...m):L('Halaman bayar gagal dibuka. Belum ada tagihan yang masuk. Coba lagi sebentar lagi.','The payment page could not be opened. You have not been charged. Please try again shortly.')};
window.HPO_PAY={open,close,polar,dollar,dollarErr,last,keep};
})();
