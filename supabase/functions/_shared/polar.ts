// Polar (card payments in dollars, for buyers outside Indonesia): products, hosted checkout, order status.
// Used by polar (checkout, confirm), polar-notify (webhook) and shop (prices for the page, confirm, recheck). Docs: https://polar.sh/docs
// Sandbox and production are separate worlds, each with its own token. The order prefix says which one an order lives in
// (HPQ-… = Sandbox test, HPP-… = real money), so a test order can never be taken for a real one.
const env = (k: string) => (Deno.env.get(k) || "").trim();
type Side = { live: boolean; token: string; api: string; prefix: string; hooked: boolean; products: Record<string, string>; free: string };
const TEST: Side = { live: false, token: env("POLAR_SANDBOX_TOKEN"), api: "https://sandbox-api.polar.sh/v1", prefix: "HPQ-", hooked: false, products: {}, free: "" };
const LIVE: Side = { live: true, token: env("POLAR_TOKEN"), api: "https://api.polar.sh/v1", prefix: "HPP-", hooked: false, products: {}, free: "" };
export const plSide = (live: boolean) => live ? LIVE : TEST;
export const plOn = (live: boolean) => !!plSide(live).token;
export const isPl = (id: string) => /^HP[PQ]-/.test(id);
/* players can buy in dollars only when the secret POLAR_OPEN is "on" (or an ISO time that has passed); admins always can */
const OPEN = env("POLAR_OPEN").toLowerCase();
export const plPublic = () => plOn(true) && (OPEN === "on" || Date.now() >= Date.parse(OPEN));
const HOOK = `${Deno.env.get("SUPABASE_URL")}/functions/v1/polar-notify`, EVENTS = ["order.paid", "order.refunded"];

type J = Record<string, any>;
// deno-lint-ignore no-explicit-any
type Db = any;
export type Order = { order_id: string; user_id: string; theme: string; amount: number; status: string; items?: string[] | null; raw?: J | null };

/* duel pets (pet.js), $6 each: Zaenal, 30 Dec 2026 */
const pet = (k: string, n: string, d: string) => ({ [`pet:${k}`]: { n: `${n} (duel pet)`, d: `${d} A 3D pet for your duel table in Hanafuda Play.`, cents: 600, items: [`pet:${k}`] } });
/* what is sold in dollars (cents, before tax): packs and pets only, a fee of 5% + $0.50 would eat a single skin.
   Zaenal, 28 Dec 2026: what is left after fees must be about 3× what the rupiah price leaves (Rp18,420 per dollar that week) */
const pack = (set: string, cards: number[]) => cards.map((c) => `art:${set}-${c}`);
export const USD: Record<string, { n: string; d: string; cents: number; items: string[] }> = {
  "pack:ka2-isc": { n: "Ino-Shika-Chō Pack", d: "3 card skins for Hanafuda Play: Butterflies, Boar and Deer.", cents: 800, items: pack("ka2", [20, 24, 36]) },
  "pack:ka1-goko": { n: "Gokō Pack", d: "5 card skins for Hanafuda Play: Crane, Cherry Curtain, Moon, Rain Man and Phoenix.", cents: 1200, items: pack("ka1", [0, 8, 28, 40, 44]) },
  "pack:ka2-tane": { n: "Tane Pack", d: "8 card skins for Hanafuda Play: every animal card, from Bush Warbler to Swallow.", cents: 1900, items: pack("ka2", [4, 12, 16, 20, 24, 29, 36, 41]) },
  ...pet("naga", "Ryūsei", "A little dragon that breathes fire."),
  ...pet("homura", "Homura", "A phoenix with glowing wings."),
  ...pet("mikazuki", "Mikazuki", "A moon rabbit that pounds mochi."),
  ...pet("kaede", "Kaede", "A deer among falling maple leaves."),
  ...pet("chitose", "Chitose", "A crane that dances with open wings."),
  ...pet("shigure", "Shigure", "A frog with a paper umbrella."),
  ...pet("shion", "Shion", "A flying squirrel with a wisteria sprig."),
  ...pet("koki", "Kōki", "A golden kirin with a glowing mane."),
  ...pet("mamori", "Mamori", "A komainu that guards your table."),
};

/* never let a token travel into a table, a log or an answer */
const clean = (s: unknown) => { let t = String(s ?? ""); for (const x of [TEST.token, LIVE.token]) if (x) t = t.split(x).join("***"); return t.slice(0, 300); };
async function call(w: Side, method: string, path: string, body?: J): Promise<J> {
  const r = await fetch(w.api + path, {
    method, signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Bearer ${w.token}`, "Content-Type": "application/json", Accept: "application/json", "Polar-Version": "2026-10" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(clean(`${method} ${path.split("?")[0]} HTTP ${r.status} ${t}`));
  return JSON.parse(t);
}

/* our products, webhook and test discount are made in Polar on first use, so nothing has to be typed into its dashboard */
async function productId(w: Side, id: string): Promise<string> {
  if (w.products[id]) return w.products[id];
  const list = (await call(w, "GET", "/products/?limit=100&is_archived=false")).items as J[];
  const make = async (k: string) => {
    const u = USD[k], prices = [{ amount_type: "fixed", price_currency: "usd", price_amount: u.cents, tax_behavior: "exclusive" }];
    let p = list.find((x) => x.metadata?.hpo === k);
    if (!p) p = await call(w, "POST", "/products/", { name: u.n, description: u.d, prices, metadata: { hpo: k } });
    else if (!p.prices?.some((x: J) => x.amount_type === "fixed" && x.price_currency === "usd" && x.price_amount === u.cents)) p = await call(w, "PATCH", `/products/${p.id}`, { prices });
    w.products[k] = p.id;
  };
  await Promise.all(Object.keys(USD).map(make));
  return w.products[id];
}
async function hook(w: Side) {
  const e = ((await call(w, "GET", "/webhooks/endpoints?limit=100")).items as J[]).find((x) => x.url === HOOK);
  if (!e) await call(w, "POST", "/webhooks/endpoints", { name: "Hanafuda Play", url: HOOK, format: "raw", events: EVENTS });
  // Polar switches an endpoint off after ten failed deliveries in a row
  else if (!e.enabled) await call(w, "PATCH", `/webhooks/endpoints/${e.id}`, { enabled: true });
  w.hooked = true;
}
/* 100% off without a code, so only our server can put it on a checkout: the way to try the real account without a real card */
async function freeId(w: Side): Promise<string> {
  if (w.free) return w.free;
  const d = ((await call(w, "GET", "/discounts/?limit=100")).items as J[]).find((x) => x.metadata?.hpo === "uji-gratis") ||
    await call(w, "POST", "/discounts/", { name: "Developer test (100% off)", type: "percentage", basis_points: 10000, duration: "once", metadata: { hpo: "uji-gratis" } });
  return w.free = d.id;
}

export type Bill = { checkout: string; url: string; expired: string };
export async function plCreate(o: { ref: string; id: string; amount: number; live: boolean; free: boolean; back: string }): Promise<{ bill?: Bill; err?: string }> {
  const w = plSide(o.live);
  try {
    const [product, discount] = await Promise.all([productId(w, o.id), o.free ? freeId(w) : "", w.hooked ? null : hook(w)]);
    const c = await call(w, "POST", "/checkouts/", { products: [product], currency: "usd", allow_discount_codes: false, ...(discount ? { discount_id: discount } : {}), metadata: { order_id: o.ref }, success_url: o.back, return_url: o.back });
    if (!/^https:\/\//.test(String(c.url)) || c.currency !== "usd" || c.net_amount !== o.amount) return { err: "jawaban checkout tidak cocok" };
    return { bill: { checkout: c.id, url: c.url, expired: c.expires_at } };
  } catch (e) { w.products = {}; w.free = ""; return { err: clean((e as Error).message) }; }
}

/* the truth about one checkout, asked with our own token; null = Polar gave no usable answer */
async function plStatus(w: Side, checkout: string): Promise<{ st: string; ok: boolean; net: number; raw: J } | null> {
  try {
    const o = ((await call(w, "GET", `/orders/?limit=10&checkout_id=${encodeURIComponent(checkout)}`)).items as J[]).find((x) => x.checkout_id === checkout);
    if (o) {
      // a partial refund keeps the items: only a full refund takes them back
      const st = o.status === "refunded" ? "refunded" : o.paid ? "paid" : "pending";
      return { st, ok: o.currency === "usd", net: Number(o.net_amount), raw: { st: o.status, polar: o.id, net: o.net_amount, tax: o.tax_amount, total: o.total_amount, fee: o.platform_fee_amount, refunded: o.refunded_amount } };
    }
    const c = await call(w, "GET", `/checkouts/${encodeURIComponent(checkout)}`);
    return { st: ({ expired: "expire", failed: "failure" } as Record<string, string>)[c.status] || "pending", ok: true, net: 0, raw: { st: c.status } };
  } catch (e) { console.error("polar", clean((e as Error).message)); return null; }
}

/* unlock on payment, take back on refund. Safe to run twice (webhook and browser often arrive together). */
export async function plApply(db: Db, o: Order): Promise<{ status: string; theme: string }> {
  const out = (status: string) => ({ status, theme: o.theme });
  const items = o.items || [], id = o.raw?.bill?.checkout;
  const w = plSide(o.order_id.startsWith(LIVE.prefix));
  if (!isPl(o.order_id) || !w.token || !id || !items.length) return out(o.status);
  const s = await plStatus(w, id);
  if (!s) return out(o.status);
  const now = new Date().toISOString(), tag = w.live ? "Polar" : "Polar Sandbox";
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
