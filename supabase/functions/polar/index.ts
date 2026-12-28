// Hanafuda Play Online — dollar payments through Polar's hosted checkout. For now shop admins only (Developer → Uji bayar dolar).
// Kept apart from "shop" so that work on it can't touch the QRIS shop. Deploy with verify_jwt on: the gateway checks the token.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { PL_ON, PL_PREFIX, PL_PROD, plApply, plCreate, USD } from "../_shared/polar.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const BACK = "https://hanafudaplay.com/#ujidolar";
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
    if (!(await db.from("shop_admins").select("user_id").eq("user_id", uid).maybeSingle()).data) return json({ error: "soon" });
    if (!PL_ON) return json({ error: "not_configured" });
    const b = await req.json().catch(() => ({}));
    if (b.action === "checkout") {
      const th = String(b.theme || ""), u = Object.hasOwn(USD, th) ? USD[th] : null;
      if (!u) return json({ error: "theme" });
      if (PL_PROD) { // a Sandbox test may "buy" the same thing again
        const { data } = await db.from("theme_owned").select("theme").eq("user_id", uid).in("theme", u.items);
        if ((data || []).length >= u.items.length) return json({ error: "owned" });
      }
      const ref = `${PL_PREFIX}${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      const ins = await db.from("shop_orders").insert({ order_id: ref, user_id: uid, theme: th, cur: "usd", amount: u.cents, pay_type: "polar", items: u.items });
      if (ins.error) return json({ error: "gateway" });
      const c = await plCreate(ref, th, BACK);
      const up = await db.from("shop_orders").update({ ...(c.bill ? { raw: { bill: c.bill } } : { status: "error", raw: { err: c.err } }), updated_at: new Date().toISOString() }).eq("order_id", ref);
      // without the saved checkout id a payment could not be matched to this order: don't send the buyer there
      if (!c.bill || up.error) return json({ error: "gateway", detail: c.err });
      return json({ order_id: ref, url: c.bill.url, test: !PL_PROD });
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
