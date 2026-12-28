// Hanafuda Play Online — Polar webhook (registered in Polar by _shared/polar.ts on the first checkout).
// verify_jwt is off: Polar has no user token. The signature is not checked, because Polar shows the signing secret only once,
// when the endpoint is made. It isn't needed either: the body only says which of our orders to look at (an id nobody can guess),
// and the status is always read again from Polar with our own token before anything is unlocked or taken back.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { PL_ON, plApply } from "../_shared/polar.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return out({ ok: true });
  if (!PL_ON) return out({ error: "not_configured" }, 500);
  try {
    const n = await req.json().catch(() => ({})) as Record<string, any>, ref = String(n?.data?.metadata?.order_id || "");
    if (!["order.paid", "order.refunded"].includes(n?.type) || !ref) return out({ ok: true });
    const { data: o, error } = await db.from("shop_orders").select("*").eq("order_id", ref).maybeSingle();
    if (error) throw error;
    if (!o) return out({ ok: true });
    const { status } = await plApply(db, o);
    if (status === "amount_mismatch") console.error("polar-notify", ref, status);
    // not there yet = Polar's own API is a moment behind, or did not answer: any answer but 2xx makes Polar send this again
    const done = [n.data.status === "refunded" ? "refunded" : "paid", "refunded", "amount_mismatch"].includes(status);
    return done ? out({ ok: true }) : out({ error: "later" }, 503);
  } catch (e) {
    console.error("polar-notify", (e as Error).message);
    return out({ error: "server" }, 500);
  }
});
