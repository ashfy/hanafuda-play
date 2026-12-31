// Hanafuda Play Online — card themes: who owns which theme, the keys that
// unlock the encrypted full-quality card art, and a small admin panel.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { isWp, WP_ON, WP_PREFIX, WP_PROD, wpApply, wpCreate } from "../_shared/wijaya.ts";
import { isPl, plApply, plOn, plPublic, USD } from "../_shared/polar.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const THEMES = ["malam", "minimal", "ukiyoe", "pop", "kertas", "imut", "komik", "komikklasik", "lofi", "kontemporer", "flora", "ukiyoewashi"];
function claims(auth: string): Record<string, unknown> {
  try {
    const p = auth.replace(/^Bearer\s+/i, "").split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(p.padEnd(Math.ceil(p.length / 4) * 4, "=")));
  } catch { return {}; }
}
const isAdmin = async (uid: string) => !!(await db.from("shop_admins").select("user_id").eq("user_id", uid).maybeSingle()).data;
const byCode = async (code: string) => {
  const c = String(code || "").replace(/\D/g, "");
  if (!c) return null;
  const { data } = await db.from("players").select("user_id,pid").eq("pid", c).maybeSingle();
  if (!data) return null;
  const { data: p } = await db.from("profiles").select("name").eq("id", data.user_id).maybeSingle();
  return { uid: data.user_id as string, code: data.pid as string, name: (p?.name as string) || "Pemain" };
};
/* ---------- Midtrans: checkout is off; only the status of old orders is still read ---------- */
const MT_KEY = Deno.env.get("MIDTRANS_SERVER_KEY") || "";
const MT_PROD = (Deno.env.get("MIDTRANS_PROD") || "false").toLowerCase() === "true";
const MT_API = MT_PROD ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com";
const MT_AUTH = "Basic " + btoa(MT_KEY + ":");
/* prices live on the server so the browser cannot change them: [one theme, all themes] */
const PRICE_IDR = [49000, 249000];
/* card artworks, sold one by one or in packs: product ids "art:<set>-<card>" and "pack:<set>-<name>" */
const ART_SETS: Record<string, { n: string; cards: number[] }> = { ka1: { n: "Komik Aksi #1", cards: [0, 8, 28, 32, 40, 44] }, ka2: { n: "Komik Aksi #2 · Tane", cards: [4, 12, 16, 20, 24, 29, 36, 41] } };
const ART_NAMES: Record<number, string> = { 0: "Bangau", 8: "Tirai Sakura", 28: "Bulan", 32: "Sake", 40: "Orang Hujan", 44: "Phoenix", 4: "Uguisu", 12: "Kukuk", 16: "Jembatan", 20: "Kupu-kupu", 24: "Babi Hutan", 29: "Angsa", 36: "Rusa", 41: "Walet" };
const PACKS: Record<string, { n: string; set: string; cards: number[]; price: number }> = {
  "pack:ka1-goko": { n: "Paket Gokō", set: "ka1", cards: [0, 8, 28, 40, 44], price: 59000 },
  "pack:ka2-isc": { n: "Paket Ino-Shika-Chō", set: "ka2", cards: [20, 24, 36], price: 39000 },
  "pack:ka2-tane": { n: "Paket Tane", set: "ka2", cards: [4, 12, 16, 20, 24, 29, 36, 41], price: 99000 },
};
const ART_PRICE = 15000;
/* 3D pets for the duel table (pet.js), sold one by one: Rp29.000 (Zaenal, 30 Dec 2026). Closed to players until switched on in
   Dashboard Toko (a catalog row with hidden = false); admins may buy them before to test. */
const PETS: Record<string, string> = { "pet:naga": "Ryūsei (naga)", "pet:homura": "Homura (Hōō)", "pet:mikazuki": "Mikazuki (kelinci bulan)", "pet:kaede": "Kaede (rusa)", "pet:chitose": "Chitose (bangau)", "pet:shigure": "Shigure (katak berpayung)", "pet:shion": "Shion (momonga)", "pet:koki": "Kōki (Kirin)", "pet:mamori": "Mamori (komainu)" };
const PET_PRICE = 29000;
const isPet = (p: string) => Object.hasOwn(PETS, p);
// reward skins: never sold, granted by the database trigger arena_hikari_reward when a player reaches Hikari in Arena Musim (admin grant still works)
// Story: the washi Ukiyo-e theme (STORY_THEME, never sold, kept out of THEMES) is the reward for the 12 dojos; beating the
// Emperor (Istana Kaisar, duel 7: story.k[6]) gives its special crane skin art:kaibangau-0, granted by "mine" from the synced
// save. The 6 palace guards open the washi theme two months at a time: action "kaisar" hands out the keys of
// themes/washi/g<g>.bin (kai:washi-<g>) for the duels reached (also for players whose theme key is not synced yet).
const REWARD_ARTS = ["art:ameninja-40", "art:amesamurai-40", "art:ameshogun-40", "art:kaibangau-0"], KAISAR_ART = "art:kaibangau-0", KAISAR_THEME = "washi";
const ARTS = [...Object.entries(ART_SETS).flatMap(([k, v]) => v.cards.map((c) => `art:${k}-${c}`)), ...REWARD_ARTS];
/* skins & packs uploaded from Developer → Dashboard Toko (table shop_items, files in storage 'arts'/'artc'): merged in by catLoad */
const STATIC_ARTS = [...ARTS], STATIC_PACKS = Object.keys(PACKS);
type Item = { id: string; kind: string; set: string; set_name: string | null; cid: number | null; cards: number[] | null; n: string; e: string | null; price: number | null; ver: number; th?: string; created_at?: string };
let ITEMS: Item[] = [];
const DYN_N: Record<string, string> = {};
// what a product unlocks (theme, '*', one artwork, or a pack of artworks)
const unlocks = (p: string): string[] => PACKS[p] ? PACKS[p].cards.map((c) => `art:${PACKS[p].set}-${c}`) : [p];
const basePrice = (p: string) => isPet(p) ? PET_PRICE : p === "*" ? PRICE_IDR[1] : PACKS[p] ? PACKS[p].price : ARTS.includes(p) ? ART_PRICE : PRICE_IDR[0];
/* ---------- catalog (Developer → Dashboard Toko): price, promo, label, shown/hidden per product ---------- */
type Cat = { id: string; price: number | null; sale: number | null; sale_from: string | null; sale_to: string | null; label: string | null; hidden: boolean; banner: boolean; pin: boolean; updated_at?: string };
let CAT: Record<string, Cat> = {}, CAT_AT = 0;
async function catLoad(force = false) {
  if (!force && Date.now() - CAT_AT < 30000) return CAT;
  const [{ data, error }, it] = await Promise.all([db.from("shop_catalog").select("id,price,sale,sale_from,sale_to,label,hidden,banner,pin,updated_at"), db.from("shop_items").select("*").order("created_at")]);
  if (!error) { CAT = Object.fromEntries((data || []).map((r) => [r.id, r as Cat])); CAT_AT = Date.now(); }
  if (!it.error) {
    ITEMS = (it.data || []) as Item[];
    ARTS.length = 0; ARTS.push(...STATIC_ARTS.filter((a) => !REWARD_ARTS.includes(a)), ...ITEMS.filter((i) => i.kind === "art").map((i) => i.id), ...REWARD_ARTS);
    for (const k of Object.keys(PACKS)) if (!STATIC_PACKS.includes(k)) delete PACKS[k];
    for (const k of Object.keys(DYN_N)) delete DYN_N[k];
    for (const i of ITEMS) {
      if (i.kind === "art") DYN_N[i.id] = i.n;
      else PACKS[i.id] = { n: i.n, set: i.set, cards: i.cards || [], price: i.price || 0 };
    }
  }
  return CAT;
}
const saleOn = (c?: Cat) => !!c && c.sale != null && (!c.sale_from || Date.parse(c.sale_from) <= Date.now()) && (!c.sale_to || Date.parse(c.sale_to) > Date.now());
const normalPrice = (p: string) => CAT[p]?.price ?? basePrice(p);
const priceOf = (p: string) => saleOn(CAT[p]) ? CAT[p].sale! : normalPrice(p);
/* what the shop page needs: only products that differ from the defaults in the code */
const catPublic = () => Object.fromEntries(Object.values(CAT).map((c) => [c.id, { p: normalPrice(c.id), s: saleOn(c) ? c.sale : null, to: saleOn(c) ? c.sale_to : null, l: c.label || "", h: c.hidden, b: c.banner, pin: c.pin }]));
/* prices in cents of what can be bought in dollars right now (Polar, edge function "polar"); empty = dollars are closed for this player */
const usdPublic = (admin: boolean) => plPublic() || (admin && plOn(true)) ? Object.fromEntries(Object.entries(USD).map(([k, v]) => [k, v.cents])) : {};
const dynPublic = () => ITEMS.map((i) => ({ id: i.id, k: i.kind, set: i.set, sn: i.set_name, cid: i.cid, cards: i.cards, n: i.n, e: i.e, idr: i.price, v: i.ver, th: i.th || "" }));
const hiddenOf = (p: string) => isPet(p) ? CAT[p]?.hidden !== false : !!CAT[p]?.hidden;
const SELL = () => [...Object.keys(PETS), ...Object.keys(PACKS), ...ARTS.filter((a) => !REWARD_ARTS.includes(a)), ...THEMES.filter((t) => !FREE.includes(t) && t !== STORY_THEME), "*"];
const kindOf = (p: string) => isPet(p) ? "pet" : PACKS[p] ? "pack" : p.startsWith("art:") ? "art" : "theme";
const nameOf = (p: string) => {
  if (isPet(p)) return `Pet ${PETS[p]}`;
  if (p === "*") return `Semua tema kartu (${THEMES.length})`;
  if (PACKS[p]) return `${PACKS[p].n} (${PACKS[p].cards.length} skin kartu)`;
  const m = p.match(/^art:(\w+)-(\d+)$/);
  if (m) return `Skin kartu ${DYN_N[p] || ART_NAMES[+m[2]] || m[2]}${REWARD_ARTS.includes(p) ? " (" + m[1] + ")" : ""}`;
  return `Tema kartu: ${NAMES[p] || p}`;
};
// what an order unlocks: the list saved with the order at checkout (shop_orders.items), so shop-notify never needs its own copy of the packs
const itemsOf = (o: { theme: string; items?: string[] | null }) => (o.items && o.items.length ? o.items : unlocks(o.theme));
const validProduct = (p: string) => p === "*" || THEMES.includes(p) || ARTS.includes(p) || !!PACKS[p] || isPet(p);
const NAMES: Record<string, string> = { malam: "Malam Minimalis", minimal: "Minimalis", ukiyoe: "Ukiyo-e Gading", washi: "Ukiyo-e", ukiyoewashi: "Ukiyo-e Washi", pop: "Pop Ceria", kertas: "Potongan Kertas", imut: "Imut", komik: "Komik Aksi", komikklasik: "Komik Klasik", lofi: "Lo-Fi Santai", kontemporer: "Kontemporer", flora: "Bunga Tersembunyi" };
const PAID = (st: Record<string, unknown>) => st.transaction_status === "settlement" || (st.transaction_status === "capture" && (st.fraud_status ?? "accept") === "accept");
const FAILED = ["deny", "cancel", "expire", "failure"];
async function mtStatus(orderId: string) {
  const r = await fetch(`${MT_API}/v2/${encodeURIComponent(orderId)}/status`, { headers: { Authorization: MT_AUTH, Accept: "application/json" } });
  return await r.json() as Record<string, unknown>;
}
/* WijayaPay QRIS opens for every player at this moment (Zaenal, 28 Dec 2026); before that shop admins only (#ujibayar).
   The secret WIJAYAPAY_OPEN overrides it without a deploy: "off" = closed, "on" = open now, or another ISO time.
   Players never get a Sandbox bill: that would unlock things for free. */
const WP_OPEN = (Deno.env.get("WIJAYAPAY_OPEN") || "2026-12-29T10:00:00+07:00").trim();
const wpPublic = () => WP_PROD && (WP_OPEN.toLowerCase() === "on" || Date.now() >= Date.parse(WP_OPEN));
/* apply a verified Midtrans status to our order: unlock on payment, take back on refund */
async function applyStatus(orderId: string, st: Record<string, unknown>) {
  const { data: o } = await db.from("shop_orders").select("*").eq("order_id", orderId).maybeSingle();
  if (!o) return { status: "unknown" };
  const ts = String(st.transaction_status || "");
  if (PAID(st)) {
    if (Number(st.gross_amount) !== o.amount) return { status: "amount_mismatch" };
    if (o.status !== "paid") {
      await db.from("shop_orders").update({ status: "paid", paid_at: new Date().toISOString(), updated_at: new Date().toISOString(), pay_type: st.payment_type ?? null, raw: st }).eq("order_id", orderId);
      for (const t of itemsOf(o)) await db.from("theme_owned").upsert({ user_id: o.user_id, theme: t, source: "midtrans", ref: orderId });
      await db.from("shop_log").insert({ actor: o.user_id, target: o.user_id, action: "grant", theme: o.theme, note: `Midtrans ${orderId} · Rp${o.amount.toLocaleString("id-ID")}` });
    }
    return { status: "paid", theme: o.theme };
  }
  if (ts === "refund" || ts === "partial_refund") {
    if (o.status !== "refunded") {
      await db.from("shop_orders").update({ status: "refunded", updated_at: new Date().toISOString(), raw: st }).eq("order_id", orderId);
      await db.from("theme_owned").delete().eq("user_id", o.user_id).in("theme", itemsOf(o)).eq("ref", orderId);
      await db.from("shop_log").insert({ actor: o.user_id, target: o.user_id, action: "revoke", theme: o.theme, note: `Refund Midtrans ${orderId}` });
    }
    return { status: "refunded", theme: o.theme };
  }
  if (FAILED.includes(ts) && o.status === "pending") await db.from("shop_orders").update({ status: ts, updated_at: new Date().toISOString(), raw: st }).eq("order_id", orderId);
  return { status: FAILED.includes(ts) ? ts : (o.status === "paid" ? "paid" : "pending"), theme: o.theme };
}

/* free for every player (guests too), and the theme won by finishing Story Mode (all 12 dojos, from the synced save) */
// "ukiyoe" (Ukiyo-e Gading) was the Story theme until 21 Dec 2026; now an ordinary theme
const FREE = ["flora"], STORY_THEME = "washi";
const keysOf = async (ids: string[]) => {
  const k: Record<string, string> = {};
  for (const r of (await db.from("theme_keys").select("theme,k").in("theme", ids)).data || []) k[r.theme] = r.k;
  return k;
};
// palace duels won in a row from the first (0..7)
const kwins = (k: unknown) => { let n = 0; if (Array.isArray(k)) while (n < 7 && Number(k[n]) > 0) n++; return n; };
async function storyOf(uid: string) {
  const { data } = await db.from("saves").select("data").eq("user_id", uid).maybeSingle();
  const st = ((data?.data || {}) as Record<string, any>)["kk-story"] || {}, m = st.m || {};
  let dojos = 0;
  for (let i = 0; i < 12; i++) if (Number((m[i] || [])[3]) > 0) dojos++;
  const cards = Array.isArray(st.cards) ? new Set(st.cards).size : 0;
  return { dojos, cards: Math.min(48, cards), done: dojos >= 12, kaisar: dojos >= 12 && Array.isArray(st.k) && Number(st.k[6]) > 0, kw: dojos >= 12 ? kwins(st.k) : -1 };
}
const ownedOf = async (uid: string) => ((await db.from("theme_owned").select("theme,source,created_at").eq("user_id", uid)).data || []);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const cl = claims(req.headers.get("Authorization") || "");
    const uid = String(cl.sub || ""), anon = cl.is_anonymous === true || cl.role !== "authenticated";
    const b = await req.json().catch(() => ({}));
    const act = String(b.action || "");
    await catLoad();
    if (act === "mine") {
      if (!uid || anon) return json({ owned: [...FREE], arts: [], keys: await keysOf(FREE), admin: false, guest: true, cat: catPublic(), dyn: dynPublic(), usd: usdPublic(false) });
      const own = await ownedOf(uid), all = own.some((o) => o.theme === "*"), admin = await isAdmin(uid);
      const story = await storyOf(uid);
      if (story.kaisar && !own.some((o) => o.theme === KAISAR_ART)) {
        await db.from("theme_owned").upsert({ user_id: uid, theme: KAISAR_ART, source: "story", ref: "Istana Kaisar" });
        own.push({ theme: KAISAR_ART, source: "story", created_at: new Date().toISOString() });
      }
      const list = [...new Set([...FREE, ...(story.done || admin ? [STORY_THEME] : []), ...(all ? THEMES : own.map((o) => o.theme).filter((t) => THEMES.includes(t)))])];
      const arts = admin ? ARTS : own.map((o) => o.theme).filter((t) => ARTS.includes(t));
      const keys: Record<string, string> = {}, want = [...list, ...arts];
      if (want.length) for (const r of (await db.from("theme_keys").select("theme,k").in("theme", want)).data || []) keys[r.theme] = r.k;
      // themes won in Arena (Hikari in Matsuri): usable even though the other themes are hidden from players
      const reward = own.filter((o) => o.source === "arena" && THEMES.includes(o.theme)).map((o) => o.theme);
      return json({ owned: list, arts, pets: own.map((o) => o.theme).filter(isPet), all, keys, admin, story, reward, cat: catPublic(), dyn: dynPublic(), usd: usdPublic(admin) });
    }
    if (act === "kaisar") {
      // keys of the washi groups the player has reached in the palace: duel j wears groups 0..j (admin: all)
      if (!uid || anon) return json({ ks: [] });
      const admin = await isAdmin(uid), story = await storyOf(uid);
      const n = admin ? 6 : story.kw < 0 ? 0 : Math.min(6, story.kw + 1), ids = Array.from({ length: n }, (_, g) => `kai:washi-${g}`);
      const k = n ? await keysOf(ids) : {};
      return json({ ks: ids.map((i) => k[i] || "") });
    }
    if (act === "checkout") {
      if (!uid || anon) return json({ error: "login" });
      if (b.cur === "usd") return json({ error: "usd_soon" });
      // the only way to buy: Midtrans (Sandbox, so anyone could "pay" for free) was switched off on 28 Dec 2026
      if (b.gw !== "wijaya" || !WP_ON || !(wpPublic() || await isAdmin(uid))) return json({ error: "soon" });
      const wpTest = !WP_PROD; // a Sandbox test may "buy" the same thing again
      const th = String(b.theme || "");
      if (!validProduct(th) || FREE.includes(th) || th === STORY_THEME || REWARD_ARTS.includes(th)) return json({ error: "theme" });
      const own = (await ownedOf(uid)).map((o) => o.theme);
      if (!wpTest && (THEMES.includes(th) || th === "*" ? own.includes("*") || own.includes(th) : unlocks(th).every((t) => own.includes(t)))) return json({ error: "owned" });
      await catLoad(true);
      if (hiddenOf(th) && !(isPet(th) && await isAdmin(uid))) return json({ error: "hidden" });
      if ((th === "pet:koki" || th === "pet:mamori") && !(await isAdmin(uid))) { // palace pets: only after beating the Emperor / the six guards (Zaenal, 30 Dec 2026)
        const s = await storyOf(uid);
        if (th === "pet:koki" ? !s.kaisar : s.kw < 6) return json({ error: "locked" });
      }
      const amount = priceOf(th);
      if (!wpTest) {
        // closing the QR and opening it again shows the same bill, as long as there is time left to pay it
        const { data: pend } = await db.from("shop_orders").select("order_id,theme,amount,raw").eq("user_id", uid).eq("status", "pending").like("order_id", `${WP_PREFIX}%`).gt("created_at", new Date(Date.now() - 36e5).toISOString()).order("created_at", { ascending: false }).limit(20);
        const old = (pend || []).find((o) => o.theme === th && o.amount === amount && o.raw?.bill?.qr && Date.parse(String(o.raw.bill.expired).replace(" ", "T") + "+07:00") - Date.now() > 10 * 60000);
        if (old) return json({ order_id: old.order_id, name: nameOf(th), amount, test: false, ...old.raw.bill });
        if ((pend || []).length >= 10) return json({ error: "many" });
      }
      const ref = `${WP_PREFIX}${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      const ins = await db.from("shop_orders").insert({ order_id: ref, user_id: uid, theme: th, cur: "idr", amount, pay_type: "qris", items: unlocks(th) });
      if (ins.error) return json({ error: "gateway" });
      const c = await wpCreate(ref, amount);
      await db.from("shop_orders").update(c.bill ? { raw: { bill: c.bill, ...(c.note ? { note: c.note } : {}) }, updated_at: new Date().toISOString() } : { status: "error", raw: { err: c.err }, updated_at: new Date().toISOString() }).eq("order_id", ref);
      if (!c.bill) return json({ error: "gateway", ...((await isAdmin(uid)) ? { detail: c.err } : {}) });
      return json({ order_id: ref, name: nameOf(th), amount, test: wpTest, ...c.bill });
    }
    if (act === "confirm") {
      /* the buyer is back from the payment page: ask Midtrans directly instead of waiting for the notification */
      if (!uid || anon) return json({ status: "unknown" });
      let q = db.from("shop_orders").select("*").eq("user_id", uid);
      q = b.order_id ? q.eq("order_id", String(b.order_id)) : q.eq("status", "pending").gt("created_at", new Date(Date.now() - 864e5).toISOString());
      const { data: list } = await q.order("created_at", { ascending: false }).limit(5);
      const out: Record<string, unknown>[] = [];
      for (const o of list || []) {
        if (o.status === "paid") { out.push({ order_id: o.order_id, status: "paid", theme: o.theme }); continue; }
        if (isWp(o.order_id) && b.soft === true) { out.push({ order_id: o.order_id, status: o.status, theme: o.theme }); continue; } // the webhook keeps this up to date
        if (isWp(o.order_id)) { out.push({ order_id: o.order_id, ...(await wpApply(db, o, itemsOf(o))) }); continue; }
        if (isPl(o.order_id)) { out.push({ order_id: o.order_id, ...(b.soft === true ? { status: o.status, theme: o.theme } : await plApply(db, o)) }); continue; }
        if (!MT_KEY) { out.push({ order_id: o.order_id, status: o.status, theme: o.theme }); continue; }
        const st = await mtStatus(o.order_id);
        if (String(st.status_code) === "404") { out.push({ order_id: o.order_id, status: "pending" }); continue; }
        out.push({ order_id: o.order_id, ...(await applyStatus(o.order_id, st)) });
      }
      return json({ orders: out });
    }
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
      if (!validProduct(th)) return json({ error: "theme" });
      for (const x of unlocks(th)) {
        if (act === "grant") await db.from("theme_owned").upsert({ user_id: t.uid, theme: x, source: "admin", ref: String(b.note || "").slice(0, 200) || null, granted_by: uid });
        else await db.from("theme_owned").delete().eq("user_id", t.uid).eq("theme", x);
      }
      await db.from("shop_log").insert({ actor: uid, target: t.uid, action: act, theme: th, note: String(b.note || "").slice(0, 200) || null });
      return json({ ok: true, name: t.name, code: t.code, owned: (await ownedOf(t.uid)).map((o) => o.theme) });
    }
    if (act === "dash") {
      /* Dashboard Toko: sales summary, per product, latest orders, catalog */
      await catLoad(true);
      const days = Math.max(0, Math.min(3650, Number(b.days) || 0)), now = Date.now();
      const since = days ? now - days * 864e5 : 0, prev = days ? now - 2 * days * 864e5 : 0;
      const admins = new Set(((await db.from("shop_admins").select("user_id")).data || []).map((r) => r.user_id as string));
      const all: Record<string, any>[] = [];
      for (let from = 0; ; from += 1000) {
        const { data } = await db.from("shop_orders").select("order_id,user_id,theme,cur,amount,status,pay_type,created_at,paid_at,items").order("created_at", { ascending: false }).range(from, from + 999);
        all.push(...(data || []));
        if (!data || data.length < 1000) break;
      }
      const ords = b.me ? all : all.filter((o) => !admins.has(o.user_id));
      // rupiah and dollars are never added up: amount is in rupiah, or in cents when cur is "usd" (HPQ- = Polar Sandbox, not money)
      const rp = (o: Record<string, any>) => o.cur === "usd" ? 0 : o.amount, usd = (o: Record<string, any>) => o.cur === "usd" && !o.order_id.startsWith("HPQ-") ? o.amount : 0;
      const tot = (l: Record<string, any>[], f: (o: Record<string, any>) => number) => l.reduce((a, o) => a + f(o), 0);
      const at = (o: Record<string, any>) => Date.parse(o.paid_at || o.created_at);
      const paid = ords.filter((o) => o.status === "paid"), inR = paid.filter((o) => at(o) >= since), inP = days ? paid.filter((o) => at(o) >= prev && at(o) < since) : [];
      const firstBuy: Record<string, number> = {};
      for (const o of paid) firstBuy[o.user_id] = Math.min(firstBuy[o.user_id] ?? Infinity, at(o));
      const buyers = new Set(inR.map((o) => o.user_id));
      const wib = (t: number) => new Date(t + 7 * 36e5).toISOString().slice(0, 10);
      const nd = Math.min(days || 90, 90), daily: Record<string, number> = {};
      for (let i = nd - 1; i >= 0; i--) daily[wib(now - i * 864e5)] = 0;
      for (const o of paid) { const k = wib(at(o)); if (k in daily) daily[k] += rp(o); }
      const sold: Record<string, { n: number; rp: number; usd: number; nr: number; rr: number; ru: number }> = {};
      for (const o of paid) { const s = sold[o.theme] ||= { n: 0, rp: 0, usd: 0, nr: 0, rr: 0, ru: 0 }; s.n++; s.rp += rp(o); s.usd += usd(o); if (at(o) >= since) { s.nr++; s.rr += rp(o); s.ru += usd(o); } }
      const products = SELL().map((id) => ({ id, kind: kindOf(id), name: nameOf(id), base: basePrice(id), price: normalPrice(id), now: priceOf(id), cat: CAT[id] || (isPet(id) ? { id, hidden: true } : null), ...(sold[id] || { n: 0, rp: 0, usd: 0, nr: 0, rr: 0, ru: 0 }) }));
      const last = ords.slice(0, 300), ids = [...new Set(last.map((o) => o.user_id))];
      const names: Record<string, string> = {}, codes: Record<string, string> = {};
      for (let i = 0; i < ids.length; i += 150) {
        const part = ids.slice(i, i + 150);
        for (const p of (await db.from("profiles").select("id,name").in("id", part)).data || []) names[p.id] = p.name;
        for (const p of (await db.from("players").select("user_id,pid").in("user_id", part)).data || []) codes[p.user_id] = p.pid;
      }
      return json({
        sandbox: !WP_PROD, open: wpPublic(), days,
        sum: { rp: tot(inR, rp), usd: tot(inR, usd), paid: inR.length, buyers: buyers.size, fresh: [...buyers].filter((u) => firstBuy[u] >= since).length, pending: ords.filter((o) => o.status === "pending" && Date.parse(o.created_at) >= since).length, prp: tot(inP, rp), ppaid: inP.length, all: tot(paid, rp), allusd: tot(paid, usd) },
        daily: Object.entries(daily).map(([d, rp]) => ({ d, rp })), products,
        items: ITEMS,
        orders: last.map((o) => ({ id: o.order_id, p: o.theme, name: nameOf(o.theme), rp: o.amount, cur: o.cur, st: o.status, pay: o.pay_type, at: o.created_at, paid: o.paid_at, who: names[o.user_id] || "Pemain", pid: codes[o.user_id] || "", adm: admins.has(o.user_id) })),
      });
    }
    if (act === "cat_set") {
      /* one product: price, promo, label, shown in the shop, banner, first in the list */
      const id = String(b.id || "");
      if (!SELL().includes(id)) return json({ error: "theme" });
      const int = (v: unknown) => v === null || v === "" || v === undefined ? null : Math.round(Number(v));
      const price = int(b.price), sale = int(b.sale);
      if (price != null && !(price >= 1000 && price <= 10000000)) return json({ error: "price" });
      if (sale != null && !(sale >= 1000 && sale < (price ?? basePrice(id)))) return json({ error: "sale" });
      const date = (v: unknown) => v ? new Date(String(v)).toISOString() : null;
      const row = { id, price, sale, sale_from: sale == null ? null : date(b.sale_from), sale_to: sale == null ? null : date(b.sale_to), label: ["baru", "terlaris", "terbatas"].includes(String(b.label)) ? String(b.label) : "", hidden: !!b.hidden, banner: !!b.banner, pin: !!b.pin, updated_at: new Date().toISOString(), updated_by: uid };
      const { error } = await db.from("shop_catalog").upsert(row);
      if (error) return json({ error: error.message });
      await db.from("shop_log").insert({ actor: uid, target: null, action: "catalog", theme: id, note: `Rp${(price ?? basePrice(id)).toLocaleString("id-ID")}${sale != null ? ` → promo Rp${sale.toLocaleString("id-ID")}` : ""}${row.hidden ? " · disembunyikan" : ""}` });
      await catLoad(true);
      return json({ ok: true });
    }
    if (act === "cat_bulk") {
      /* promo for a whole group: pct 0 ends the promo */
      const kind = String(b.kind || ""), pct = Math.round(Number(b.pct) || 0);
      if (!["art", "pack", "theme", "pet"].includes(kind) || pct < 0 || pct > 90) return json({ error: "input" });
      await catLoad(true);
      const to = b.sale_to ? new Date(String(b.sale_to)).toISOString() : null, ids = SELL().filter((id) => kindOf(id) === kind);
      const rows = ids.map((id) => { const c = CAT[id], p = normalPrice(id); return { id, price: c?.price ?? null, sale: pct ? Math.max(1000, Math.round(p * (100 - pct) / 100 / 500) * 500) : null, sale_from: pct ? new Date().toISOString() : null, sale_to: pct ? to : null, label: c?.label || "", hidden: hiddenOf(id), banner: c?.banner || false, pin: c?.pin || false, updated_at: new Date().toISOString(), updated_by: uid }; });
      const { error } = await db.from("shop_catalog").upsert(rows);
      if (error) return json({ error: error.message });
      await db.from("shop_log").insert({ actor: uid, target: null, action: "catalog", theme: kind, note: pct ? `Promo massal −${pct}%` : "Promo massal diakhiri" });
      await catLoad(true);
      return json({ ok: true, n: rows.length });
    }
    if (act === "art_add") {
      /* new skin (or new pictures for an uploaded one): card + pop-out + watermarked preview, all webp, made in the browser.
         Keys are made here and never leave the server. */
      const cid = Math.round(Number(b.cid));
      if (!(cid >= 0 && cid < 48)) return json({ error: "cid" });
      let set = String(b.set || "");
      if (set === "new") set = "u" + Date.now().toString(36);
      if (!/^u[a-z0-9]{2,15}$/.test(set)) return json({ error: "set" });
      const id = `art:${set}-${cid}`, old = ITEMS.find((i) => i.id === id);
      const n = String(b.n || "").trim().slice(0, 40), e = String(b.e || "").trim().slice(0, 40) || n;
      if (!n) return json({ error: "name" });
      const webp = (x: unknown) => { try { const u = Uint8Array.from(atob(String(x || "")), (c) => c.charCodeAt(0)); return u.length > 12 && u.length < 3e6 && String.fromCharCode(...u.slice(0, 4)) === "RIFF" && String.fromCharCode(...u.slice(8, 12)) === "WEBP" ? u : null; } catch { return null; } };
      const th = String(b.th || "");
      if (th && !THEMES.includes(th) && th !== KAISAR_THEME) return json({ error: "th" });
      const card = webp(b.card), pop = webp(b.pop), prev = webp(b.prev);
      if (!card || !pop || !prev) return json({ error: "image" });
      const keyOf = async (name: string) => {
        const r = (await db.from("theme_keys").select("k").eq("theme", name).maybeSingle()).data;
        if (r?.k) return r.k as string;
        let s2 = ""; for (const x of crypto.getRandomValues(new Uint8Array(32))) s2 += String.fromCharCode(x);
        const k = btoa(s2), er = (await db.from("theme_keys").insert({ theme: name, k })).error;
        if (er) throw new Error("key " + er.message);
        return k;
      };
      const seal = async (k64: string, parts: Uint8Array[]) => {
        let off = 0; const idx = parts.map((p) => { const r = [off, p.length]; off += p.length; return r; });
        const hj = new TextEncoder().encode(JSON.stringify(idx)), body = new Uint8Array(4 + hj.length + off);
        new DataView(body.buffer).setUint32(0, hj.length, true); body.set(hj, 4); let o = 4 + hj.length; for (const p of parts) { body.set(p, o); o += p.length; }
        const key = await crypto.subtle.importKey("raw", Uint8Array.from(atob(k64), (c) => c.charCodeAt(0)), "AES-GCM", false, ["encrypt"]);
        const iv = crypto.getRandomValues(new Uint8Array(12)), enc = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, body));
        const f = new Uint8Array(12 + enc.length); f.set(iv); f.set(enc, 12); return f;
      };
      const full = await seal(await keyOf(id), [card, pop]), opp = await seal(await keyOf("artc:" + id.slice(4)), [card]);
      const put = async (bucket: string, path: string, data: Uint8Array, type: string) => { const r = await db.storage.from(bucket).upload(path, data, { upsert: true, contentType: type, cacheControl: "3600" }); if (r.error) throw new Error(`${bucket}/${path}: ${r.error.message}`); };
      await put("arts", `${set}/${cid}.bin`, full, "application/octet-stream");
      await put("arts", `${set}/${cid}.webp`, prev, "image/webp");
      await put("artc", `${set}/${cid}.c.bin`, opp, "application/octet-stream");
      const setName = String(b.set_name || "").trim().slice(0, 40) || ITEMS.find((i) => i.set === set)?.set_name || "Seri " + set;
      const { error } = await db.from("shop_items").upsert({ id, kind: "art", set, set_name: setName, cid, n, e, th, ver: (old?.ver || 0) + 1, created_by: uid, ...(old ? {} : { created_at: new Date().toISOString() }) });
      if (error) return json({ error: error.message });
      if (!old) await db.from("shop_catalog").upsert({ id, hidden: !b.live, label: b.live ? "baru" : "", updated_at: new Date().toISOString(), updated_by: uid });
      await db.from("shop_log").insert({ actor: uid, target: null, action: "upload", theme: id, note: `${old ? "Ganti gambar" : "Skin baru"} ${n}${!old && !b.live ? " · draf (disembunyikan)" : ""}` });
      await catLoad(true);
      return json({ ok: true, id, set });
    }
    if (act === "item_edit") {
      /* rename an uploaded skin / pack, or the series */
      const it = ITEMS.find((i) => i.id === String(b.id || ""));
      if (!it) return json({ error: "notfound" });
      const n = String(b.n || "").trim().slice(0, 40);
      if (!n) return json({ error: "name" });
      const up: Record<string, unknown> = { n, e: String(b.e || "").trim().slice(0, 40) || n };
      if (it.kind === "pack" && b.price != null) { const pr = Math.round(Number(b.price)); if (!(pr >= 1000 && pr <= 10000000)) return json({ error: "price" }); up.price = pr; }
      await db.from("shop_items").update(up).eq("id", it.id);
      if (b.set_name) await db.from("shop_items").update({ set_name: String(b.set_name).trim().slice(0, 40) }).eq("set", it.set);
      await catLoad(true);
      return json({ ok: true });
    }
    if (act === "pack_add") {
      /* a pack from skins of one uploaded series */
      const set = String(b.set || ""), cards = [...new Set((Array.isArray(b.cards) ? b.cards : []).map((c: unknown) => Math.round(Number(c))))].sort((x, y) => x - y);
      const n = String(b.n || "").trim().slice(0, 40), price = Math.round(Number(b.price));
      if (!n) return json({ error: "name" });
      if (cards.length < 2 || !cards.every((c) => ITEMS.some((i) => i.id === `art:${set}-${c}`))) return json({ error: "cards" });
      if (!(price >= 1000 && price <= 10000000)) return json({ error: "price" });
      const slug = (n.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "").slice(0, 16) || "p") + (PACKS[`pack:${set}-` + n.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "").slice(0, 16)] ? Date.now().toString(36).slice(-4) : "");
      const id = `pack:${set}-${slug}`;
      const { error } = await db.from("shop_items").insert({ id, kind: "pack", set, set_name: ITEMS.find((i) => i.set === set)?.set_name || null, cards, n, e: String(b.e || "").trim().slice(0, 40) || n, price, created_by: uid });
      if (error) return json({ error: error.message });
      await db.from("shop_catalog").upsert({ id, hidden: !b.live, label: "", updated_at: new Date().toISOString(), updated_by: uid });
      await db.from("shop_log").insert({ actor: uid, target: null, action: "upload", theme: id, note: `Paket baru ${n} · ${cards.length} kartu · Rp${price.toLocaleString("id-ID")}` });
      await catLoad(true);
      return json({ ok: true, id });
    }
    if (act === "item_del") {
      /* remove an uploaded skin or pack that nobody owns or ordered yet (otherwise: hide it in the catalog) */
      const it = ITEMS.find((i) => i.id === String(b.id || ""));
      if (!it) return json({ error: "notfound" });
      const unl = it.kind === "pack" ? (it.cards || []).map((c) => `art:${it.set}-${c}`) : [it.id];
      const owned = it.kind === "art" ? (await db.from("theme_owned").select("user_id", { count: "exact", head: true }).eq("theme", it.id)).count || 0 : 0;
      const orders = (await db.from("shop_orders").select("order_id", { count: "exact", head: true }).eq("theme", it.id)).count || 0;
      if (owned || orders) return json({ error: "used" });
      if (it.kind === "art" && ITEMS.some((p) => p.kind === "pack" && p.set === it.set && (p.cards || []).includes(it.cid!))) return json({ error: "inpack" });
      if (it.kind === "art") {
        await db.storage.from("arts").remove([`${it.set}/${it.cid}.bin`, `${it.set}/${it.cid}.webp`]);
        await db.storage.from("artc").remove([`${it.set}/${it.cid}.c.bin`]);
        await db.from("theme_keys").delete().in("theme", [it.id, "artc:" + it.id.slice(4)]);
      }
      await db.from("shop_items").delete().eq("id", it.id);
      await db.from("shop_catalog").delete().eq("id", it.id);
      await db.from("shop_log").insert({ actor: uid, target: null, action: "upload", theme: it.id, note: `Dihapus: ${it.n}${unl.length > 1 ? "" : ""}` });
      await catLoad(true);
      return json({ ok: true });
    }
    if (act === "recheck") {
      /* ask the payment gateway again about one order (any buyer) */
      const id = String(b.order_id || "");
      if (isWp(id) || isPl(id)) {
        const { data: o } = await db.from("shop_orders").select("*").eq("order_id", id).maybeSingle();
        return json(!o ? { error: "notfound" } : isPl(id) ? await plApply(db, o) : await wpApply(db, o, itemsOf(o)));
      }
      if (!MT_KEY) return json({ error: "soon" });
      const st = await mtStatus(id);
      if (String(st.status_code) === "404") return json({ status: "pending", note: "Belum ada transaksi di Midtrans" });
      return json(await applyStatus(id, st));
    }
    if (act === "recent") {
      const { data } = await db.from("shop_log").select("at,target,action,theme,note").order("id", { ascending: false }).limit(30);
      const ids = [...new Set((data || []).map((r) => r.target).filter(Boolean))];
      const names: Record<string, string> = {}, codes: Record<string, string> = {};
      if (ids.length) {
        for (const p of (await db.from("profiles").select("id,name").in("id", ids)).data || []) names[p.id] = p.name;
        for (const p of (await db.from("players").select("user_id,pid").in("user_id", ids)).data || []) codes[p.user_id] = p.pid;
      }
      return json({ log: (data || []).map((r) => ({ at: r.at, action: r.action, theme: r.theme, note: r.note, name: names[r.target] || "Pemain", code: codes[r.target] || "" })) });
    }
    return json({ error: "action" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
