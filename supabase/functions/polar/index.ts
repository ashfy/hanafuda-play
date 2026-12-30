// Hanafuda Play Online — dollar payments through Polar's hosted checkout. Closed to players until the secret POLAR_OPEN is "on";
// admins can always use it (Developer → Uji bayar dolar: Sandbox, or the real account with 100% off). Deploy with verify_jwt on: the gateway checks the token.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { plApply, plCreate, plOn, plPublic, plSide, USD } from "../_shared/polar.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const SITE = "https://hanafudaplay.com/";
function claims(auth: string): Record<string, unknown> {
  try {
    const p = auth.replace(/^Bearer\s+/i, "").split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(p.padEnd(Math.ceil(p.length / 4) * 4, "=")));
  } catch { return {}; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const cl = claims(req.headers.get("Authorization") || ""), uid = String(cl.sub || "");
    if (!uid || cl.is_anonymous === true || cl.role !== "authenticated") return json({ error: "login" });
    const b = await req.json().catch(() => ({}));
    if (b.action === "checkout") {
      const admin = !!(await db.from("shop_admins").select("user_id").eq("user_id", uid).maybeSingle()).data;
      const test = b.mode === "test", free = b.mode === "free", live = !test;
      if (test || free ? !admin : !(admin || plPublic())) return json({ error: "soon" });
      if (!plOn(live)) return json({ error: "not_configured" });
      const th = String(b.theme || ""), u = Object.hasOwn(USD, th) ? USD[th] : null;
      if (!u) return json({ error: "theme" });
      const amount = free ? 0 : u.cents, prefix = plSide(live).prefix;
      if (live && !free) { // a test may "buy" the same thing again
        const [own, cat, pend] = await Promise.all([
          db.from("theme_owned").select("theme").eq("user_id", uid).in("theme", u.items),
          db.from("shop_catalog").select("hidden").eq("id", th).maybeSingle(),
          db.from("shop_orders").select("order_id,theme,amount,raw").eq("user_id", uid).eq("status", "pending").like("order_id", `${prefix}%`).gt("created_at", new Date(Date.now() - 36e5).toISOString()).order("created_at", { ascending: false }).limit(20),
        ]);
        if (own.error || cat.error || pend.error) return json({ error: "gateway" });
        if (own.data.length >= u.items.length) return json({ error: "owned" });
        // pets stay closed until they are switched on in Dashboard Toko (a catalog row with hidden = false); admins may try them before
        if (th.startsWith("pet:") ? !admin && cat.data?.hidden !== false : cat.data?.hidden) return json({ error: "hidden" });
        // palace pets: only after beating the Emperor / the six guards in Story (same rule as storyOf in shop)
        if ((th === "pet:koki" || th === "pet:mamori") && !admin) {
          const sv = await db.from("saves").select("data").eq("user_id", uid).maybeSingle();
          if (sv.error) return json({ error: "gateway" });
          const st = ((sv.data?.data || {}) as Record<string, any>)["kk-story"] || {}, m = st.m || {}, k = Array.isArray(st.k) ? st.k : [];
          const won = (a: number, z: number) => { for (let i = a; i < z; i++) if (!(Number(k[i]) > 0)) return false; return true; };
          const dojos = Array.from({ length: 12 }, (_, i) => Number((m[i] || [])[3]) > 0).every(Boolean);
          if (!dojos || !(th === "pet:koki" ? won(6, 7) : won(0, 6))) return json({ error: "locked" });
        }
        // going back from the payment page and trying again opens the same checkout, as long as there is time left to pay it
        const old = pend.data.find((o) => o.theme === th && o.amount === amount && o.raw?.bill?.url && Date.parse(o.raw.bill.expired) - Date.now() > 10 * 60000);
        if (old) return json({ order_id: old.order_id, url: old.raw.bill.url, test: false });
        if (pend.data.length >= 10) return json({ error: "many" });
      }
      const ref = `${prefix}${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      const ins = await db.from("shop_orders").insert({ order_id: ref, user_id: uid, theme: th, cur: "usd", amount, pay_type: "polar", items: u.items });
      if (ins.error) return json({ error: "gateway" });
      const c = await plCreate({ ref, id: th, amount, live, free, back: SITE + (test || free ? "#ujidolar" : "#toko") });
      const up = await db.from("shop_orders").update({ ...(c.bill ? { raw: { bill: c.bill } } : { status: "error", raw: { err: c.err } }), updated_at: new Date().toISOString() }).eq("order_id", ref);
      // without the saved checkout id a payment could not be matched to this order: don't send the buyer there
      if (!c.bill || up.error) return json({ error: "gateway", ...(admin ? { detail: c.err } : {}) });
      return json({ order_id: ref, url: c.bill.url, test });
    }
    if (b.action === "confirm") {
      const { data: o } = await db.from("shop_orders").select("*").eq("user_id", uid).eq("order_id", String(b.order_id || "")).maybeSingle();
      if (!o) return json({ status: "unknown" });
      return json({ order_id: o.order_id, ...(await plApply(db, o)) });
    }
    return json({ error: "action" });
  } catch (e) {
    console.error("polar", (e as Error).message);
    return json({ error: "server" }, 500);
  }
});
