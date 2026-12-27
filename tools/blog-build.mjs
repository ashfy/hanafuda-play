// Membuat blog/ dan sitemap.xml dari artikel terbit (rpc blog_public). Dijalankan .github/workflows/blog.yml.
// Uji lokal: node tools/blog-build.mjs contoh.json   (isi berkas = larik yang sama dengan jawaban blog_public)
import {createRequire} from 'node:module';
import {readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const B = createRequire(import.meta.url)('../blogmd.js');

async function posts() {
  if (process.argv[2]) return JSON.parse(readFileSync(process.argv[2], 'utf8'));
  const on = readFileSync(join(ROOT, 'online.js'), 'utf8');
  const url = on.match(/SB_URL='([^']+)'/)[1], key = on.match(/SB_KEY='([^']+)'/)[1];
  const r = await fetch(url + '/rest/v1/rpc/blog_public', {method: 'POST', headers: {apikey: key, 'Content-Type': 'application/json'}, body: '{}'});
  if (!r.ok) throw new Error('blog_public ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return r.json();
}
const all = await posts();
if (!Array.isArray(all)) throw new Error('jawaban blog_public bukan daftar');
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
for (const p of all) if (!SLUG.test(p.si) || p.si === 'en' || (p.se && !SLUG.test(p.se))) throw new Error('slug tidak sah: ' + p.id);

const want = new Map(); // folder di blog/ -> isi index.html
for (const l of ['id', 'en']) {
  want.set(l === 'en' ? 'en' : '.', B.list(all, l));
  for (const p of all) if (B.has(p, l)) want.set(l === 'en' ? 'en/' + p.se : p.si, B.article(p, l, all));
}
const dir = join(ROOT, 'blog');
// artikel yang ditarik: foldernya dihapus
for (const [d, pre] of [[dir, ''], [join(dir, 'en'), 'en/']]) if (existsSync(d))
  for (const e of readdirSync(d, {withFileTypes: true})) if (e.isDirectory() && !want.has(pre + e.name)) rmSync(join(d, e.name), {recursive: true});
for (const [d, html] of want) { mkdirSync(join(dir, d), {recursive: true}); writeFileSync(join(dir, d, 'index.html'), html); }

const x = B.esc, S = B.SITE, day = t => new Date(t).toISOString().slice(0, 10);
const alt = (a, b) => `<xhtml:link rel="alternate" hreflang="id" href="${S + a}"/><xhtml:link rel="alternate" hreflang="en" href="${S + b}"/>`;
const rows = [`<url><loc>${S}/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>`];
for (const l of ['id', 'en']) {
  const P = all.filter(p => B.has(p, l)); if (!P.length) continue;
  rows.push(`<url><loc>${S + B.index(l)}</loc><lastmod>${day(Math.max(...P.map(p => Date.parse(p.upd))))}</lastmod></url>`);
  for (const p of P) rows.push(`<url><loc>${x(S + B.path(p, l))}</loc><lastmod>${day(p.upd)}</lastmod>${B.has(p, 'en') ? alt(B.path(p, 'id'), B.path(p, 'en')) : ''}</url>`);
}
for (const f of ['terms.html', 'privacy.html']) rows.push(`<url><loc>${S}/${f}</loc><changefreq>yearly</changefreq><priority>0.3</priority></url>`);
writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n  ${rows.join('\n  ')}\n</urlset>\n`);
console.log(`${all.length} artikel terbit, ${want.size} halaman`);
