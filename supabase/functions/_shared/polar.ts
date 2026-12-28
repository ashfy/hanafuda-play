// Polar (card payments in dollars, for buyers outside Indonesia): products, hosted checkout, order status, webhook check.
// Used by polar (checkout, confirm) and polar-notify (webhook). Docs: https://polar.sh/docs
// Sandbox and production are separate worlds with separate tokens. POLAR_PROD=true switches to production;
// the order prefix (HPQ-… = Sandbox test, HPP-… = real money) keeps a test order from ever being taken for a real one.
const PROD = (Deno.env.get("POLAR_PROD") || "false").toLowerCase() === "true";
const T = (Deno.env.get(PROD ? "POLAR_TOKEN" : "POLAR_SANDBOX_TOKEN") || "").trim();
const API = PROD ? "https://api.polar.sh/v1" : "https://sandbox-api.polar.sh/v1";
export const PL_PROD = PROD, PL_ON = !!T, PL_PREFIX = PROD ? "HPP-" : "HPQ-";
const HOOK = `${Deno.env.get("SUPABASE_URL")}/functions/v1/polar-notify`, EVENTS = ["order.paid", "order.refunded"];

type J = Record<string, any>;
// deno-lint-ignore no-explicit-any
type Db = any;
export type Order = { order_id: string; user_id: string; theme: string; amount: number; status: string; items?: string[] | null; raw?: J | null };

/* what is sold in dollars (cents, before tax): packs only, a fee of 5% + $0.50 would eat a single skin */
const pack = (set: string, cards: number[]) => cards.map((c) => `art:${set}-${c}`);
export const USD: Record<string, { n: string; d: string; cents: number; items: string[] }> = {
  "pack:ka2-isc": { n: "Ino-Shika-Chō Pack", d: "3 card skins for Hanafuda Play: Butterflies, Boar and Deer.", cents: 500, items: pack("ka2", [20, 24, 36]) },
  "pack:ka1-goko": { n: "Gokō Pack", d: "5 card skins for Hanafuda Play: Crane, Cherry Curtain, Moon, Rain Man and Phoenix.", cents: 600, items: pack("ka1", [0, 8, 28, 40, 44]) },
  "pack:ka2-tane": { n: "Tane Pack", d: "8 card skins for Hanafuda Play: every animal card, from Bush Warbler to Swallow.", cents: 900, items: pack("ka2", [4, 12, 16, 20, 24, 29, 36, 41]) },
};

/* never let the token travel into a table, a log or an answer */
const clean = (s: unknown) => { const t = String(s ?? ""); return (T ? t.split(T).join("***") : t).slice(0, 300); };
async function call(method: string, path: string, body?: J): Promise<J> {
  const r = await fetch(API + path, {
    method, signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Bearer ${T}`, "Content-Type": "application/json", Accept: "application/json", "Polar-Version": "2026-10" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(clean(`${method} ${path.split("?")[0]} HTTP ${r.status} ${t}`));
  return JSON.parse(t);
}

/* our products and webhook are made in Polar on first use, so nothing has to be typed into its dashboard */
const PRODUCT: Record<string, string> = {};
async function productId(id: string): Promise<string> {
  if (PRODUCT[id]) return PRODUCT[id];
  const u = USD[id], prices = [{ amount_type: "fixed", price_currency: "usd", price_amount: u.cents, tax_behavior: "exclusive" }];
  const list = (await call("GET", "/products/?limit=100&is_archived=false")).items as J[];
  let p = list.find((x) => x.metadata?.hpo === id);
  if (!p) p = await call("POST", "/products/", { name: u.n, description: u.d, prices, metadata: { hpo: id } });
  else if (!p.prices?.some((x: J) => x.amount_type === "fixed" && x.price_currency === "usd" && x.price_amount === u.cents)) p = await call("PATCH", `/products/${p.id}`, { prices });
  return PRODUCT[id] = p.id;
}
let SECRET = "", SECRET_AT = 0;
async function hook(create: boolean): Promise<string> {
  const all = (await call("GET", "/webhooks/endpoints?limit=100")).items as J[];
  let e = all.find((x) => x.url === HOOK);
  if (!e && create) e = await call("POST", "/webhooks/endpoints", { name: "Hanafuda Play", url: HOOK, format: "raw", events: EVENTS });
  // Polar switches an endpoint off after ten failed deliveries in a row
  else if (e && create && !e.enabled) e = await call("PATCH", `/webhooks/endpoints/${e.id}`, { enabled: true });
  if (e && !e.secret) e = await call("GET", `/webhooks/endpoints/${e.id}`);
  SECRET_AT = Date.now();
  if (!e?.secret) console.error("polar hook", JSON.stringify({ n: all.length, found: !!e, secret: typeof e?.secret, std: e?.uses_standard_webhook_signature }));
  return SECRET = String(e?.secret || "");
}

export type Bill = { checkout: string; url: string; expired: string };
export async function plCreate(ref: string, id: string, back: string): Promise<{ bill?: Bill; err?: string }> {
  try {
    if (!SECRET) await hook(true);
    const c = await call("POST", "/checkouts/", { products: [await productId(id)], currency: "usd", allow_discount_codes: false, metadata: { order_id: ref }, success_url: back, return_url: back });
    if (!/^https:\/\//.test(String(c.url)) || c.currency !== "usd" || c.net_amount !== USD[id].cents) return { err: "jawaban checkout tidak cocok" };
    return { bill: { checkout: c.id, url: c.url, expired: c.expires_at } };
  } catch (e) { delete PRODUCT[id]; return { err: clean((e as Error).message) }; }
}

const HMAC = { name: "HMAC", hash: "SHA-256" };
const unb64 = (s: string) => { try { return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); } catch { return null; } };
async function signed(body: string, h: Headers, secret: string) {
  const id = h.get("webhook-id"), ts = Number(h.get("webhook-timestamp")), msg = new TextEncoder().encode(`${id}.${ts}.${body}`);
  if (!id || !secret || !(Math.abs(Date.now() / 1000 - ts) < 300)) return false;
  // like Polar's own SDK: the key is the whole secret as text (Polar's scheme) or its decoded base64 (Standard Webhooks)
  for (const key of [new TextEncoder().encode(secret), unb64(secret.replace(/^whsec_/, ""))]) {
    if (!key?.length) continue;
    const k = await crypto.subtle.importKey("raw", key, HMAC, false, ["verify"]);
    for (const s of (h.get("webhook-signature") || "").split(" ")) {
      const sig = s.startsWith("v1,") ? unb64(s.slice(3)) : null;
      if (sig && await crypto.subtle.verify("HMAC", k, sig, msg)) return true;
    }
  }
  return false;
}
/* the secret is read from Polar, again at most once a minute when it does not fit (it may have been reset) */
export async function plVerify(body: string, h: Headers): Promise<boolean> {
  if (SECRET && await signed(body, h, SECRET)) return true;
  if (!h.get("webhook-signature") || Date.now() - SECRET_AT < 60000) return false;
  await hook(false);
  if (await signed(body, h, SECRET)) return true;
  // the shape of the secret only, never the secret
  console.error("polar-notify signature", JSON.stringify({ len: SECRET.length, whsec: SECRET.startsWith("whsec_"), b64: !!unb64(SECRET.replace(/^whsec_/, "")), v1: (h.get("webhook-signature") || "").startsWith("v1,"), age: Math.round(Date.now() / 1000 - Number(h.get("webhook-timestamp"))) }));
  return false;
}

/* the truth about one checkout, asked with our own token; null = Polar gave no usable answer */
async function plStatus(checkout: string): Promise<{ st: string; ok: boolean; net: number; raw: J } | null> {
  try {
    const o = ((await call("GET", `/orders/?limit=10&checkout_id=${encodeURIComponent(checkout)}`)).items as J[]).find((x) => x.checkout_id === checkout);
    if (o) {
      // a partial refund keeps the items: only a full refund takes them back
      const st = o.status === "refunded" ? "refunded" : o.paid ? "paid" : "pending";
      return { st, ok: o.currency === "usd", net: Number(o.net_amount), raw: { st: o.status, polar: o.id, net: o.net_amount, tax: o.tax_amount, total: o.total_amount, fee: o.platform_fee_amount, refunded: o.refunded_amount } };
    }
    const c = await call("GET", `/checkouts/${encodeURIComponent(checkout)}`);
    return { st: ({ expired: "expire", failed: "failure" } as Record<string, string>)[c.status] || "pending", ok: true, net: 0, raw: { st: c.status } };
  } catch (e) { console.error("polar", clean((e as Error).message)); return null; }
}

/* unlock on payment, take back on refund. Safe to run twice (webhook and browser often arrive together). */
export async function plApply(db: Db, o: Order): Promise<{ status: string; theme: string }> {
  const out = (status: string) => ({ status, theme: o.theme });
  const items = o.items || [], id = o.raw?.bill?.checkout;
  if (!o.order_id.startsWith(PL_PREFIX) || !id || !items.length) return out(o.status); // made in the other mode, or never reached Polar
  const s = await plStatus(id);
  if (!s) return out(o.status);
  const now = new Date().toISOString(), tag = PROD ? "Polar" : "Polar Sandbox";
  const must = async (p: PromiseLike<{ error: unknown; data?: unknown }>) => { const r = await p; if (r.error) throw new Error("db"); return r.data as J[] | null; };
  const set = (st: string, not: string[]) => must(db.from("shop_orders").update({ status: st, updated_at: now, raw: { ...(o.raw || {}), last: s.raw }, ...(st === "paid" ? { paid_at: now } : {}) }).eq("order_id", o.order_id).not("status", "in", `(${not.join(",")})`).select("order_id"));
  const log = (action: string, note: string) => db.from("shop_log").insert({ actor: o.user_id, target: o.user_id, action, theme: o.theme, note });
  if (s.st === "paid") {
    if (o.status === "refunded") return out("refunded");
    if (!s.ok || !(s.net >= o.amount)) return out("amount_mismatch");
    if (o.status !== "paid") {
      // items first: if this fails the order stays unpaid here and the next check tries again
      await must(db.from("theme_owned").upsert(items.map((t) => ({ user_id: o.user_id, theme: t, source: "polar", ref: o.order_id })), { onConflict: "user_id,theme", ignoreDuplicates: true }));
      if ((await set("paid", ["paid", "refunded"]))?.length) await log("grant", `${tag} ${o.order_id} · $${(o.amount / 100).toFixed(2)}`);
    }
    return out("paid");
  }
  if (s.st === "refunded") {
    if (o.status !== "refunded") {
      await must(db.from("theme_owned").delete().eq("user_id", o.user_id).in("theme", items).eq("ref", o.order_id));
      if ((await set("refunded", ["refunded"]))?.length) await log("revoke", `Refund ${tag} ${o.order_id}`);
    }
    return out("refunded");
  }
  if (s.st !== "pending" && o.status === "pending") await set(s.st, ["paid", "refunded"]);
  return out(o.status === "paid" ? "paid" : s.st);
}
