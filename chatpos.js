/* Developer → Tombol chat (#tombolchat): meja uji chat duel lawan bot (posisi A dipilih Zaenal 28 Des 2026).
   Yang diuji sekarang (semua di game.html, hanya saat body.cpt): kotak chat menempel di atas keyboard (chKbTop)
   dan riwayat 5 pesan terakhir berbentuk bubble di atas bar nama lawan (chNote, chHist, chHistPos).
   Dimuat hanya oleh game.html#bebaschat. Duel online sungguhan tidak memakai berkas ini. */
(function(){
const B=document.body;
const css=document.createElement('style');css.textContent=`
/* invisible while iOS brings the keyboard up, then it appears right above it */
.cpt .chatp.typing.wait{opacity:0}
#chatHs{position:fixed;z-index:8;box-sizing:border-box;padding:4px 8px;display:flex;flex-direction:column;gap:4px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;-webkit-overflow-scrolling:touch}
#chatHs:empty,#chatP[hidden]+#chatHs{display:none}#chatHs::-webkit-scrollbar{display:none}
#chatHs div{flex:none;max-width:74%;display:flex;align-items:center;gap:7px;padding:5px 12px;border-radius:16px;font:700 14px/1.3 system-ui;overflow-wrap:anywhere;color:#1c1410;box-shadow:0 2px 8px #0007}
#chatHs div:first-child{margin-top:auto}#chatHs .op{align-self:flex-start;background:#fbf5e8;border-bottom-left-radius:5px}#chatHs .me{align-self:flex-end;background:#ffd66b;border-bottom-right-radius:5px}
#chatHs .em{font-size:20px;line-height:1.1}#chatHs .cvp{flex:none;position:relative;width:26px;height:26px}#chatHs .cvp::after{content:'';position:absolute;inset:-6px -12px}
/* while the history is up, the short-lived balloons in the same spot would double it */
#chatP:not([hidden])~#chatL .cb:not(.sys){visibility:hidden}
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
