// One-off tool: makes the "opponent view" copy of every card artwork (card picture only, no pop-out),
// encrypted with its own key (theme_keys 'artc:<set>-<cid>'), uploaded to the public storage bucket 'artc'.
// Keys never leave the server; it only reports file sizes.
// Deployed only while it runs (call it once with the anon key after adding an art set), then replaced by a 410 stub.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const SITE = "https://hanafudaplay.com/";
const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const tob64 = (u: Uint8Array) => { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
Deno.serve(async () => {
  const { data: rows } = await db.from("theme_keys").select("theme,k").like("theme", "art%");
  const keys: Record<string, string> = {}; for (const r of rows || []) keys[r.theme] = r.k;
  const out: Record<string, string> = {};
  await db.storage.createBucket("artc", { public: true }).catch(() => {});
  for (const id of Object.keys(keys).filter((t) => t.startsWith("art:"))) {
    const [set, cid] = id.slice(4).split("-");
    const res = await fetch(`${SITE}arts/${set}/${cid}.bin?v=${Date.now()}`); if (!res.ok) continue;
    const buf = new Uint8Array(await res.arrayBuffer());
    const key = await crypto.subtle.importKey("raw", b64(keys[id]), "AES-GCM", false, ["decrypt"]);
    const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: buf.slice(0, 12) }, key, buf.slice(12)));
    const n = new DataView(plain.buffer).getUint32(0, true), idx = JSON.parse(new TextDecoder().decode(plain.slice(4, 4 + n))), o = 4 + n;
    const card = plain.slice(o + idx[0][0], o + idx[0][0] + idx[0][1]);
    const hj = new TextEncoder().encode(JSON.stringify([[0, card.length]])), body = new Uint8Array(4 + hj.length + card.length);
    new DataView(body.buffer).setUint32(0, hj.length, true); body.set(hj, 4); body.set(card, 4 + hj.length);
    const cname = "artc:" + id.slice(4);
    let k2 = keys[cname];
    if (!k2) { k2 = tob64(crypto.getRandomValues(new Uint8Array(32))); const e = (await db.from("theme_keys").upsert({ theme: cname, k: k2 })).error; if (e) { out[`${set}/${cid}`] = "ERR key " + e.message; continue; } }
    const ck = await crypto.subtle.importKey("raw", b64(k2), "AES-GCM", false, ["encrypt"]);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const enc = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, ck, body));
    const file = new Uint8Array(12 + enc.length); file.set(iv); file.set(enc, 12);
    const up = await db.storage.from("artc").upload(`${set}/${cid}.c.bin`, file, { upsert: true, contentType: "application/octet-stream", cacheControl: "86400" });
    out[`${set}/${cid}`] = up.error ? "ERR " + up.error.message : String(file.length);
  }
  return new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json" } });
});
