/* Hanafuda Play Online — Seasonal Arena (monthly seasonal modes).
   Each month's mode is open from the 5th (00.00 WIB) to the end of the month; the 1st-4th is a break
   ("coming soon"). The server decides the same way (room edge function). */
(function(){
/* hook: the inviting line (menu tile, start banner); rules: a few short lines for the Arena page */
const NIN_PUBLIC=true;
const NINJA={id:'ninja',k:'忍',n:'Ninja',tag:'Adu cepat',short:'Pikir kilat, tangan lebih cepat. Yang ragu, kalah.',
  rules:['20 detik waktu pikir, +4 detik tiap giliran','3 ronde · modal 20文','Waktu habis = kalah']},
 /* new clock (Zaenal 22 Dec): for everyone while NIN_PUBLIC is true, else only in the Developer test arena (same flag in the room edge function) */
 NINJA2={...NINJA,rules:['Waktu tiap giliran makin pendek: 10, 10, 9, 8, 7, 6, 5, 4 detik. Ronde baru mulai lagi dari 10','Kamu punya 3 shuriken untuk satu pertandingan','Terlambat = hilang 1 shuriken dan kartu dimainkan otomatis','Shuriken habis = kalah','Stop atau Koi-Koi: 5 detik, terlambat = otomatis Stop','3 ronde · modal 20文']},
 SAMURAI={id:'samurai',k:'侍',n:'Samurai',tag:'Sampai bangkrut',short:'Tak ada ronde terakhir. Bertarung sampai koin lawan habis.',
  rules:['Tanpa batas ronde · modal 20文','Mulai ronde 9 poin ×2, ×3, ×4, dan seterusnya']},
 SHOGUN={id:'emperor2',k:'将',n:'Shogun',tag:'Pengali Koi-Koi',short:'Makin berani Koi-Koi, makin besar poinmu.',
  rules:['Koi-Koi 1 kali = poin ×2, 2 kali = ×3, dan seterusnya','Lawan sudah Koi-Koi? Poinmu ×2 lagi','6 ronde · modal 40文']},
 // Emperor left the rotation (Zaenal 15 Dec); kept here only so a match still running shows its name
 EMPEROR={id:'emperor',k:'皇',n:'Emperor',tag:'Koi-Koi menumpuk',short:'Koi-Koi menumpuk semua yakumu.',rules:['6 ronde · modal 50文']};

const FLOWER=['Matsu (Pinus)','Ume (Plum)','Sakura','Fuji (Wisteria)','Ayame (Iris)','Botan (Peony)','Hagi (Semanggi)','Susuki (Ilalang)','Kiku (Krisan)','Momiji (Maple)','Yanagi (Willow)','Kiri (Paulownia)'];
const BULAN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
/* ladder tiers, named after the four card classes; the picture is a card of that class */
const TIERS=[{n:'Kasu',k:'カス',card:2},{n:'Tan',k:'短',card:1},{n:'Tane',k:'種',card:24},{n:'Hikari',k:'光',card:0}];
/* Matsuri (Developer trial only for now): one set theme for everyone, opened two months per counted duel */
const MATSURI_DEV={id:'matsuri',k:'祭',n:'Matsuri',tag:'Festival tema',theme:'kontemporer',themeName:'Kontemporer',themeEn:'Contemporary',short:'Tiap duel membuka 2 bulan kartu Kontemporer. Tembus Hikari, dan tema eksklusif ini jadi milikmu selamanya!',
  reward:'Capai Hikari: tema Kontemporer masuk Koleksi dan bisa kamu pakai di semua pertandingan, selamanya.',
  rules:['🎁 Hadiah Hikari: tema Kontemporer jadi milikmu, bisa dipakai di semua pertandingan','Semua pemain bertanding dengan tema Kontemporer','Duel 1: kartu Jan–Feb tampil Kontemporer, sisanya Klasik','Tiap duel selesai, 2 bulan berikutnya terbuka · duel 6: 48 kartu penuh','Menyerah atau kehabisan waktu tidak membuka bulan baru','Skin mati · 6 ronde · modal 30文 · aturan Koi-Koi biasa']};
/* Matsuri joins the public rotation (Zaenal 16 Dec: "rilis matsuri"), first month April 2027 */
const MODES=[NIN_PUBLIC?NINJA2:NINJA,SAMURAI,SHOGUN,MATSURI_DEV];
const ALL=[NIN_PUBLIC?NINJA2:NINJA,SAMURAI,SHOGUN,MATSURI_DEV,EMPEROR];
/* Matsuri month for the public while Matsuri is not released: the arena stays closed ("segera hadir") */
const MATSURI={id:'matsuri',k:'祭',n:'Matsuri',tag:'Segera hadir',short:'Mode baru sedang disiapkan.',rules:['Mode baru sedang disiapkan.']};
const ROT=['ninja','samurai','emperor2','matsuri'];
function modeOf(y,m){if(y===2026&&m===11)return SHOGUN;return MODES.find(x=>x.id===ROT[m%4])||null}
function now(t){const d=new Date((t||Date.now())+7*3600e3),y=d.getUTCFullYear(),m=d.getUTCMonth();
 const start=Date.UTC(y,m,5)-7*3600e3,end=Date.UTC(y,m+1,1)-7*3600e3,open=d.getUTCDate()>=5;
 const M=modeOf(y,m);return{mode:M||MATSURI,soon:!M,month:m,mkey:y+'-'+String(m+1).padStart(2,'0'),label:BULAN[m]+' '+y,monthName:BULAN[m],flower:FLOWER[m],open:open&&!!M,start,end}}
const dur=ms=>{ms=Math.max(0,ms);const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),mi=Math.floor(ms%36e5/6e4);
 const en=window.HPO_I18N&&HPO_I18N.get()==='en';
 return en?(d>0?`${d} day${d===1?'':'s'} ${h} h`:`${h} h ${mi} min`):(d>0?`${d} hari ${h} jam`:`${h} jam ${mi} menit`)};
/* while open: time until the month's mode ends; on the 1st-4th: time until it opens on the 5th */
function left(t){const A=now(t),x=t||Date.now();return dur((A.open?A.end:A.start)-x)}
/* Developer: every rotation mode, any day */
const DEV=MODES;
/* dev = the version being tried out in the Developer arena */
const mode=(id,dev)=>dev&&id==='ninja'?NINJA2:ALL.find(m=>m.id===id)||(id==='matsuri'?MATSURI_DEV:MODES[0]);
/* Matsuri: months whose cards wear the theme after n counted duels (duel 1 = 2 months, duel 6 on = 12) */
const matMonths=n=>Math.min(12,2*((n||0)+1));
window.ARENA={MODES,DEV,TIERS,FLOWER,BULAN,now,left,mode,matMonths};
})();
