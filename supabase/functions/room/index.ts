// Hanafuda Play Online — authoritative Koi-Koi room server.
// Clients never see the deck order or the opponent's hand: each player fetches
// their own filtered view through the "sync" action; Realtime only sends ticks.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const admin = createClient(URL_, SERVICE, { auth: { persistSession: false } });

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
class Bad extends Error { constructor(m: string, public code = 400) { super(m); } }

/* ---------------- cards ---------------- */
type T = "B" | "A" | "R" | "C";
const SPEC: [T, string][][] = [
  [["B", "crane"], ["R", "poem"], ["C", ""], ["C", ""]],
  [["A", "warbler"], ["R", "poem"], ["C", ""], ["C", ""]],
  [["B", "curtain"], ["R", "poem"], ["C", ""], ["C", ""]],
  [["A", "cuckoo"], ["R", "red"], ["C", ""], ["C", ""]],
  [["A", "bridge"], ["R", "red"], ["C", ""], ["C", ""]],
  [["A", "butterfly"], ["R", "blue"], ["C", ""], ["C", ""]],
  [["A", "boar"], ["R", "red"], ["C", ""], ["C", ""]],
  [["B", "moon"], ["A", "geese"], ["C", ""], ["C", ""]],
  [["A", "sake"], ["R", "blue"], ["C", ""], ["C", ""]],
  [["A", "deer"], ["R", "blue"], ["C", ""], ["C", ""]],
  [["B", "rain"], ["A", "swallow"], ["R", "red"], ["C", "lightning"]],
  [["B", "phoenix"], ["C", ""], ["C", ""], ["C", ""]],
];
const CARD = SPEC.flatMap((m, mi) => m.map(([t, s], i) => ({ id: mi * 4 + i, m: mi, t, s })));
const C = (id: number) => CARD[id];

function yaku(ids: number[]): [string, number][] {
  const cs = ids.map(C), has = (s: string) => cs.some((c) => c.s === s);
  const B = cs.filter((c) => c.t === "B").length, A = cs.filter((c) => c.t === "A").length, R = cs.filter((c) => c.t === "R");
  const Cn = cs.filter((c) => c.t === "C").length + (has("sake") ? 1 : 0), rain = has("rain"), o: [string, number][] = [];
  if (B === 5) o.push(["Gokō", 10]); else if (B === 4) o.push(rain ? ["Ame-Shikō", 7] : ["Shikō", 8]); else if (B === 3 && !rain) o.push(["Sankō", 5]);
  if (has("curtain") && has("sake")) o.push(["Hanami-zake", 5]);
  if (has("moon") && has("sake")) o.push(["Tsukimi-zake", 5]);
  if (has("boar") && has("deer") && has("butterfly")) o.push(["Inoshikachō", 5]);
  if (A >= 5) o.push(["Tane", A - 4]);
  const p = R.filter((c) => c.s === "poem").length, b = R.filter((c) => c.s === "blue").length;
  if (p === 3 && b === 3) o.push(["Akatan-Aotan", 10]); else { if (p === 3) o.push(["Akatan", 5]); if (b === 3) o.push(["Aotan", 5]); }
  if (R.length >= 5) o.push(["Tanzaku", R.length - 4]);
  if (Cn >= 10) o.push(["Kasu", Cn - 9]);
  return o;
}
const score = (ids: number[]) => yaku(ids).reduce((a, y) => a + y[1], 0);
function instant(h: number[]): { name: string; cards: number[] } | null {
  const n = Array(12).fill(0); h.forEach((id) => n[C(id).m]++);
  const m = n.indexOf(4);
  if (m >= 0) return { name: "teshi", cards: h.filter((id) => C(id).m === m) };
  if (n.filter((x) => x === 2).length === 4) return { name: "kuttsuki", cards: h.slice() };
  return null;
}
function shuffle<X>(a: X[]): X[] {
  a = a.slice(); const r = new Uint32Array(a.length); crypto.getRandomValues(r);
  for (let i = a.length - 1; i > 0; i--) { const j = r[i] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------------- state ---------------- */
type Last = { by: number; played?: number; playTake?: number[]; drawn?: number; drawTake?: number[] } | null;
interface S {
  players: string[]; names: string[]; rounds: number; start: number; coins: number[]; round: number; dealer: number;
  deck: number[]; hands: number[][]; field: number[]; cap: number[][]; koi: number[]; klog: number[][][]; last: number[];
  turn: number; phase: "waiting" | "play" | "choose" | "decide" | "roundEnd" | "over" | "left";
  pending: { p: number; card: number; options: number[] } | null; decider: number; ready: boolean[];
  log: Last; result: Record<string, unknown> | null; reveal: number | null; lift: number[]; seq: number; leftBy: number | null;
}

function take(s: S, p: number, card: number, target: number | null): number[] {
  const m = C(card).m, ms = s.field.filter((id) => C(id).m === m);
  if (!ms.length) { s.field.push(card); return []; }
  let tk: number[];
  if (ms.length === 2) { if (target == null || !ms.includes(target)) throw new Bad("pilih kartu meja"); tk = [target]; }
  else tk = ms;
  s.field = s.field.filter((id) => !tk.includes(id));
  s.cap[p].push(card, ...tk);
  return tk;
}
function nextRound(s: S) {
  s.round++;
  let d: number[];
  do { d = shuffle(CARD.map((c) => c.id)); } while ((() => { const n = Array(12).fill(0); d.slice(16, 24).forEach((id) => n[C(id).m]++); return n.includes(4); })());
  const first = 1 - s.dealer;
  s.hands = [[], []]; s.hands[first] = d.slice(0, 8); s.hands[s.dealer] = d.slice(8, 16);
  s.field = d.slice(16, 24); s.deck = d.slice(24);
  s.cap = [[], []]; s.koi = [0, 0]; s.klog = [[], []]; s.last = [0, 0];
  s.turn = s.dealer; s.phase = "play"; s.pending = null; s.ready = [false, false]; s.log = null; s.result = null; s.reveal = null; s.lift = [];
  const inst = [instant(s.hands[0]), instant(s.hands[1])];
  if (inst[0] || inst[1]) {
    const w = inst[s.dealer] ? s.dealer : inst[0] ? 0 : 1, it = inst[w]!;
    s.lift = it.cards; s.reveal = w;
    endRound(s, w, it.name, it.cards);
  }
}
function endRound(s: S, w: number | null, special?: string, cards?: number[]) {
  let pts = 0, pay = 0; const mults: string[] = [];
  if (w !== null) {
    if (special) pts = 6;
    else { pts = score(s.cap[w]); if (pts >= 7) { pts *= 2; mults.push("seven"); } if (s.koi[1 - w]) { pts *= 2; mults.push("koi"); } }
    pay = Math.min(pts, s.coins[1 - w]); s.coins[w] += pay; s.coins[1 - w] -= pay; s.dealer = w;
  }
  const over = s.coins[0] <= 0 || s.coins[1] <= 0 || s.round >= s.rounds;
  s.result = { winner: w, pts, pay, special: special || null, cards: cards || null, mults, yaku: w === null || special ? [] : yaku(s.cap[w]).map((y) => y[0]), over };
  s.phase = over ? "over" : "roundEnd"; s.ready = [false, false]; s.pending = null;
}
function afterDraw(s: S, p: number) {
  const tot = score(s.cap[p]);
  if (tot > s.last[p]) {
    s.last[p] = tot;
    if (!s.hands[p].length) return endRound(s, p);
    s.phase = "decide"; s.decider = p; return;
  }
  passTurn(s, p);
}
function passTurn(s: S, p: number) {
  if (!s.hands[0].length && !s.hands[1].length) return endRound(s, null);
  s.turn = 1 - p; s.phase = "play";
}

function act(s: S, p: number, b: Record<string, unknown>) {
  const a = b.action;
  if (s.phase === "left" || (s.phase === "over" && a !== "leave")) throw new Bad("pertandingan sudah selesai");
  if (a === "play") {
    if (s.phase !== "play" || s.turn !== p) throw new Bad("bukan giliranmu");
    const card = Number(b.card), target = b.target == null ? null : Number(b.target);
    if (!s.hands[p].includes(card)) throw new Bad("kartu tidak ada di tanganmu");
    s.hands[p] = s.hands[p].filter((id) => id !== card);
    const playTake = take(s, p, card, target);
    const drawn = s.deck.pop()!;
    s.log = { by: p, played: card, playTake, drawn };
    const ms = s.field.filter((id) => C(id).m === C(drawn).m);
    if (ms.length === 2) { s.phase = "choose"; s.pending = { p, card: drawn, options: ms }; return; }
    s.log.drawTake = take(s, p, drawn, null);
    return afterDraw(s, p);
  }
  if (a === "choose") {
    if (s.phase !== "choose" || s.pending?.p !== p) throw new Bad("tidak ada pilihan");
    const t = Number(b.target); if (!s.pending.options.includes(t)) throw new Bad("pilihan tidak valid");
    const card = s.pending.card; s.pending = null;
    s.log = { ...(s.log || { by: p }), drawTake: take(s, p, card, t) };
    return afterDraw(s, p);
  }
  if (a === "decide") {
    if (s.phase !== "decide" || s.decider !== p) throw new Bad("tidak ada keputusan");
    s.log = null;
    if (b.stop) return endRound(s, p);
    s.koi[p]++; s.klog[p].push(s.cap[p].slice());
    return passTurn(s, p);
  }
  if (a === "ready") {
    if (s.phase !== "roundEnd") throw new Bad("ronde belum selesai");
    s.ready[p] = true;
    if (s.ready[0] && s.ready[1]) nextRound(s);
    return;
  }
  if (a === "leave") { if (s.phase !== "over") { s.phase = "left"; s.leftBy = p; } return; }
  throw new Bad("aksi tidak dikenal");
}

function view(s: S, p: number, status: string) {
  const o = 1 - p, rel = (x: number | null) => (x === null ? null : x === p ? 0 : 1);
  const r = s.result as Record<string, unknown> | null;
  return {
    me: p, status, seq: s.seq, names: [s.names[p], s.names[o]], round: s.round, rounds: s.rounds, start: s.start,
    coins: [s.coins[p], s.coins[o]], dealer: rel(s.dealer), turn: rel(s.turn), phase: s.phase,
    hand: s.hands[p] || [], oppCount: (s.hands[o] || []).length,
    oppHand: s.reveal === o ? s.hands[o] : null, lift: s.lift || [],
    field: s.field || [], deckCount: (s.deck || []).length, cap: [s.cap[p] || [], s.cap[o] || []],
    koi: [s.koi[p], s.koi[o]], klog: [s.klog[p] || [], s.klog[o] || []],
    last: s.log ? { ...s.log, by: rel(s.log.by) } : null,
    pending: s.pending ? { mine: s.pending.p === p, card: s.pending.card, options: s.pending.options } : null,
    decide: s.phase === "decide" ? { mine: s.decider === p } : null,
    ready: [s.ready[p], s.ready[o]],
    result: r ? { ...r, winner: rel(r.winner as number | null) } : null,
    leftBy: rel(s.leftBy),
  };
}

// Realtime only carries a tick (room id + seq). Each player then asks for their own view via "sync".
async function publish(roomId: string, s: S, _status: string) {
  const { error } = await admin.from("room_ticks").upsert({ room_id: roomId, seq: s.seq, updated_at: new Date().toISOString() });
  if (error) throw new Bad(error.message, 500);
}

const CODE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const mkCode = () => { const r = new Uint32Array(6); crypto.getRandomValues(r); return [...r].map((x) => CODE[x % CODE.length]).join(""); };
const cleanName = (n: unknown) => String(n ?? "").replace(/[<>]/g, "").trim().slice(0, 20) || "Pemain";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const auth = req.headers.get("Authorization") || "";
    const uc = createClient(URL_, ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
    const { data: u, error: ue } = await uc.auth.getUser();
    if (ue || !u?.user) throw new Bad("belum masuk", 401);
    const uid = u.user.id;
    const b = await req.json().catch(() => ({})) as Record<string, unknown>;

    if (b.action === "create") {
      const rounds = [3, 6, 12].includes(Number(b.rounds)) ? Number(b.rounds) : 6;
      const ask = Number(b.coins);
      // starting coins: the host's custom amount (5-500, from the Advanced menu) or the default for the match length
      const coins = Number.isInteger(ask) && ask >= 5 && ask <= 500 ? ask : (({ 3: 20, 6: 30, 12: 50 } as Record<number, number>)[rounds] ?? 30);
      const name = cleanName(b.name);
      await admin.from("profiles").upsert({ id: uid, name });
      let room: { id: string; code: string } | null = null;
      for (let i = 0; i < 5 && !room; i++) {
        const { data, error } = await admin.from("rooms").insert({ code: mkCode(), host: uid, settings: { rounds, coins } }).select("id,code").single();
        if (!error) room = data;
      }
      if (!room) throw new Bad("gagal membuat ruangan", 500);
      const s: S = { players: [uid, ""], names: [name, ""], rounds, start: coins, coins: [coins, coins], round: 0, dealer: Math.random() < 0.5 ? 0 : 1,
        deck: [], hands: [[], []], field: [], cap: [[], []], koi: [0, 0], klog: [[], []], last: [0, 0], turn: 0, phase: "waiting", pending: null, decider: 0,
        ready: [false, false], log: null, result: null, reveal: null, lift: [], seq: 1, leftBy: null };
      await admin.from("room_state").insert({ room_id: room.id, state: s, seq: 1 });
      await publish(room.id, s, "waiting");
      return json({ room: room.id, code: room.code });
    }

    if (b.action === "join") {
      const code = String(b.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
      const { data: room } = await admin.from("rooms").select("*").eq("code", code).maybeSingle();
      if (!room) throw new Bad("kode ruangan tidak ditemukan", 404);
      if (room.host === uid || room.guest === uid) return json({ room: room.id, code: room.code });
      if (room.guest || room.status !== "waiting") throw new Bad("ruangan sudah penuh", 409);
      const name = cleanName(b.name);
      await admin.from("profiles").upsert({ id: uid, name });
      const { data: upd } = await admin.from("rooms").update({ guest: uid, status: "playing", updated_at: new Date().toISOString() }).eq("id", room.id).is("guest", null).select("id");
      if (!upd?.length) throw new Bad("ruangan sudah penuh", 409);
      const { data: st } = await admin.from("room_state").select("state,seq").eq("room_id", room.id).single();
      const s = st!.state as S; s.players[1] = uid; s.names[1] = name; s.seq = st!.seq + 1;
      nextRound(s);
      await admin.from("room_state").update({ state: s, seq: s.seq, updated_at: new Date().toISOString() }).eq("room_id", room.id);
      await publish(room.id, s, "playing");
      return json({ room: room.id, code: room.code });
    }

    // actions inside a room
    const roomId = String(b.room || "");
    const { data: room } = await admin.from("rooms").select("*").eq("id", roomId).maybeSingle();
    if (!room) throw new Bad("ruangan tidak ditemukan", 404);
    const p = room.host === uid ? 0 : room.guest === uid ? 1 : -1;
    if (p < 0) throw new Bad("kamu bukan pemain di ruangan ini", 403);
    if (b.action === "sync") {
      const { data: st } = await admin.from("room_state").select("state").eq("room_id", roomId).single();
      return json({ view: view(st!.state as S, p, room.status) });
    }
    for (let attempt = 0; attempt < 3; attempt++) {
      const { data: st } = await admin.from("room_state").select("state,seq").eq("room_id", roomId).single();
      const s = st!.state as S;
      if (b.action === "leave" && s.phase === "waiting") {
        await admin.from("rooms").update({ status: "left" }).eq("id", roomId);
        s.phase = "left"; s.leftBy = p; s.seq = st!.seq + 1;
        await admin.from("room_state").update({ state: s, seq: s.seq }).eq("room_id", roomId);
        await publish(roomId, s, "left"); return json({ ok: true });
      }
      act(s, p, b);
      s.seq = st!.seq + 1;
      const { data: ok } = await admin.from("room_state").update({ state: s, seq: s.seq, updated_at: new Date().toISOString() }).eq("room_id", roomId).eq("seq", st!.seq).select("room_id");
      if (!ok?.length) continue; // someone else wrote first: retry on fresh state
      const status = s.phase === "over" ? "done" : s.phase === "left" ? "left" : "playing";
      if (status !== room.status) await admin.from("rooms").update({ status, updated_at: new Date().toISOString() }).eq("id", roomId);
      await publish(roomId, s, status);
      return json({ ok: true, seq: s.seq });
    }
    throw new Bad("server sibuk, coba lagi", 409);
  } catch (e) {
    const code = e instanceof Bad ? e.code : 500;
    return json({ error: e instanceof Error ? e.message : String(e) }, code);
  }
});
