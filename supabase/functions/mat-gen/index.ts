// One-off tool: makes the Matsuri copy of a festival theme, split into 6 files of 8 cards (two months each),
// each encrypted with its own key (theme_keys 'mat:<theme>-<g>', g = 0..5), uploaded to the public storage bucket
// 'artc' as mat/<theme>/<g>.bin. The room hands a player only the keys of the months they have opened, and the
// full theme's own key never leaves the server. Keys are reused when they exist, so running it again is harmless.
// Deployed only while it runs (after choosing a new Matsuri theme), then replaced by a 410 stub.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const SITE = "https://ashfy.github.io/hanafuda-play/";
const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const tob64 = (u: Uint8Array) => { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
Deno.serve(async (req) => {
  const b = await req.json().catch(() => ({})) as Record<string, unknown>;
  const theme = String(b.theme || "kontemporer");
  if (!/^[a-z]+$/.test(theme)) return new Response("theme", { status: 400 });
  const { data: row } = await db.from("theme_keys").select("k").eq("theme", theme).maybeSingle();
  if (!row) return new Response("no key", { status: 404 });
  const res = await fetch(`${SITE}themes/${theme}/full.bin`); if (!res.ok) return new Response("download", { status: 502 });
  const buf = new Uint8Array(await res.arrayBuffer());
  const key = await crypto.subtle.importKey("raw", b64(row.k), "AES-GCM", false, ["decrypt"]);
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: buf.slice(0, 12) }, key, buf.slice(12)));
  const n = new DataView(plain.buffer).getUint32(0, true), idx = JSON.parse(new TextDecoder().decode(plain.slice(4, 4 + n))) as number[][], o = 4 + n;
  await db.storage.createBucket("artc", { public: true }).catch(() => {});
  const out: Record<string, string> = {};
  for (let g = 0; g < 6; g++) {
    const cards = idx.slice(8 * g, 8 * g + 8).map(([s, l]) => plain.slice(o + s, o + s + l));
    let off = 0; const hidx = cards.map((c) => { const e = [off, c.length]; off += c.length; return e; });
    const hj = new TextEncoder().encode(JSON.stringify(hidx)), body = new Uint8Array(4 + hj.length + off);
    new DataView(body.buffer).setUint32(0, hj.length, true); body.set(hj, 4);
    let p = 4 + hj.length; for (const c of cards) { body.set(c, p); p += c.length; }
    const kn = `mat:${theme}-${g}`;
    let k2 = (await db.from("theme_keys").select("k").eq("theme", kn).maybeSingle()).data?.k as string | undefined;
    if (!k2) { k2 = tob64(crypto.getRandomValues(new Uint8Array(32))); const e = (await db.from("theme_keys").insert({ theme: kn, k: k2 })).error; if (e) { out[g] = "ERR key " + e.message; continue; } }
    const ck = await crypto.subtle.importKey("raw", b64(k2), "AES-GCM", false, ["encrypt"]);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const enc = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, ck, body));
    const file = new Uint8Array(12 + enc.length); file.set(iv); file.set(enc, 12);
    const up = await db.storage.from("artc").upload(`mat/${theme}/${g}.bin`, file, { upsert: true, contentType: "application/octet-stream", cacheControl: "86400" });
    out[g] = up.error ? "ERR " + up.error.message : String(file.length);
  }
  return new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json" } });
});
