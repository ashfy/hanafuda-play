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
  const c = String(code || "").replace(/\D/g, "");
  if (!c) return null;
  const { data } = await db.from("players").select("user_id,pid").eq("pid", c).maybeSingle();
  if (!data) return null;
  const { data: p } = await db.from("profiles").select("name").eq("id", data.user_id).maybeSingle();
  return { uid: data.user_id as string, code: data.pid as string, name: (p?.name as string) || "Pemain" };
};
/* ---------- Midtrans (Snap redirect) ---------- */
const MT_KEY = Deno.env.get("MIDTRANS_SERVER_KEY") || "";
const MT_PROD = (Deno.env.get("MIDTRANS_PROD") || "false").toLowerCase() === "true";
const SNAP = MT_PROD ? "https://app.midtrans.com/snap/v1/transactions" : "https://app.sandbox.midtrans.com/snap/v1/transactions";
const MT_API = MT_PROD ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com";
const MT_AUTH = "Basic " + btoa(MT_KEY + ":");
const SITE = "https://hanafudaplay.com/";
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
// reward skins: never sold, granted by the database trigger arena_hikari_reward when a player reaches Hikari in Arena Musim (admin grant still works)
const REWARD_ARTS = ["art:ameninja-40", "art:amesamurai-40", "art:ameshogun-40"];
const ARTS = [...Object.entries(ART_SETS).flatMap(([k, v]) => v.cards.map((c) => `art:${k}-${c}`)), ...REWARD_ARTS];
// what a product unlocks (theme, '*', one artwork, or a pack of artworks)
const unlocks = (p: string): string[] => PACKS[p] ? PACKS[p].cards.map((c) => `art:${PACKS[p].set}-${c}`) : [p];
const priceOf = (p: string) => p === "*" ? PRICE_IDR[1] : PACKS[p] ? PACKS[p].price : ARTS.includes(p) ? ART_PRICE : PRICE_IDR[0];
const nameOf = (p: string) => {
  if (p === "*") return `Semua tema kartu (${THEMES.length})`;
  if (PACKS[p]) return `${PACKS[p].n} (${PACKS[p].cards.length} skin kartu)`;
  const m = p.match(/^art:(\w+)-(\d+)$/);
  if (m) return `Skin kartu ${ART_NAMES[+m[2]] || m[2]}${REWARD_ARTS.includes(p) ? " (" + m[1] + ")" : ""}`;
  return `Tema kartu: ${NAMES[p] || p}`;
};
// what an order unlocks: the list saved with the order at checkout (shop_orders.items), so shop-notify never needs its own copy of the packs
const itemsOf = (o: { theme: string; items?: string[] | null }) => (o.items && o.items.length ? o.items : unlocks(o.theme));
const validProduct = (p: string) => p === "*" || THEMES.includes(p) || ARTS.includes(p) || !!PACKS[p];
const NAMES: Record<string, string> = { malam: "Malam Minimalis", minimal: "Minimalis", ukiyoe: "Ukiyo-e", pop: "Pop Ceria", kertas: "Potongan Kertas", imut: "Imut", komik: "Komik Aksi", komikklasik: "Komik Klasik", lofi: "Lo-Fi Santai", kontemporer: "Kontemporer", flora: "Bunga Tersembunyi" };
const PAID = (st: Record<string, unknown>) => st.transaction_status === "settlement" || (st.transaction_status === "capture" && (st.fraud_status ?? "accept") === "accept");
const FAILED = ["deny", "cancel", "expire", "failure"];
async function mtStatus(orderId: string) {
  const r = await fetch(`${MT_API}/v2/${encodeURIComponent(orderId)}/status`, { headers: { Authorization: MT_AUTH, Accept: "application/json" } });
  return await r.json() as Record<string, unknown>;
}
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
const FREE = ["flora"], STORY_THEME = "ukiyoe";
const keysOf = async (ids: string[]) => {
  const k: Record<string, string> = {};
  for (const r of (await db.from("theme_keys").select("theme,k").in("theme", ids)).data || []) k[r.theme] = r.k;
  return k;
};
async function storyOf(uid: string) {
  const { data } = await db.from("saves").select("data").eq("user_id", uid).maybeSingle();
  const st = ((data?.data || {}) as Record<string, any>)["kk-story"] || {}, m = st.m || {};
  let dojos = 0;
  for (let i = 0; i < 12; i++) if (Number((m[i] || [])[3]) > 0) dojos++;
  const cards = Array.isArray(st.cards) ? new Set(st.cards).size : 0;
  return { dojos, cards: Math.min(48, cards), done: dojos >= 12 };
}
const ownedOf = async (uid: string) => ((await db.from("theme_owned").select("theme,source,created_at").eq("user_id", uid)).data || []);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const cl = claims(req.headers.get("Authorization") || "");
    const uid = String(cl.sub || ""), anon = cl.is_anonymous === true || cl.role !== "authenticated";
    const b = await req.json().catch(() => ({}));
    const act = String(b.action || "");
    if (act === "mine") {
      if (!uid || anon) return json({ owned: [...FREE], arts: [], keys: await keysOf(FREE), admin: false, guest: true });
      const own = await ownedOf(uid), all = own.some((o) => o.theme === "*"), admin = await isAdmin(uid);
      const story = await storyOf(uid);
      const list = [...new Set([...FREE, ...(story.done ? [STORY_THEME] : []), ...(all ? THEMES : own.map((o) => o.theme).filter((t) => THEMES.includes(t)))])];
      const arts = admin ? ARTS : own.map((o) => o.theme).filter((t) => ARTS.includes(t));
      const keys: Record<string, string> = {}, want = [...list, ...arts];
      if (want.length) for (const r of (await db.from("theme_keys").select("theme,k").in("theme", want)).data || []) keys[r.theme] = r.k;
      // themes won in Arena (Hikari in Matsuri): usable even though the other themes are hidden from players
      const reward = own.filter((o) => o.source === "arena" && THEMES.includes(o.theme)).map((o) => o.theme);
      return json({ owned: list, arts, all, keys, admin, story, reward });
    }
    // Story · Istana Kaisar (after the 12 dojos): every card in those duels wears the shop's skins, so the browser
    // gets the keys of the opponent-view copies (artc:<set>-<cid>, card picture only, never the pop-out)
    if (act === "kaisar") {
      if (!uid || anon) return json({ error: "login" });
      if (!(await isAdmin(uid)) && !(await storyOf(uid)).done) return json({ error: "story" });
      const names = Object.entries(ART_SETS).flatMap(([k, v]) => v.cards.map((c) => `artc:${k}-${c}`));
      const keys: Record<string, string> = {};
      for (const r of (await db.from("theme_keys").select("theme,k").in("theme", names)).data || []) keys[String(r.theme).slice(5)] = r.k;
      return json({ keys });
    }
    if (act === "checkout") {
      if (!uid || anon) return json({ error: "login" });
      if (b.cur === "usd") return json({ error: "usd_soon" });
      if (!MT_KEY) return json({ error: "soon" });
      const th = String(b.theme || "");
      if (!validProduct(th) || FREE.includes(th) || th === STORY_THEME || REWARD_ARTS.includes(th)) return json({ error: "theme" });
      const own = (await ownedOf(uid)).map((o) => o.theme);
      if (THEMES.includes(th) || th === "*" ? own.includes("*") || own.includes(th) : unlocks(th).every((t) => own.includes(t))) return json({ error: "owned" });
      const amount = priceOf(th);
      const orderId = `HPO-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      const name = nameOf(th);
      const email = String(cl.email || (cl.user_metadata as Record<string, unknown>)?.email || "");
      const fname = String((cl.user_metadata as Record<string, unknown>)?.full_name || "Pemain").slice(0, 40);
      const body = {
        transaction_details: { order_id: orderId, gross_amount: amount },
        item_details: [{ id: th === "*" ? "all-themes" : th.replace(":", "-"), price: amount, quantity: 1, name: name.slice(0, 50) }],
        customer_details: { first_name: fname, ...(email ? { email } : {}) },
        callbacks: { finish: `${SITE}#toko` },
        expiry: { unit: "hours", duration: 24 },
      };
      await db.from("shop_orders").insert({ order_id: orderId, user_id: uid, theme: th, cur: "idr", amount, items: unlocks(th) });
      const r = await fetch(SNAP, { method: "POST", headers: { Authorization: MT_AUTH, "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.redirect_url) {
        await db.from("shop_orders").update({ status: "error", raw: j, updated_at: new Date().toISOString() }).eq("order_id", orderId);
        return json({ error: "gateway", detail: (j.error_messages || []).join("; ") });
      }
      return json({ url: j.redirect_url, order_id: orderId });
    }
    if (act === "confirm") {
      /* the buyer is back from the payment page: ask Midtrans directly instead of waiting for the notification */
      if (!uid || anon || !MT_KEY) return json({ status: "unknown" });
      let q = db.from("shop_orders").select("order_id,status,theme").eq("user_id", uid);
      q = b.order_id ? q.eq("order_id", String(b.order_id)) : q.eq("status", "pending").gt("created_at", new Date(Date.now() - 864e5).toISOString());
      const { data: list } = await q.order("created_at", { ascending: false }).limit(5);
      const out: Record<string, unknown>[] = [];
      for (const o of list || []) {
        if (o.status === "paid") { out.push({ order_id: o.order_id, status: "paid", theme: o.theme }); continue; }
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
