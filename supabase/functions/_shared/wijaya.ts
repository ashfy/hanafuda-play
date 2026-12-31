// WijayaPay (QRIS): create a bill, read its status, apply a verified status to our order.
// Used by shop (checkout, confirm, recheck) and wijaya-notify (webhook). Docs: https://docs.wijayapay.com
// Sandbox and production share one address: the API key decides. WIJAYAPAY_PROD=true only labels our own orders
// (HPT-… = Sandbox test, HPW-… = real money), so a test order can never be taken for a real one.
import { createHash } from "node:crypto";

const API = "https://gateway.wijayapay.com/api";
const M = (Deno.env.get("WIJAYAPAY_MERCHANT") || "").trim(), K = (Deno.env.get("WIJAYAPAY_API_KEY") || "").trim();
export const WP_ON = !!(M && K);
export const WP_PROD = (Deno.env.get("WIJAYAPAY_PROD") || "false").toLowerCase() === "true";
export const WP_PREFIX = WP_PROD ? "HPW-" : "HPT-";
export const isWp = (id: string) => /^HP[WT]-/.test(id);
/* Our own QRIS (dashboard: Pendaftaran NMID → QRIS), so the buyer's bank app shows "Hanafuda Play". Not secret.
   Both or neither, real money only. Env WIJAYAPAY_MERCHANT_ID / WIJAYAPAY_STORE_ID win over the values here; WIJAYAPAY_STORE_ID=off = shared name again. */
const MID = (Deno.env.get("WIJAYAPAY_MERCHANT_ID") || "WPM00000074").trim(), SID = (Deno.env.get("WIJAYAPAY_STORE_ID") || "WPS00000074").trim();
const OWN: J = WP_PROD && MID && SID && SID !== "off" ? { merchant_id: MID, store_id: SID } : {};
const HOOK = `${Deno.env.get("SUPABASE_URL")}/functions/v1/wijaya-notify`;

type J = Record<string, any>;
// deno-lint-ignore no-explicit-any
type Db = any;
type Order = { order_id: string; user_id: string; theme: string; amount: number; status: string; items?: string[] | null; raw?: J | null };

export const wpSign = (ref: string) => createHash("md5").update(M + K + ref).digest("hex");
/* never let the key travel into a table, a log or an answer */
const clean = (s: unknown) => { let t = String(s ?? ""); for (const x of [K, M]) if (x) t = t.split(x).join("***"); return t.slice(0, 300); };

async function call(path: string, body: J, ref: string): Promise<{ http: number; j: J }> {
  const r = await fetch(API + path, {
    method: "POST", signal: AbortSignal.timeout(15000),
    headers: { "Content-Type": "application/json", Accept: "application/json", "X-Signature": wpSign(ref) },
    body: JSON.stringify({ code_merchant: M, api_key: K, ref_id: ref, ...body }),
  });
  const t = await r.text();
  try { return { http: r.status, j: JSON.parse(t) }; } catch { return { http: r.status, j: { success: false, message: "bukan JSON: " + t.slice(0, 120) } }; }
}
const bill = (d: J) => ({ qr: String(d.qr_string || ""), img: /^https:\/\//.test(String(d.qr_image || "")) ? String(d.qr_image) : "", total: Number(d.total_bayar), trx: String(d.trx_reference || ""), expired: String(d.expired || "") });
export type Bill = ReturnType<typeof bill>;

export async function wpCreate(ref: string, nominal: number): Promise<{ bill?: Bill; err?: string; note?: string }> {
  try {
    const ask = (own: J) => call("/transaction/create", { code_payment: "QRIS", nominal, callback_url: HOOK, ...own }, ref);
    let { http, j } = await ask(OWN), note: string | undefined;
    // a clear "no" to our own QRIS must not close the shop: same bill once more under WijayaPay's shared name
    if (OWN.merchant_id && http < 500 && j.success === false && !j.data) {
      note = clean(`QRIS sendiri ditolak: HTTP ${http} ${j.message || ""}`);
      ({ http, j } = await ask({}));
    }
    const b = bill(j.data || {});
    if (j.success !== true || !(b.qr || b.img) || !(b.total >= nominal)) return { err: clean(`HTTP ${http} ${j.message || "jawaban tidak lengkap"}`) };
    return { bill: b, ...(note ? { note } : {}) };
  } catch (e) { return { err: clean((e as Error).message) }; }
}

const MAP: Record<string, string> = { pending: "pending", paid: "paid", expired: "expire", failed: "failure", refunded: "refunded" };
/* the truth about one bill, asked with our own key; null = WijayaPay gave no usable answer */
export async function wpStatus(ref: string): Promise<{ st: string; total: number; raw: J } | null> {
  try {
    const { j } = await call("/get-status", {}, ref);
    const d = j.data || {}, st = MAP[String(j.status_pembayaran || d.status_pembayaran || "").toLowerCase()];
    if (!st || String(d.ref_id) !== ref) return null;
    return { st, total: Number(d.total_bayar), raw: { st, total: Number(d.total_bayar), fee: Number(d.total_fee), net: Number(d.total_diterima), trx: d.trx_reference } };
  } catch { return null; }
}

/* unlock on payment, take back on refund. Safe to run twice (webhook and browser often arrive together). */
export async function wpApply(db: Db, o: Order, unlocks: string[]): Promise<{ status: string; theme: string }> {
  const out = (status: string) => ({ status, theme: o.theme });
  if (o.order_id.startsWith("HPT-") === WP_PROD) return out(o.status); // made in the other mode: this key can't read it
  const s = await wpStatus(o.order_id);
  if (!s) return out(o.status);
  const now = new Date().toISOString(), tag = WP_PROD ? "WijayaPay" : "WijayaPay Sandbox";
  const must = async (p: PromiseLike<{ error: unknown; data?: unknown }>) => { const r = await p; if (r.error) throw new Error("db"); return r.data as J[] | null; };
  const set = (st: string, not: string[]) => must(db.from("shop_orders").update({ status: st, updated_at: now, raw: { ...(o.raw || {}), last: s.raw }, ...(st === "paid" ? { paid_at: now, pay_type: "qris" } : {}) }).eq("order_id", o.order_id).not("status", "in", `(${not.join(",")})`).select("order_id"));
  const log = (action: string, note: string) => db.from("shop_log").insert({ actor: o.user_id, target: o.user_id, action, theme: o.theme, note });
  if (s.st === "paid") {
    if (o.status === "refunded") return out("refunded");
    if (!(s.total >= o.amount)) return out("amount_mismatch");
    if (o.status !== "paid") {
      // items first: if this fails the order stays unpaid here and the next check tries again
      await must(db.from("theme_owned").upsert(unlocks.map((t) => ({ user_id: o.user_id, theme: t, source: "wijayapay", ref: o.order_id })), { onConflict: "user_id,theme", ignoreDuplicates: true }));
      if ((await set("paid", ["paid", "refunded"]))?.length) await log("grant", `${tag} ${o.order_id} · Rp${o.amount.toLocaleString("id-ID")}`);
    }
    return out("paid");
  }
  if (s.st === "refunded") {
    if (o.status !== "refunded") {
      await must(db.from("theme_owned").delete().eq("user_id", o.user_id).in("theme", unlocks).eq("ref", o.order_id));
      if ((await set("refunded", ["refunded"]))?.length) await log("revoke", `Refund ${tag} ${o.order_id}`);
    }
    return out("refunded");
  }
  if (s.st !== "pending" && o.status === "pending") await set(s.st, ["paid", "refunded"]);
  return out(o.status === "paid" ? "paid" : s.st);
}
