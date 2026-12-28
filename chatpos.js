/* Developer → Tombol chat (#tombolchat): meja uji chat duel lawan bot (posisi A dipilih Zaenal 28 Des 2026).
   Yang diuji sekarang (semua di game.html, hanya saat body.cpt): kotak chat menempel di atas keyboard (chKbTop)
   dan riwayat 5 pesan terakhir berbentuk bubble di atas bar nama lawan (chNote, chHist, chHistPos).
   Dimuat hanya oleh game.html#bebaschat. Duel online sungguhan tidak memakai berkas ini. */
(function(){
const B=document.body;
const css=document.createElement('style');css.textContent=`
/* invisible while iOS brings the keyboard up, then it appears right above it */
.cpt .chatp.typing.wait{opacity:0}
#chatHs{position:fixed;z-index:8;box-sizing:border-box;padding:6px 8px 3px;display:flex;flex-direction:column;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;-webkit-overflow-scrolling:touch;transition:opacity .2s,transform .2s,visibility .2s}
#chatHs:empty{display:none}#chatHs::-webkit-scrollbar{display:none}
#chatP[hidden]+#chatHs,#chatP:not(.hs)+#chatHs{opacity:0;transform:translateY(8px);visibility:hidden;pointer-events:none}
/* older messages above: soft edge instead of a cut */
#chatHs.more{-webkit-mask-image:linear-gradient(transparent,#000 26px);mask-image:linear-gradient(transparent,#000 26px)}
/* the opponent's cards step back while you read */
#opp .backs{transition:opacity .2s}#game:has(#chatP.hs:not([hidden])+#chatHs:not(:empty)) #opp .backs{opacity:.28}
#chatHs div{flex:none;position:relative;max-width:74%;display:flex;align-items:center;gap:7px;margin-top:7px;padding:6px 14px 7px;border-radius:19px;font:800 15px/1.25 system-ui;overflow-wrap:anywhere;color:#1c1410;box-shadow:0 3px 10px #0006}
#chatHs div.sm{margin-top:3px}#chatHs div:first-child{margin-top:auto}#chatHs .op{align-self:flex-start;background:var(--washi);border-bottom-left-radius:6px}#chatHs .me{align-self:flex-end;background:#ffd66b;border-bottom-right-radius:6px}
#chatHs .em{font-size:23px;line-height:1.1;padding:4px 13px}#chatHs .cvp{flex:none;position:relative;width:26px;height:26px}#chatHs .cvp::after{content:'';position:absolute;inset:-6px -12px}
/* not read yet */
#chatHs .nw::after{content:'';position:absolute;right:-13px;top:50%;margin-top:-4px;width:8px;height:8px;border-radius:50%;background:#ffd66b}
#chatHs .in{animation:cbPop .38s cubic-bezier(.18,1.6,.4,1)}
@media (prefers-reduced-motion:reduce){#chatHs,#opp .backs{transition:none}#chatHs .in{animation:none}}
/* while the history is up, the short-lived balloons in the same spot would double it */
#chatP.hs:not([hidden])~#chatL .cb:not(.sys){visibility:hidden}
/* clock button: pinned left of the emotes, which scroll beside it */
.cpt .chatp .chhb{float:left;position:relative;width:34px;height:34px;margin-right:7px;padding:0;border-radius:50%;border:1px solid #fbf5e84d;background:none;color:#fbf5e8;display:grid;place-items:center;cursor:pointer}
.chhb svg{width:20px;height:20px}.cpt .chatp .chhb.on{background:#fbf5e8;color:#1c1410}.chhb:disabled{opacity:.35}
.chhb span{position:absolute;top:-6px;right:-6px;min-width:17px;height:17px;border-radius:9px;background:#ffd66b;color:#2a0a0c;font:800 11px/17px system-ui;text-align:center;box-sizing:border-box;padding:0 3px}.chhb span[hidden]{display:none}
.cpt .chatp .cpr{padding-top:0}.cpt .chatp .cpb{clear:both}
#cpDbg{font:600 11px system-ui;opacity:.6;margin-top:5px}`;
document.head.appendChild(css);
/* emotes: 😭 😝 replace 🙏 🎉 (Zaenal 28 Des) */
const EMO=['👍','😂','😱','😤','😭','😝'],EMO0=['👍','😂','😱','😤','🙏','🎉'];
let A=null,tm=[];
const later=(f,ms)=>{const g=A&&A.g;tm.push(setTimeout(()=>{if(A&&A.g===g&&A.live(g))f()},ms))};
window.HPO_CP={
 /* api: g (match), live, show, recv */
 on(api){tm.forEach(clearTimeout);tm=[];A=api;B.classList.add('cpt');api.emo(EMO);api.show(true);later(()=>A.recv({t:'q',i:2}),5000)},
 /* your message: the bot answers */
 sent(){later(()=>A.recv({t:'e',i:Math.floor(Math.random()*6)}),1800)},
 /* only when the keyboard could not be measured: the numbers, readable on a screenshot */
 dbg(s){const p=document.querySelector('#chatP');let d=document.querySelector('#cpDbg');if(!d){d=document.createElement('div');d.id='cpDbg';d.setAttribute('translate','no');p.appendChild(d)}d.textContent='uji '+s},
 off(){tm.forEach(clearTimeout);tm=[];if(A)A.emo(EMO0);A=null;B.classList.remove('cpt')}};
})();
