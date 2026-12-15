// Hanafuda Play Online — Midtrans payment notifications (HTTP notification URL).
// No user token here: every notification is checked with Midtrans' signature,
// then re-read from Midtrans' status API before anything is unlocked.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const MT_KEY = Deno.env.get("MIDTRANS_SERVER_KEY") || "";
// since 28 Oct 2026 Midtrans signs notifications with a separate "Signature Secret Key"
const SIG_KEYS = [Deno.env.get("MIDTRANS_SIGNATURE_KEY"), Deno.env.get("MIDTRANS_SIGNATURE_KEY_OLD"), MT_KEY].filter(Boolean) as string[];
const MT_PROD = (Deno.env.get("MIDTRANS_PROD") || "false").toLowerCase() === "true";
const MT_API = MT_PROD ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com";
const MT_AUTH = "Basic " + btoa(MT_KEY + ":");
const ok = (b: unknown = { ok: true }, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
const PAID = (st: Record<string, unknown>) => st.transaction_status === "settlement" || (st.transaction_status === "capture" && (st.fraud_status ?? "accept") === "accept");
const FAILED = ["deny", "cancel", "expire", "failure"];

async function sha512(s: string) {
  const h = await crypto.subtle.digest("SHA-512", new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

// what an order unlocks comes from the order itself (shop_orders.items, saved by shop at checkout);
// this list is only for orders made before that column existed
const PACKS: Record<string, string[]> = {
  "pack:ka1-goko": [0, 8, 28, 40, 44].map((c) => `art:ka1-${c}`),
  "pack:ka2-isc": [20, 24, 36].map((c) => `art:ka2-${c}`),
  "pack:ka2-tane": [4, 12, 16, 20, 24, 29, 36, 41].map((c) => `art:ka2-${c}`),
};
const unlocks = (o: { theme: string; items?: string[] | null }): string[] => (o.items && o.items.length ? o.items : PACKS[o.theme] || [o.theme]);

Deno.serve(async (req) => {
  if (req.method !== "POST") return ok({ ok: true, hint: "Midtrans notification endpoint" });
  try {
    if (!MT_KEY) return ok({ error: "not_configured" }, 500);
    const n = await req.json().catch(() => ({})) as Record<string, unknown>;
    const orderId = String(n.order_id || "");
    if (!orderId) return ok({ ok: true }); // Midtrans' "test notification" button
    let good = false;
    for (const k of SIG_KEYS) if (await sha512(orderId + String(n.status_code || "") + String(n.gross_amount || "") + k) === n.signature_key) { good = true; break; }
    if (!good) return ok({ error: "signature" }, 401);
    if (!orderId.startsWith("HPO-")) return ok({ ok: true, ignored: true });
    // re-read the truth from Midtrans
    const st = await (await fetch(`${MT_API}/v2/${encodeURIComponent(orderId)}/status`, { headers: { Authorization: MT_AUTH, Accept: "application/json" } })).json() as Record<string, unknown>;
    const { data: o } = await db.from("shop_orders").select("*").eq("order_id", orderId).maybeSingle();
    if (!o) return ok({ ok: true, unknown: true });
    const ts = String(st.transaction_status || "");
    const now = new Date().toISOString();
    if (PAID(st)) {
      if (Number(st.gross_amount) !== o.amount) return ok({ error: "amount" }, 400);
      if (o.status !== "paid") {
        await db.from("shop_orders").update({ status: "paid", paid_at: now, updated_at: now, pay_type: st.payment_type ?? null, raw: st }).eq("order_id", orderId);
        for (const t of unlocks(o)) await db.from("theme_owned").upsert({ user_id: o.user_id, theme: t, source: "midtrans", ref: orderId });
        await db.from("shop_log").insert({ actor: o.user_id, target: o.user_id, action: "grant", theme: o.theme, note: `Midtrans ${orderId} · Rp${o.amount.toLocaleString("id-ID")}` });
      }
    } else if (ts === "refund" || ts === "partial_refund") {
      if (o.status !== "refunded") {
        await db.from("shop_orders").update({ status: "refunded", updated_at: now, raw: st }).eq("order_id", orderId);
        await db.from("theme_owned").delete().eq("user_id", o.user_id).in("theme", unlocks(o)).eq("ref", orderId);
        await db.from("shop_log").insert({ actor: o.user_id, target: o.user_id, action: "revoke", theme: o.theme, note: `Refund Midtrans ${orderId}` });
      }
    } else if (FAILED.includes(ts) && o.status === "pending") {
      await db.from("shop_orders").update({ status: ts, updated_at: now, raw: st }).eq("order_id", orderId);
    }
    return ok();
  } catch (e) {
    return ok({ error: String((e as Error).message || e) }, 500);
  }
});
