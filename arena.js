/* Hanafuda Play Online — Arena Musim (monthly seasonal modes).
   Each month's mode is open from the 5th (00.00 WIB) to the end of the month; the 1st-4th is a break
   ("coming soon"). The server decides the same way (room edge function). */
(function(){
const MODES=[
 {id:'ninja',k:'忍',n:'Ninja',tag:'Kecepatan',short:'Waktu pikir super pendek: 20 detik, +4 detik tiap giliran. 3 ronde, modal 20文.',
  rules:['Tabungan waktu hanya 20 detik, bertambah 4 detik tiap giliranmu.','3 ronde, modal 20文 untuk kedua pemain.','Waktu habis = kalah pertandingan.']},
 {id:'samurai',k:'侍',n:'Samurai',tag:'Sampai bangkrut',short:'Tanpa batas ronde: bertarung sampai salah satu bangkrut. Mulai ronde 9 pengali naik tiap ronde.',
  rules:['Tidak ada batas ronde. Pertandingan selesai kalau koin salah satu pemain habis.','Modal 20文 untuk kedua pemain.','Mulai ronde 9 ada pengali Bushido: ronde 9 ×2, ronde 10 ×3, ronde 11 ×4, dan seterusnya.']},
 {id:'emperor',k:'皇',n:'Emperor',tag:'Koi-Koi menumpuk',short:'Wajib berani Koi-Koi: stop cepat dipotong (−4) atau (−2), Koi-Koi menumpuk semua yakumu. Modal 50文.',
  rules:['Intinya: kamu harus berani Koi-Koi. Makin sering Koi-Koi, makin besar poinmu.','Stop tanpa Koi-Koi dipotong (−4). Stop setelah 1 kali Koi-Koi dipotong (−2). Setelah 2 kali Koi-Koi tidak dipotong (0). Koi-Koi lawan juga ikut dihitung.','Setiap kali Koi-Koi, semua yaku yang sudah kamu raih dihitung lagi lalu ditumpuk. Contoh: Sankō → Koi-Koi → Ame-Shikō → Koi-Koi → Gokō = 5 + 12 + 22 = 39.','Poin bisa minus. Stop dengan Kasu tanpa Koi-Koi = 1 − 4 = −3, jadi kamu yang membayar lawan 3文.','Hati-hati: kalau lawan menang ronde setelah kamu Koi-Koi, tumpukanmu hangus dan lawan dapat ×2.','Tidak ada aturan "7 poin ke atas ×2". 6 ronde, modal 50文.']}
];
const FLOWER=['Matsu (Pinus)','Ume (Plum)','Sakura','Fuji (Wisteria)','Ayame (Iris)','Botan (Peony)','Hagi (Semanggi)','Susuki (Ilalang)','Kiku (Krisan)','Momiji (Maple)','Yanagi (Willow)','Kiri (Paulownia)'];
const BULAN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
/* ladder tiers, named after the four card classes; the picture is a card of that class */
const TIERS=[{n:'Kasu',k:'カス',card:2},{n:'Tan',k:'短',card:1},{n:'Tane',k:'種',card:24},{n:'Hikari',k:'光',card:0}];
function now(t){const d=new Date((t||Date.now())+7*3600e3),y=d.getUTCFullYear(),m=d.getUTCMonth();
 const start=Date.UTC(y,m,5)-7*3600e3,end=Date.UTC(y,m+1,1)-7*3600e3,open=d.getUTCDate()>=5;
 return{mode:MODES[m%3],month:m,mkey:y+'-'+String(m+1).padStart(2,'0'),label:BULAN[m]+' '+y,monthName:BULAN[m],flower:FLOWER[m],open,start,end,next:MODES[(m+1)%3],nextLabel:BULAN[(m+1)%12]}}
const dur=ms=>{ms=Math.max(0,ms);const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),mi=Math.floor(ms%36e5/6e4);
 const en=window.HPO_I18N&&HPO_I18N.get()==='en';
 return en?(d>0?`${d} day${d===1?'':'s'} ${h} h`:`${h} h ${mi} min`):(d>0?`${d} hari ${h} jam`:`${h} jam ${mi} menit`)};
/* while open: time until the month's mode ends; on the 1st-4th: time until it opens on the 5th */
function left(t){const A=now(t),x=t||Date.now();return dur((A.open?A.end:A.start)-x)}
/* Developer only: modes still on trial, never in the monthly rotation */
const DEV=MODES.concat([
 {id:'emperor2',k:'皇',n:'Emperor v2',tag:'Pengali Koi-Koi',short:'Tiap Koi-Koi menaikkan pengali poinmu: 1 kali ×2, 2 kali ×3, dan seterusnya. Modal 50文.',
  rules:['Poin dihitung seperti biasa: total yaku saat kamu stop.','Setiap Koi-Koi menaikkan pengalimu: 1 kali Koi-Koi ×2, 2 kali ×3, 3 kali ×4, dan seterusnya. Contoh: Sankō, Koi-Koi 2 kali, lalu stop dengan Sankō + Tane 1 = 6 × 3 = 18.','Pengalimu tampil di sebelah namamu di meja.','Kalau lawan sudah Koi-Koi lalu kamu yang menang ronde, poinmu dikali 2 lagi. Begitu juga sebaliknya.','Tidak ada aturan "7 poin ke atas ×2" dan tidak ada potongan. 6 ronde, modal 50文.']}]);
const mode=id=>DEV.find(m=>m.id===id)||MODES[0];
window.ARENA={MODES,DEV,TIERS,FLOWER,BULAN,now,left,mode};
})();
