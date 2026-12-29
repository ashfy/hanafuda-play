/* Hanafuda Play — blog: format tulisan -> HTML, dan kerangka halaman artikel.
   Dipakai dua tempat supaya hasilnya sama: pratinjau di Developer > Blog (blogedit.js) dan pembuat halaman
   (tools/blog-build.mjs). Format:
     ## Judul bagian   ### Sub-judul   - daftar   1. daftar bernomor   > kutipan   | tabel | dengan | garis |
     **tebal**  *miring*  [teks](https://alamat)  ![keterangan](https://gambar)
     [kartu 0 8 28 | keterangan]   gambar kartu Hanafuda (nomor 0-47)
     [main | teks tombol]          tombol ke game; [main #hitung | teks] ke halaman tertentu */
(function(root,make){if(typeof module==='object'&&module.exports)module.exports=make();else root.HPO_BLOG=make()})(typeof self!=='undefined'?self:this,function(){
const SITE='https://hanafudaplay.com';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const MON={id:['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'],en:['January','February','March','April','May','June','July','August','September','October','November','December']};
const FLO={id:['Pinus','Plum','Sakura','Wisteria','Iris','Peony','Semanggi','Ilalang','Krisan','Maple','Willow','Paulownia'],en:['Pine','Plum','Cherry','Wisteria','Iris','Peony','Bush clover','Pampas grass','Chrysanthemum','Maple','Willow','Paulownia']};
const SP={0:['Bangau','Crane'],1:['Pita puisi','Poem ribbon'],4:['Burung uguisu','Bush warbler'],5:['Pita puisi','Poem ribbon'],8:['Tirai sakura','Cherry curtain'],9:['Pita puisi','Poem ribbon'],12:['Burung kukuk','Cuckoo'],13:['Pita merah','Red ribbon'],16:['Jembatan','Bridge'],17:['Pita merah','Red ribbon'],20:['Kupu-kupu','Butterflies'],21:['Pita biru','Blue ribbon'],24:['Babi hutan','Boar'],25:['Pita merah','Red ribbon'],28:['Bulan','Moon'],29:['Angsa','Geese'],32:['Cawan sake','Sake cup'],33:['Pita biru','Blue ribbon'],36:['Rusa','Deer'],37:['Pita biru','Blue ribbon'],40:['Orang hujan','Rain man'],41:['Burung walet','Swallow'],42:['Pita merah','Red ribbon'],43:['Kasu petir','Lightning'],44:['Phoenix','Phoenix']};
const cname=(c,l)=>{const m=c>>2,s=SP[c];return `${s?s[l==='en'?1:0]:l==='en'?'Chaff':'Kasu'} · ${FLO[l][m]} (${MON[l][m]})`};
const cards=s=>(String(s).match(/\d+/g)||[]).map(Number).filter(n=>n<48);
const cimg=(c,l)=>`<img src="/cards/${c}.webp" alt="${esc(cname(c,l))}" title="${esc(cname(c,l))}" loading="lazy" decoding="async">`;
const okUrl=u=>/^(https:\/\/|\/(?!\/)|#|mailto:)/.test(u);
/* teks dalam baris: di-escape dulu, baru tanda format diubah */
function inline(s){const keep=[];const hold=h=>'\u0001'+(keep.push(h)-1)+'\u0002';
 let t=String(s).replace(/[\u0001\u0002]/g,'').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(m,a,u)=>okUrl(u)?hold(`<a href="${esc(u)}"${/^https:/.test(u)&&!u.startsWith(SITE)?' rel="noopener"':''}>`)+a+hold('</a>'):m);
 t=esc(t).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*?)\*/g,'$1<em>$2</em>');
 return t.replace(/\u0001(\d+)\u0002/g,(m,i)=>keep[i])}
const plain=s=>String(s).replace(/!?\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/[*#>|]/g,'');
const anchor=s=>plain(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60);
function render(src,lang){const l=lang==='en'?'en':'id',L=String(src||'').replace(/\r/g,'').split('\n'),out=[];let i=0,m;
 const cells=r=>r.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
 /* di sel tabel, {0 8 28} = gambar kartu kecil */
 const cell=c=>inline(c).replace(/\{([\d ,]+)\}/g,(x,n)=>`<span class="mini">${cards(n).map(k=>cimg(k,l)).join('')}</span>`);
 const special=s=>/^(#{2,3} |[-*] |\d+\. |> |\||!\[|\[kartu |\[main)/.test(s);
 while(i<L.length){const s=L[i].trim();
  if(!s){i++;continue}
  if(m=s.match(/^(#{2,3}) (.+)/)){const h=m[1].length;out.push(`<h${h} id="${anchor(m[2])}">${inline(m[2])}</h${h}>`);i++;continue}
  if(m=s.match(/^\[kartu ([\d ,]+)(?:\|(.*))?\]$/)){const c=cards(m[1]);out.push(`<figure class="kartu">${`<div class="n${Math.min(c.length,8)}">`}${c.map(k=>cimg(k,l)).join('')}</div>${m[2]&&m[2].trim()?`<figcaption>${inline(m[2].trim())}</figcaption>`:''}</figure>`);i++;continue}
  if(m=s.match(/^\[main(?: (#[a-z-]+))?(?: ?\|(.*))?\]$/)){out.push(`<p class="cta"><a class="play" href="/?utm_source=blog${m[1]||''}">${inline((m[2]||'').trim()||(l==='en'?'Play now, free':'Main sekarang, gratis'))}</a></p>`);i++;continue}
  if((m=s.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/))&&okUrl(m[2])){out.push(`<figure><img src="${esc(m[2])}" alt="${esc(m[1])}" loading="lazy" decoding="async">${m[1]?`<figcaption>${esc(m[1])}</figcaption>`:''}</figure>`);i++;continue}
  if(s[0]==='|'){const R=[];while(i<L.length&&L[i].trim()[0]==='|')R.push(cells(L[i++]));const head=R[1]&&R[1].every(c=>/^:?-+:?$/.test(c))?R.shift():null;if(head)R.shift();
   out.push(`<div class="tw"><table>${head?`<thead><tr>${head.map(c=>`<th>${cell(c)}</th>`).join('')}</tr></thead>`:''}<tbody>${R.map(r=>`<tr>${r.map(c=>`<td>${cell(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);continue}
  if(/^[-*] /.test(s)||/^\d+\. /.test(s)){const ol=/^\d/.test(s),re=ol?/^\d+\. (.*)/:/^[-*] (.*)/,I=[];let x;while(i<L.length&&(x=L[i].trim().match(re))){I.push(`<li>${inline(x[1])}</li>`);i++}out.push(ol?`<ol>${I.join('')}</ol>`:`<ul>${I.join('')}</ul>`);continue}
  if(s.startsWith('> ')){const Q=[];while(i<L.length&&L[i].trim().startsWith('> '))Q.push(L[i++].trim().slice(2));out.push(`<blockquote>${Q.map(inline).join('<br>')}</blockquote>`);continue}
  const P=[s];i++;while(i<L.length&&L[i].trim()&&!special(L[i].trim()))P.push(L[i++].trim());out.push(`<p>${P.map(inline).join('<br>')}</p>`)}
 return out.join('\n')}

const T={id:{home:'← Hanafuda Play Online',blog:'Blog',lead:'Cara main, yaku, dan cerita di balik kartu Hanafuda.',title:'Blog Hanafuda — cara main Koi-Koi, yaku, dan arti kartu',desc:'Panduan Hanafuda berbahasa Indonesia: cara main Koi-Koi, daftar yaku dan poinnya, arti kartu per bulan, dan tips menang.',
  none:'Artikel pertama segera hadir.',play:'Main sekarang, gratis',cta:'Coba langsung di meja',ctap:'Hanafuda Koi-Koi gratis di browser, tanpa install. Tutorialnya memandu satu ronde penuh.',more:'Baca juga',other:'English',min:'menit baca',upd:'diperbarui',foot:'Gambar kartu Hanafuda karya Louie Mantia, Spenĉjo, dan すけじょ, dari',lic:'lisensi',priv:'Kebijakan privasi',terms:'Syarat',contact:'Kontak'},
 en:{home:'← Hanafuda Play Online',blog:'Blog',lead:'How to play, the yaku, and the stories behind Hanafuda cards.',title:'Hanafuda Blog — how to play Koi-Koi, yaku and card meanings',desc:'Hanafuda guides: how to play Koi-Koi, every yaku and its points, what the cards mean month by month, and tips for winning.',
  none:'The first article is coming soon.',play:'Play now, free',cta:'Try it at the table',ctap:'Hanafuda Koi-Koi, free in your browser with nothing to install. The tutorial walks you through a full round.',more:'Read next',other:'Bahasa Indonesia',min:'min read',upd:'updated',foot:'Hanafuda card art by Louie Mantia, Spenĉjo and すけじょ, from',lic:'licensed',priv:'Privacy policy',terms:'Terms',contact:'Contact'}};
const slug=(p,l)=>l==='en'?p.se:p.si,has=(p,l)=>l==='id'||!!(p.se&&p.te&&String(p.be||'').trim());
const path=(p,l)=>l==='en'?`/blog/en/${p.se}/`:`/blog/${p.si}/`,index=l=>l==='en'?'/blog/en/':'/blog/';
const date=(t,l)=>new Date(t).toLocaleDateString(l==='en'?'en-US':'id-ID',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Jakarta'});
const rev=p=>String(Date.parse(p.upd)||0);
const mins=s=>Math.max(1,Math.round(plain(s).split(/\s+/).length/200));
function cover(p,l){if(/^https:/.test(p.cover||''))return `<div class="cov"><img class="ph" src="${esc(p.cover)}" alt=""></div>`;
 const c=cards((p.cover||'').replace('cards:','')).slice(0,5);const a=c.length?c:[0,8,28],n=a.length;
 return `<div class="cov" aria-hidden="true">${a.map((k,i)=>{const d=i-(n-1)/2;return `<img src="/cards/${k}.webp" alt="" style="transform:rotate(${d*9}deg) translateY(${Math.abs(d)*Math.abs(d)*4}%)">`}).join('')}</div>`}
const CSS=`:root{color-scheme:light dark}*{box-sizing:border-box}body{margin:0;font:17px/1.7 "Zen Kaku Gothic New",system-ui,-apple-system,"Segoe UI",sans-serif;background:light-dark(#fbf5e8,#1d1512);color:light-dark(#1c1410,#f3e9d8);overflow-wrap:break-word}
main,.top,footer>div{max-width:720px;margin:0 auto;padding:0 20px}h1,h2,h3,.cd b{font-family:"Shippori Mincho B1",Georgia,serif;line-height:1.3;text-wrap:balance}h1{font-size:clamp(28px,7vw,40px);margin:18px 0 8px}h2{font-size:25px;margin:40px 0 10px}h3{font-size:20px;margin:28px 0 6px}
a{color:light-dark(#9a1f24,#f0c25c)}.top{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:60px}.top a{font-weight:700;text-decoration:none;display:inline-flex;align-items:center;min-height:44px}.top a+a{font-size:15px}
.meta{font-size:14.5px;opacity:.75;margin:0 0 20px}.lead{font-size:19px;margin:0 0 20px}
.cov{display:flex;justify-content:center;align-items:center;overflow:hidden;aspect-ratio:16/8;border-radius:16px;background:radial-gradient(circle at 50% 20%,#a82a2f,#6d1217)}.cov img{width:17%;margin:0 -1.5%;border-radius:5px;box-shadow:0 6px 16px #0006}.cov .ph{width:100%;height:100%;margin:0;object-fit:cover;border-radius:0}
article img{max-width:100%;height:auto}figure{margin:22px 0}figure>img{display:block;width:100%;border-radius:12px}figcaption{font-size:14.5px;opacity:.8;margin-top:8px;text-align:center}
.kartu>div{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}.kartu img{width:84px;border-radius:5px;box-shadow:0 2px 6px #0004}.kartu .n4 img{width:min(84px,calc(25% - 6px))}.kartu .n5 img{width:min(84px,calc(20% - 7px))}.kartu .n6 img,.kartu .n7 img,.kartu .n8 img{width:min(74px,calc(25% - 6px))}
.tw{overflow-x:auto;margin:18px 0}table{border-collapse:collapse;width:100%;font-size:16px;line-height:1.45}th,td{border-bottom:1px solid light-dark(#1c141026,#f3e9d833);padding:10px 8px;text-align:left;vertical-align:middle}th{font-size:14.5px}.mini{display:inline-flex;gap:3px;flex-wrap:wrap;vertical-align:middle}.mini img{width:32px;border-radius:3px}
li{margin:4px 0}ul,ol{padding-left:24px}blockquote{margin:22px 0;padding:14px 18px;border-radius:12px;background:light-dark(#fff,#2a1d1a)}
.play{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:0 24px;border-radius:12px;background:#b3262b;color:#fff;font-weight:700;text-decoration:none}.cta{text-align:center;margin:26px 0}
.box{margin:44px 0 0;padding:24px 20px;border-radius:16px;text-align:center;background:light-dark(#fff,#2a1d1a)}.box h2{margin:0 0 6px}.box p{margin:0 0 16px}
.list{display:grid;gap:26px;margin:24px 0 0}.cd{display:block;color:inherit;text-decoration:none}.cd b{display:block;font-size:22px;margin:12px 0 4px}.cd span{display:block}.cd small{display:block;opacity:.72;font-size:14px;margin-top:4px}.more .cd b{font-size:18px;margin-top:8px}@media(min-width:620px){.list{grid-template-columns:1fr 1fr}}
footer{margin-top:56px;padding:22px 0 40px;font-size:14px;border-top:1px solid light-dark(#1c14101f,#f3e9d826)}a:focus-visible{outline:3px solid #e9b84c;outline-offset:3px;border-radius:6px}`;
const card=(p,l)=>`<a class="cd" href="${path(p,l)}">${cover(p,l)}<b>${esc(l==='en'?p.te:p.ti)}</b><span>${esc(l==='en'?p.de:p.di)}</span><small>${date(p.pub||p.upd,l)}</small></a>`;
const ld=o=>`<script type="application/ld+json">${JSON.stringify(o).replace(/</g,'\\u003c')}</script>`;
function shell(l,o){const t=T[l],u=SITE+o.path,alt=o.alt?`<link rel="alternate" hreflang="id" href="${SITE+o.alt.id}"><link rel="alternate" hreflang="en" href="${SITE+o.alt.en}"><link rel="alternate" hreflang="x-default" href="${SITE+o.alt.id}">`:'';
 return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
${o.noindex?'<meta name="robots" content="noindex,follow">\n':''}<link rel="canonical" href="${u}">${alt}
<meta property="og:type" content="${o.article?'article':'website'}"><meta property="og:site_name" content="Hanafuda Play Online"><meta property="og:url" content="${u}"><meta property="og:title" content="${esc(o.h||o.title)}"><meta property="og:description" content="${esc(o.desc)}"><meta property="og:image" content="${esc(o.img)}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" type="image/png" href="/favicon.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="theme-color" content="#8f1d21">
${o.rev?`<meta name="blog-rev" content="${o.rev}">\n`:''}<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Shippori+Mincho+B1:wght@700&family=Zen+Kaku+Gothic+New:wght@400;700&display=swap">
<style>${CSS}</style>
${(o.ld||[]).map(ld).join('\n')}
</head>
<body>
<header class="top"><a href="${o.article?index(l):'/'}">${o.article?'← '+t.blog:t.home}</a><a href="${o.other}" hreflang="${l==='en'?'id':'en'}">${t.other}</a></header>
<main>
${o.body}
</main>
<footer><div><p><a href="/">Hanafuda Play Online</a> · <a href="${index(l)}">${t.blog}</a> · <a href="/privacy.html">${t.priv}</a> · <a href="/terms.html">${t.terms}</a> · <a href="/terms.html#kontak">${t.contact}</a></p>
<p>${t.foot} <a href="https://commons.wikimedia.org/wiki/Category:SVG_Hanafuda_with_traditional_colors_(black_border)">Wikimedia Commons</a>, ${t.lic} <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p></div></footer>
</body>
</html>
`}
const BOX=l=>`<section class="box"><h2>${T[l].cta}</h2><p>${T[l].ctap}</p><a class="play" href="/?utm_source=blog">${T[l].play}</a></section>`;
/* satu artikel; all = semua artikel terbit, untuk "Baca juga". Link ke artikel yang belum terbit ditulis sebagai teks biasa,
   dan menjadi link sendiri setelah artikel itu terbit (known: daftar artikel yang dianggap ada, bawaannya all) */
function article(p,l,all,known){const live=new Set(['id','en'].flatMap(g=>[index(g),...(known||all||[]).filter(x=>has(x,g)).map(x=>path(x,g))]));
 const links=h=>h.replace(/<a href="(\/blog\/[^"]*)">([\s\S]*?)<\/a>/g,(m,u,x)=>live.has(u.replace(/[?#].*$/,'').replace(/\/?$/,'/'))?m:x);
 const t=T[l],h=l==='en'?p.te:p.ti,desc=l==='en'?p.de:p.di,body=l==='en'?p.be:p.bi,u=SITE+path(p,l),img=/^https:/.test(p.cover||'')?p.cover:SITE+'/og-hanafudaplay.png',pub=p.pub||p.upd;
 const more=(all||[]).filter(x=>x.id!==p.id&&has(x,l)).slice(0,4),two=has(p,'en'),d1=date(pub,l),d2=date(p.upd,l);
 return shell(l,{path:path(p,l),article:1,title:`${h} — Hanafuda Play`,h,desc,img,rev:rev(p),alt:two?{id:path(p,'id'),en:path(p,'en')}:null,other:l==='en'?path(p,'id'):two?path(p,'en'):index('en'),
  ld:[{'@context':'https://schema.org','@type':'BlogPosting',headline:h,description:desc,image:img,datePublished:pub,dateModified:p.upd,inLanguage:l,mainEntityOfPage:u,author:{'@type':'Organization',name:'Hanafuda Play',url:SITE+'/'},publisher:{'@type':'Organization',name:'Hanafuda Play',logo:{'@type':'ImageObject',url:SITE+'/hana-512.png'}}},
   {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[['Hanafuda Play Online','/'],[t.blog,index(l)],[h,path(p,l)]].map(([name,q],i)=>({'@type':'ListItem',position:i+1,name,item:SITE+q}))}],
  body:`<article>\n<h1>${esc(h)}</h1>\n<p class="meta"><time datetime="${esc(pub)}">${d1}</time>${d2!==d1?` · ${t.upd} ${d2}`:''} · ${mins(body)} ${t.min}</p>\n${cover(p,l)}\n${links(render(body,l))}\n</article>${/\[main[^\n]*\]\s*$/.test(body)?'':'\n'+BOX(l)}${more.length?`\n<section class="more"><h2>${t.more}</h2><div class="list">${more.map(x=>card(x,l)).join('\n')}</div></section>`:''}`})}
function list(all,l){const t=T[l],P=all.filter(p=>has(p,l));
 return shell(l,{path:index(l),title:t.title,desc:t.desc,img:SITE+'/og-hanafudaplay.png',noindex:!P.length,alt:{id:index('id'),en:index('en')},other:index(l==='en'?'id':'en'),
  body:`<h1>${t.blog}</h1>\n<p class="lead">${t.lead}</p>\n${P.length?`<div class="list">${P.map(p=>card(p,l)).join('\n')}</div>`:`<p>${t.none}</p>`}\n${BOX(l)}`})}
return{SITE,esc,render,article,list,cover,cards,cname,path,index,has,rev,slug,anchor}});
