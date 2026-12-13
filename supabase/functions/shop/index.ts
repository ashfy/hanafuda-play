// Hanafuda Play Online — card themes: who owns which theme, the keys that
// unlock the encrypted full-quality card art, and a small admin panel.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const THEMES = ["malam", "minimal", "ukiyoe", "pop", "kertas", "imut", "komik", "komikklasik", "lofi", "kontemporer", "flora"];
function claims(auth: string): Record<string, unknown> {
  try {
    const p = auth.replace(/^Bearer\s+/i, "").split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(p.padEnd(Math.ceil(p.length / 4) * 4, "=")));
  } catch { return {}; }
}
const isAdmin = async (uid: string) => !!(await db.from("shop_admins").select("user_id").eq("user_id", uid).maybeSingle()).data;
const byCode = async (code: string) => {
  const c = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!c) return null;
  const { data } = await db.from("players").select("user_id,code").eq("code", c).maybeSingle();
  if (!data) return null;
  const { data: p } = await db.from("profiles").select("name").eq("id", data.user_id).maybeSingle();
  return { uid: data.user_id as string, code: data.code as string, name: (p?.name as string) || "Pemain" };
};
const ownedOf = async (uid: string) => ((await db.from("theme_owned").select("theme,source,created_at").eq("user_id", uid)).data || []);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const cl = claims(req.headers.get("Authorization") || "");
    const uid = String(cl.sub || ""), anon = cl.is_anonymous === true || cl.role !== "authenticated";
    const b = await req.json().catch(() => ({}));
    const act = String(b.action || "");
    if (act === "mine") {
      if (!uid || anon) return json({ owned: [], keys: {}, admin: false, guest: true });
      const own = await ownedOf(uid), all = own.some((o) => o.theme === "*");
      const list = all ? THEMES : own.map((o) => o.theme).filter((t) => THEMES.includes(t));
      const keys: Record<string, string> = {};
      if (list.length) for (const r of (await db.from("theme_keys").select("theme,k").in("theme", list)).data || []) keys[r.theme] = r.k;
      return json({ owned: list, all, keys, admin: await isAdmin(uid) });
    }
    if (act === "checkout") return json({ error: "soon" });
    // everything below is the admin panel
    if (!uid || anon || !(await isAdmin(uid))) return json({ error: "forbidden" }, 403);
    if (act === "lookup") {
      const t = await byCode(b.code);
      if (!t) return json({ error: "notfound" });
      return json({ name: t.name, code: t.code, owned: (await ownedOf(t.uid)).map((o) => o.theme) });
    }
    if (act === "grant" || act === "revoke") {
      const t = await byCode(b.code), th = String(b.theme || "");
      if (!t) return json({ error: "notfound" });
      if (th !== "*" && !THEMES.includes(th)) return json({ error: "theme" });
      if (act === "grant") await db.from("theme_owned").upsert({ user_id: t.uid, theme: th, source: "admin", ref: String(b.note || "").slice(0, 200) || null, granted_by: uid });
      else await db.from("theme_owned").delete().eq("user_id", t.uid).eq("theme", th);
      await db.from("shop_log").insert({ actor: uid, target: t.uid, action: act, theme: th, note: String(b.note || "").slice(0, 200) || null });
      return json({ ok: true, name: t.name, code: t.code, owned: (await ownedOf(t.uid)).map((o) => o.theme) });
    }
    if (act === "recent") {
      const { data } = await db.from("shop_log").select("at,target,action,theme,note").order("id", { ascending: false }).limit(30);
      const ids = [...new Set((data || []).map((r) => r.target).filter(Boolean))];
      const names: Record<string, string> = {}, codes: Record<string, string> = {};
      if (ids.length) {
        for (const p of (await db.from("profiles").select("id,name").in("id", ids)).data || []) names[p.id] = p.name;
        for (const p of (await db.from("players").select("user_id,code").in("user_id", ids)).data || []) codes[p.user_id] = p.code;
      }
      return json({ log: (data || []).map((r) => ({ at: r.at, action: r.action, theme: r.theme, note: r.note, name: names[r.target] || "Pemain", code: codes[r.target] || "" })) });
    }
    return json({ error: "action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
