// Hanafuda Play Online — Meta Conversions API relay + settings for Developer → Pixel & CAPI (#pixel).
// verify_jwt is off because visitors without an account send events too: "ev" only accepts a fixed list of
// events from our own site, and get/set/test check the user's token and shop_admins here.
// The access token is write-only: it is never sent back to a browser, also not inside Meta's error texts.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const GRAPH = "https://graph.facebook.com/v25.0";
const SITE = "https://hanafudaplay.com/";
const PAY_PROD = (Deno.env.get("WIJAYAPAY_PROD") || "false").toLowerCase() === "true";
const ORIGINS = ["https://hanafudaplay.com", "https://www.hanafudaplay.com"];
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const EVENTS = ["PageView", "ViewContent", "CompleteRegistration", "InitiateCheckout", "Purchase", "TutorialDone", "StartMatch"];

type Cfg = {
  pixel_id: string; token: string; test_code: string; pixel_on: boolean; capi_on: boolean; ipv6: boolean; skip_eu: boolean;
  last_ok: string | null; last_err: string | null; last_err_at: string | null;
};
let CFG: Cfg | null = null, cfgAt = 0, okAt = 0, errAt = 0;
async function cfg(fresh = false): Promise<Cfg> {
  if (!CFG || fresh || Date.now() - cfgAt > 30000) {
    const { data, error } = await db.from("capi_config").select("*").eq("id", 1).single();
    if (error) throw new Error("config");
    CFG = data as Cfg; cfgAt = Date.now();
  }
  return CFG;
}
const view = (c: Cfg) => ({
  pixel_id: c.pixel_id, has_token: !!c.token, test_code: c.test_code, pixel_on: c.pixel_on, capi_on: c.capi_on,
  ipv6: c.ipv6, skip_eu: c.skip_eu, last_ok: c.last_ok, last_err: c.last_err, last_err_at: c.last_err_at, sandbox: !PAY_PROD,
});

/* ---------- visitor address ---------- */
const isV4 = (s: string) => /^(\d{1,3})(\.\d{1,3}){3}$/.test(s) && s.split(".").every((x) => +x < 256);
// public IPv6 only (2000::/3); URL parsing does the full syntax check
const isV6 = (s: string) => {
  if (!/^[23][0-9a-f]{3}:[0-9a-f:]{2,36}$/i.test(s)) return false;
  try { new URL(`http://[${s}]/`); return true; } catch { return false; }
};
function addr(req: Request, given: unknown, v6: boolean): string {
  const seen = (req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0] || "").trim();
  if (isV6(seen)) return seen;
  const g = String(given || "").trim();
  if (v6 && isV6(g)) return g;
  return isV4(seen) ? seen : "";
}

/* ---------- sending ---------- */
const clean = (s: string, c: Cfg) => (c.token ? s.split(c.token).join("***") : s).replace(/EAA[0-9A-Za-z]{10,}/g, "***").slice(0, 300);
async function send(c: Cfg, ev: Record<string, unknown>, testCode: string) {
  const r = await fetch(`${GRAPH}/${c.pixel_id}/events`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: [ev], access_token: c.token, ...(testCode ? { test_event_code: testCode } : {}) }),
    signal: AbortSignal.timeout(8000),
  });
  const j = await r.json().catch(() => ({})) as Record<string, any>;
  if (r.ok && Number(j.events_received) > 0) return { ok: true, n: Number(j.events_received), err: "" };
  const e = j.error || {};
  return { ok: false, n: 0, err: clean([e.error_user_msg || e.message || `HTTP ${r.status}`, e.code ? `(kode ${e.code})` : ""].join(" ").trim(), c) };
}
// health shown in the menu; at most one write per minute each
async function note(ok: boolean, err: string, force = false) {
  const now = Date.now(), iso = new Date(now).toISOString();
  if (ok && (force || now - okAt > 60000)) { okAt = now; await db.from("capi_config").update({ last_ok: iso }).eq("id", 1); }
  if (!ok && (force || now - errAt > 60000)) { errAt = now; await db.from("capi_config").update({ last_err: err, last_err_at: iso }).eq("id", 1); }
}
const sha = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, "0")).join("");

// 40 events a minute per address, counted per running instance
const HITS = new Map<string, { n: number; t: number }>();
function tooMany(k: string) {
  const now = Date.now();
  if (HITS.size > 5000) HITS.clear();
  const h = HITS.get(k);
  if (!h || now - h.t > 60000) { HITS.set(k, { n: 1, t: now }); return false; }
  return ++h.n > 40;
}

async function dbRate(k: string, max: number) {
  const { data, error } = await db.rpc("capi_rate", { p_key: k, p_max: max });
  return error ? true : data !== false;
}

async function adminOf(req: Request): Promise<string | null> {
  const t = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!t) return null;
  const { data, error } = await db.auth.getUser(t);
  if (error || !data.user) return null;
  const { data: a } = await db.from("shop_admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  return a ? data.user.id : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const raw = await req.text();
    if (raw.length > 4000) return json({ error: "size" }, 413);
    let b: Record<string, any> = {};
    try { b = JSON.parse(raw) || {}; } catch { return json({ error: "json" }, 400); }
    const act = String(b.action || ""), ua = (req.headers.get("user-agent") || "").slice(0, 500);

    if (act === "ev") {
      if (!ORIGINS.includes(req.headers.get("origin") || "")) return json({ error: "origin" }, 403);
      const c = await cfg();
      if (!c.capi_on || !c.pixel_id || !c.token) return json({ off: true });
      const name = String(b.n || ""), id = String(b.id || ""), ip = addr(req, b.ip6, c.ipv6);
      if (!EVENTS.includes(name) || !/^[A-Za-z0-9._-]{6,64}$/.test(id) || !ua) return json({ error: "event" }, 400);
      const who = (req.headers.get("x-forwarded-for") || "").split(",")[0] || ip;
      if (tooMany(who)) return json({ error: "rate" }, 429);
      // same limit counted in the database, so it holds across every running instance; the address is stored only as a hash, kept 5 minutes
      if (!(await dbRate("ip:" + (await sha(who)).slice(0, 32), 40)) || !(await dbRate("all", 600))) return json({ error: "rate" }, 429);
      let time = Math.floor(Date.now() / 1000), eid = id;
      const cd: Record<string, unknown> = {};
      if (/^[A-Za-z0-9:*_-]{1,60}$/.test(String(b.item || ""))) { cd.content_ids = [String(b.item)]; cd.content_type = "product"; }
      if (name === "Purchase") {
        // amount and status come from our own order table, never from the browser
        const { data: o } = await db.from("shop_orders").select("order_id,status,cur,amount,theme,paid_at").eq("order_id", String(b.order || "")).maybeSingle();
        if (!o || o.status !== "paid") return json({ error: "order" }, 400);
        if ((!/^HP[WP]-/.test(o.order_id) || !o.amount) && !c.test_code) return json({ sandbox: true }); // a sandbox or 100% off test order is not a real sale
        time = Math.floor(Date.parse(o.paid_at || "") / 1000) || time;
        if (Date.now() / 1000 - time > 6 * 86400) return json({ old: true });
        eid = o.order_id;
        Object.assign(cd, { value: o.cur === "usd" ? o.amount / 100 : o.amount, currency: o.cur === "usd" ? "USD" : "IDR", content_ids: [o.theme], content_type: "product" });
      }
      const ud: Record<string, unknown> = { client_user_agent: ua };
      if (ip) ud.client_ip_address = ip;
      if (/^fb\.\d\.\d{10,13}\.\d{1,20}$/.test(String(b.fbp || ""))) ud.fbp = b.fbp;
      if (/^fb\.\d\.\d{10,13}\.[A-Za-z0-9_-]{1,400}$/.test(String(b.fbc || ""))) ud.fbc = b.fbc;
      if (/^[a-z0-9]{6,40}$/.test(String(b.vid || ""))) ud.external_id = [await sha(String(b.vid))];
      const r = await send(c, { event_name: name, event_time: time, event_id: eid, action_source: "website", event_source_url: SITE, user_data: ud, ...(Object.keys(cd).length ? { custom_data: cd } : {}) }, c.test_code);
      await note(r.ok, r.err);
      return json({ ok: r.ok, ...(name === "Purchase" ? { value: cd.value, currency: cd.currency, eid } : {}) });
    }

    const uid = await adminOf(req);
    if (!uid) return json({ error: "admin" }, 403);
    if (act === "get") return json({ ...view(await cfg(true)), ip: addr(req, b.ip6, true) });
    if (act === "set") {
      const c = await cfg(true), up: Record<string, unknown> = {};
      const pid = String(b.pixel_id ?? c.pixel_id).trim(), tok = String(b.token || "").trim(), tc = String(b.test_code ?? c.test_code).trim();
      if (pid && !/^\d{8,20}$/.test(pid)) return json({ error: "pixel_id" });
      if (tok && !/^[A-Za-z0-9_-]{40,600}$/.test(tok)) return json({ error: "token" });
      if (tc && !/^[A-Za-z0-9_-]{3,40}$/.test(tc)) return json({ error: "test_code" });
      const has = b.del_token === true ? "" : tok || c.token;
      for (const k of ["pixel_on", "capi_on", "ipv6", "skip_eu"] as const) up[k] = typeof b[k] === "boolean" ? b[k] : c[k];
      if (up.pixel_on && !pid) return json({ error: "need_pixel" });
      if (b.del_token === true) up.capi_on = false;
      if (up.capi_on && (!pid || !has)) return json({ error: "need_token" });
      Object.assign(up, { pixel_id: pid, token: has, test_code: tc, updated_at: new Date().toISOString(), updated_by: uid });
      if (tok || pid !== c.pixel_id) Object.assign(up, { last_ok: null, last_err: null, last_err_at: null });
      const { error } = await db.from("capi_config").update(up).eq("id", 1);
      if (error) return json({ error: "save" });
      return json(view(await cfg(true)));
    }
    if (act === "test") {
      const c = await cfg(true);
      if (!c.pixel_id || !c.token) return json({ error: "need_token" });
      if (!c.test_code) return json({ error: "need_code" }); // without it the test would count as real data
      const ip = addr(req, b.ip6, c.ipv6);
      const r = await send(c, {
        event_name: "PageView", event_time: Math.floor(Date.now() / 1000), event_id: "uji-" + crypto.randomUUID(), action_source: "website", event_source_url: SITE,
        user_data: { client_user_agent: ua || "Mozilla/5.0", ...(ip ? { client_ip_address: ip } : {}) },
      }, c.test_code);
      await note(r.ok, r.err, true);
      return json({ ok: r.ok, err: r.err, ip });
    }
    return json({ error: "action" }, 400);
  } catch (e) {
    console.error("capi", (e as Error).name);
    return json({ error: "server" }, 500);
  }
});
