// Hanafuda Play Online — WijayaPay webhook (its address is sent with every bill as callback_url).
// verify_jwt is off: WijayaPay has no user token. The X-Signature covers only ref_id, not status or amount,
// so the body is never trusted: the status is read again from WijayaPay before anything is unlocked.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { isWp, WP_ON, wpApply, wpSign } from "../_shared/wijaya.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return out({ status: true });
  if (!WP_ON) return out({ status: false, error: "not_configured" }, 500);
  try {
    const n = await req.json().catch(() => ({})) as Record<string, any>;
    const ref = String(n?.data?.ref_id || "");
    if (!ref || req.headers.get("x-signature")?.toLowerCase() !== wpSign(ref)) return out({ status: false, error: "signature" }, 401);
    if (!isWp(ref)) return out({ status: true });
    const { data: o, error } = await db.from("shop_orders").select("*").eq("order_id", ref).maybeSingle();
    if (error) throw error;
    if (o) {
      const apply = async () => (await wpApply(db, o, o.items?.length ? o.items : [o.theme])).status;
      // their status API can lag a few seconds behind, and a webhook is not sent twice: look again before giving up
      const want = ({ paid: "paid", refunded: "refunded" } as Record<string, string>)[String(n.status)];
      if (await apply() !== want && want) {
        const again = (async () => { for (const s of [2, 4, 8, 15]) { await new Promise((r) => setTimeout(r, s * 1000)); try { if (await apply() === want) return; } catch { /* next try */ } } console.error("wijaya-notify", ref, "belum", want); })();
        (globalThis as Record<string, any>).EdgeRuntime?.waitUntil(again);
      }
    }
    return out({ status: true });
  } catch (e) {
    console.error("wijaya-notify", (e as Error).message);
    return out({ status: false, error: "server" }, 500);
  }
});
