/* Developer → Tombol chat (#tombolchat): meja uji chat duel lawan bot (posisi A dipilih Zaenal 28 Des 2026).
   Yang diuji sekarang (semua di game.html, hanya saat body.cpt): kotak chat menempel di atas keyboard (chKbTop)
   dan riwayat 5 pesan terakhir di panel chat (chNote, chHist).
   Dimuat hanya oleh game.html#bebaschat. Duel online sungguhan tidak memakai berkas ini. */
(function(){
const B=document.body;
const css=document.createElement('style');css.textContent=`
/* invisible while iOS brings the keyboard up, then it appears right above it */
.cpt .chatp.typing.wait{opacity:0}
.chh{display:flex;flex-direction:column;gap:4px;margin-bottom:8px;overflow-y:auto;overscroll-behavior:contain}.chh[hidden]{display:none}
.chh div{flex:none;display:flex;align-items:center;gap:7px;font:600 14px/1.3 system-ui;overflow-wrap:anywhere}.chh small{flex:none;max-width:38%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 12px system-ui;color:#ffb3a8}.chh .me small{color:#ffd66b}
.chh .cvp{flex:none;position:relative;width:28px;height:28px}.chh .cvp::after{content:'';position:absolute;inset:-4px -10px}
#cpDbg{font:600 11px system-ui;opacity:.6;margin-top:5px}`;
document.head.appendChild(css);
let A=null,tm=[];
const later=(f,ms)=>{const g=A&&A.g;tm.push(setTimeout(()=>{if(A&&A.g===g&&A.live(g))f()},ms))};
window.HPO_CP={
 /* api: g (match), live, show, recv */
 on(api){tm.forEach(clearTimeout);tm=[];A=api;B.classList.add('cpt');api.show(true);later(()=>A.recv({t:'q',i:2}),5000)},
 /* your message: the bot answers */
 sent(){later(()=>A.recv({t:'e',i:Math.floor(Math.random()*6)}),1800)},
 /* the measured numbers, readable on a screenshot */
 dbg(s){const p=document.querySelector('#chatP');let d=document.querySelector('#cpDbg');if(!d){d=document.createElement('div');d.id='cpDbg';d.setAttribute('translate','no');p.appendChild(d)}d.textContent='uji '+s},
 off(){tm.forEach(clearTimeout);tm=[];A=null;B.classList.remove('cpt')}};
})();
