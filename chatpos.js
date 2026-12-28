/* Developer → Tombol chat (#tombolchat): meja uji lawan bot untuk membandingkan posisi tombol chat duel.
   Dimuat hanya oleh game.html#bebaschat. Duel online sungguhan tidak memakai berkas ini. */
(function(){
const P=[['a','Kanan, di bawah namamu (sekarang)'],['b','Kiri, di bawah namamu'],['c','Pojok kanan bawah (posisi lama)'],['d','Pojok kiri bawah'],['e','Kanan atas, di samping kartu lawan']];
const KEY='hpo-ujichat',B=document.body,$=s=>document.querySelector(s);
const css=document.createElement('style');css.textContent=`
.cpt #where,.cpt #rd{display:none}
#cpBar{flex:1;display:flex;gap:4px;min-width:0}#cpBar button{flex:1 1 0;min-width:0;max-width:44px;height:40px;padding:0;border-radius:10px;border:1px solid #fff3;background:#0003;color:#fff;font:800 16px system-ui}
#cpBar button.on{background:#ffd66b;border-color:#ffd66b;color:#1c1410}
.cpt #game{position:relative}
.cpt .cp-b .chatb{right:auto;left:calc(14px + env(safe-area-inset-left))}.cpt .cp-b .chath{right:auto;left:calc(54px + env(safe-area-inset-left))}
.cpt .chatd.cp-c .chatb,.cpt .chatd.cp-c .chath,.cpt .chatd.cp-d .chatb,.cpt .chatd.cp-d .chath{position:fixed;z-index:9;top:auto;bottom:calc(12px + env(safe-area-inset-bottom));width:40px;height:40px}
body.cpt.kb .chatd.cp-c .chatb,body.cpt.kb .chatd.cp-c .chath,body.cpt.kb .chatd.cp-d .chatb,body.cpt.kb .chatd.cp-d .chath{bottom:calc(var(--kbh,110px) + 10px)}
.cpt .cp-c .chatb{right:calc(12px + env(safe-area-inset-right))}.cpt .cp-c .chath{right:calc(60px + env(safe-area-inset-right))}
.cpt .cp-d .chatb{right:auto;left:calc(12px + env(safe-area-inset-left))}.cpt .cp-d .chath{right:auto;left:calc(60px + env(safe-area-inset-left))}
.cpt .chatd.cp-e{position:static}.cpt .chatd.cp-e .chatb,.cpt .chatd.cp-e .chath{z-index:3;right:12px;top:62px}.cpt .chatd.cp-e .chath{right:auto;left:12px}`;
document.head.appendChild(css);
let A=null,cur='a',tm=[];
const later=(f,ms)=>{const g=A&&A.g;tm.push(setTimeout(()=>{if(A&&A.g===g&&A.live(g))f()},ms))};
function pick(k,say){const o=P.find(p=>p[0]===k)||P[0];cur=o[0];try{localStorage.setItem(KEY,cur)}catch(e){}
 const d=$('#chatD');P.forEach(p=>d.classList.toggle('cp-'+p[0],p[0]===cur));$('#chatP').hidden=true;
 document.querySelectorAll('#cpBar button').forEach(b=>{const on=b.dataset.cp===cur;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 if(say&&A)A.toast(cur.toUpperCase()+' · '+o[1])}
function bar(){if($('#cpBar'))return;const b=document.createElement('div');b.id='cpBar';b.setAttribute('translate','no');
 b.innerHTML=P.map(p=>`<button type="button" data-cp="${p[0]}" aria-label="${p[1]}">${p[0].toUpperCase()}</button>`).join('');
 b.onclick=e=>{const t=e.target.closest('[data-cp]');if(t)pick(t.dataset.cp,true)};$('#where').before(b)}
window.HPO_CP={P,
 /* api: g (match), live, show, toast, recv */
 on(api){tm.forEach(clearTimeout);tm=[];A=api;B.classList.add('cpt');bar();api.show(true);let k='a';try{k=localStorage.getItem(KEY)||'a'}catch(e){}pick(k,false);
  later(()=>A.recv({t:'q',i:2}),5000)},
 /* your message: the bot answers, so both balloons and the unread number can be seen */
 sent(){later(()=>A.recv({t:'e',i:Math.floor(Math.random()*6)}),1800)},
 off(){tm.forEach(clearTimeout);tm=[];A=null;B.classList.remove('cpt');const b=$('#cpBar');if(b)b.remove();P.forEach(p=>$('#chatD').classList.remove('cp-'+p[0]))}};
})();
