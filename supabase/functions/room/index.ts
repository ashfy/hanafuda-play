// Hanafuda Play Online — authoritative Koi-Koi room server.
// Clients never see the deck order or the opponent's hand: each player fetches
// their own filtered view through the "sync" action; Realtime only sends ticks.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(URL_, SERVICE, { auth: { persistSession: false } });

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
class Bad extends Error { constructor(m: string, public code = 400) { super(m); } }
// The gateway already checked the token's signature (verify_jwt), so its claims can be read here without a call to the auth server.
function claims(auth: string): Record<string, unknown> {
  try {
    const p = auth.replace(/^Bearer\s+/i, "").split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(p.padEnd(Math.ceil(p.length / 4) * 4, "=")));
  } catch { return {}; }
}
// work that the player does not need to wait for (realtime tick, room status) runs after the response
declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;
const later = async (p: Promise<unknown>) => { if (typeof EdgeRuntime !== "undefined" && EdgeRuntime?.waitUntil) EdgeRuntime.waitUntil(p.catch(() => {})); else await p; };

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

// House rules a friend room's host can pick (Advanced → Rules). Missing = Hanafuda Play's own rules.
// sake: Hanami/Tsukimi-zake on; rain: the Rain Man voids them; sk: the sake cup also counts as Kasu; nin: Nintendo-style +1 for
// extra cards on Inoshikachō/Akatan/Aotan; tsuki: Tsukifuda (all 4 cards of the round's month, +4); inst: Teshi/Kuttsuki;
// draw6: a round nobody wins gives the Oya 6 points; alt: the Oya alternates every round instead of going to the winner;
// und: show the Oya draw before round 1 (only a scene on screen: who is first is always picked here, at random).
type RU = { sake: number; rain: number; sk: number; nin: number; tsuki: number; inst: number; draw6: number; alt: number; und: number };
const RU_DEF: RU = { sake: 1, rain: 0, sk: 1, nin: 0, tsuki: 0, inst: 1, draw6: 0, alt: 0, und: 1 };
function cleanRu(x: unknown): RU | null {
  if (!x || typeof x !== "object") return null;
  const o = { ...RU_DEF }, src = x as Record<string, unknown>;
  for (const k of Object.keys(RU_DEF) as (keyof RU)[]) if (k in src) o[k] = src[k] ? 1 : 0;
  return (Object.keys(RU_DEF) as (keyof RU)[]).every((k) => o[k] === RU_DEF[k]) ? null : o;
}
function yaku(ids: number[], ru?: RU | null, mon = -1): [string, number][] {
  const cs = ids.map(C), has = (s: string) => cs.some((c) => c.s === s);
  const B = cs.filter((c) => c.t === "B").length, A = cs.filter((c) => c.t === "A").length, R = cs.filter((c) => c.t === "R");
  const Cn = cs.filter((c) => c.t === "C").length + (has("sake") && (!ru || ru.sk) ? 1 : 0), rain = has("rain"), o: [string, number][] = [];
  const sake = !ru || (ru.sake && !(ru.rain && rain)), ex = (n: number) => (ru && ru.nin ? Math.max(0, n) : 0);
  if (B === 5) o.push(["Gokō", 10]); else if (B === 4) o.push(rain ? ["Ame-Shikō", 7] : ["Shikō", 8]); else if (B === 3 && !rain) o.push(["Sankō", 5]);
  if (sake && has("curtain") && has("sake")) o.push(["Hanami-zake", 5]);
  if (sake && has("moon") && has("sake")) o.push(["Tsukimi-zake", 5]);
  if (has("boar") && has("deer") && has("butterfly")) o.push(["Inoshikachō", 5 + ex(A - 3)]);
  if (A >= 5) o.push(["Tane", A - 4]);
  const p = R.filter((c) => c.s === "poem").length, b = R.filter((c) => c.s === "blue").length;
  if (p === 3 && b === 3) o.push(["Akatan-Aotan", 10 + ex(R.length - 6)]); else { if (p === 3) o.push(["Akatan", 5 + ex(R.length - 3)]); if (b === 3) o.push(["Aotan", 5 + ex(R.length - 3)]); }
  if (R.length >= 5) o.push(["Tanzaku", R.length - 4]);
  if (Cn >= 10) o.push(["Kasu", Cn - 9]);
  if (ru && ru.tsuki && mon >= 0 && cs.filter((c) => c.m === mon).length === 4) o.push(["Tsukifuda", 4]);
  return o;
}
const score = (ids: number[]) => yaku(ids).reduce((a, y) => a + y[1], 0);
// a room's own rules: the yaku and score of a pile, with the round's month for Tsukifuda
const ys = (s: S, ids: number[]) => yaku(ids, s.ru, s.round ? (s.round - 1) % 12 : -1);
const scs = (s: S, ids: number[]) => ys(s, ids).reduce((a, y) => a + y[1], 0);

/* ---------------- Arena Musim: monthly seasonal modes ---------------- */
// One mode per month (WIB). Rotation (Zaenal 15 Dec): Ninja, Samurai, Shogun, Matsuri; Emperor left the rotation.
// December 2026 is Shogun; from January 2027: Jan Ninja, Feb Samurai, Mar Shogun, Apr Matsuri, May Ninja, ...
// Matsuri joined the public rotation 16 Dec (first month April 2027). The arena is open from the 5th to the end of the month.
const BANK_ = 60000, ADD_ = 10000;
type Mode = "ninja" | "samurai" | "emperor" | "emperor2" | "matsuri";
const MODES: Mode[] = ["ninja", "samurai", "emperor2", "matsuri"]; // the modes in the monthly rotation (emperor2 = Shogun)
const DEV_MODES: Mode[] = MODES;                          // Developer: any rotation mode, any day
const ROT: (Mode | null)[] = ["ninja", "samurai", "emperor2", "matsuri"];
function seasonNow(now = Date.now()) {
  const d = new Date(now + 7 * 3600e3); // WIB
  const y = d.getUTCFullYear(), m = d.getUTCMonth();
  const mode = y === 2026 && m === 11 ? "emperor2" : ROT[m % 4];
  return { mode: (mode || "ninja") as Mode, mkey: `${y}-${String(m + 1).padStart(2, "0")}`, month: m, open: !!mode && d.getUTCDate() >= 5 };
}
// rounds, starting coins, time bank and the bonus added each turn
const PRESET: Record<Mode, { rounds: number; coins: number; bank: number; add: number }> = {
  ninja: { rounds: 3, coins: 20, bank: 20000, add: 4000 },
  samurai: { rounds: 0, coins: 20, bank: BANK_, add: ADD_ }, // 0 = no round limit: play until someone is bankrupt
  emperor: { rounds: 6, coins: 50, bank: BANK_, add: ADD_ },
  emperor2: { rounds: 6, coins: 40, bank: BANK_, add: ADD_ },
  matsuri: { rounds: 6, coins: 30, bank: BANK_, add: ADD_ }, // standard Koi-Koi (same as Ranked) until Zaenal picks other rules
};
// Ninja, new clock (Zaenal 22 Dec): no time bank. Each of the 8 turns of a round has its own time, 10 s down to 4 s;
// Stop / Koi-Koi has its own 5 s. Running out costs 1 of 3 shuriken (for the whole match) and the server plays for you:
// a random card, or Stop. No shuriken left = the match is lost.
// NIN_PUBLIC true (Zaenal 23 Dec): the monthly Ninja uses it too; false = only the Developer test arena (also in arena.js).
const NIN_PUBLIC = true;
const NIN_TURN = [10, 10, 9, 8, 7, 6, 5, 4].map((x) => x * 1000), NIN_KOI = 5000, NIN_PICK = 3000, NIN_LIVES = 3, NIN_LAG = 1000, NIN_NET = 600;
const ninTurn = (s: S, p: number) => NIN_TURN[Math.min(7, Math.max(0, 8 - s.hands[p].length))];
// Matsuri (Developer trial, Zaenal 15 Dec): every player duels with one set theme, which opens two months at a time
// per player: duel 1 = Jan-Feb cards in the theme, the rest Klasik; each counted duel +2 months; duel 6 on = all 48.
// Counted: every finished duel (win, loss or draw); not counted for whoever surrendered or ran out of time
// (their opponent's duel still counts). Progress lives on the ladder row (arena_players.mprog), so a new
// Matsuri (new mkey) starts again from Jan-Feb. Skins are off in Matsuri.
const MATSURI_THEME = "kontemporer";
const matMonths = (prog: number) => Math.min(12, 2 * (prog + 1));
// Emperor v2 (Developer trial, Zaenal 15 Dec): the yaku total at stop, times (own Koi-Koi + 1): 1 koi ×2, 2 koi ×3, ...;
// no "7 points or more ×2", no cuts; the opponent's Koi-Koi still doubles.
// Emperor: every yaku ever reached in the round keeps counting. Each Koi-Koi closes a stage whose value is
// the sum of all yaku reached so far; the payout is the sum of all stages, the last one included.
// e.g. Sankō → koi → Ame-Shikō → koi → Gokō = 5 + (5+7) + (5+7+10) = 39
// One cut, set by how many Koi-Koi had been called in the round (both players) when the winner stops: none −4,
// one −2, two or more none; a stage closed by a Koi-Koi loses its cut (Zaenal, 15 Dec). The stages are added up
// first, doubled if the opponent had called Koi-Koi, and only then is the cut taken off. The hand above keeps 39.
// A takeover is never negative (at least 1 × 2 − 2); a plain early stop can be (Kasu before any Koi-Koi:
// 1 − 4 = −3), and then the round winner pays the opponent.
const EMP_CUT = (n: number) => (n <= 0 ? 4 : n === 1 ? 2 : 0);
function emperorStages(snaps: number[][], final: number[], _at?: number[], finalAt?: number): { stages: number[]; cuts: number[] } {
  const seen = new Map<string, number>(), stages: number[] = [], cuts: number[] = [];
  [...snaps, final].forEach((ids, i) => {
    for (const [n, v] of yaku(ids)) seen.set(`${n}:${v}`, v);
    stages.push([...seen.values()].reduce((a, b) => a + b, 0));
    cuts.push(i < snaps.length ? 0 : EMP_CUT(finalAt ?? snaps.length));
  });
  return { stages, cuts };
}
function emperorPts(s: S, w: number) {
  const { stages, cuts } = emperorStages(s.klog[w] || [], s.cap[w], s.kat?.[w], s.koi[0] + s.koi[1]);
  const base = stages.reduce((a, b) => a + b, 0), cut = cuts.reduce((a, b) => a + b, 0), x2 = s.koi[1 - w] > 0;
  return { stages, cuts, base, cut, x2, pts: base * (x2 ? 2 : 1) - cut };
}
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
  deck: number[]; hands: number[][]; field: number[]; cap: number[][]; koi: number[]; klog: number[][][]; kat?: number[][]; last: number[];
  turn: number; phase: "waiting" | "play" | "choose" | "decide" | "roundEnd" | "over" | "left";
  pending: { p: number; card: number; options: number[] } | null; decider: number; ready: boolean[];
  log: Last; result: Record<string, unknown> | null; reveal: number | null; lift: number[]; seq: number; leftBy: number | null;
  // ranked: time bank per player (Master Duel style), match end info and rating change
  bot?: boolean; botD?: number; bank?: number; add?: number;
  ranked?: boolean; timed?: boolean; clock?: number[]; actor?: number; tStart?: number; tKey?: string; reAt?: number;
  final?: { winner: number | null; reason: string } | null;
  y3?: number | null; y3k?: string; // 3D scene: whose clock was held in the last action, and the turn it was given for
  // friend rooms: who has left the result screen, and which match of the room this is (rematches)
  gone?: boolean[]; match?: number; rated?: { old: number[]; r: number[]; d: number[]; tier?: number[]; bk?: boolean; same?: boolean } | null;
  // Arena Musim (monthly seasonal ladder): the month's mode, its key (YYYY-MM) and the ladder result
  ru?: RU | null; e2?: boolean; // friend rooms: house rules and Shogun scoring picked by the host
  arena?: boolean; mode?: Mode; mkey?: string; dev?: boolean; // dev: a developer's trial room, on its own test ladder (mkey dev-<mode>)
  ladder?: { old: number[]; tier: number[]; streak: number[]; tw: number[]; up: boolean[]; mp?: number[]; mc?: boolean[]; same?: boolean } | null;
  // Ninja: shuriken left, the full time of the clock now shown per player, and when the scenes on screen end
  nin?: { left: number[]; full: number[]; scene: number } | null;
  // Matsuri: the theme, each player's progress (counted duels) when the match began, and the theme's key
  // ks: the keys of the Matsuri copy, one per two months (theme_keys 'mat:<theme>-<g>'); each player only gets the ones they opened
  mat?: { theme: string; prog: number[]; ks: string[] } | null;
  // card artworks each player wears (card id -> art id, checked against theme_owned) and the keys of the
  // opponent-view copies (theme_keys 'artc:<set>-<cid>': card picture only, never the pop-out)
  arts?: (Record<string, string> | null)[]; akeys?: Record<string, string>;
}

/* ---------------- time bank ---------------- */
const BANK = BANK_, ADD = ADD_, LAG = 3000, RE_WAIT = 25000;
function actorOf(s: S): number {
  if (s.phase === "play") return s.turn;
  if (s.phase === "choose") return s.pending ? s.pending.p : -1;
  if (s.phase === "decide") return s.decider;
  return -1;
}
// charge the acting player for the time since their clock started
function spend(s: S, now: number) {
  if (!s.timed || s.actor == null || s.actor < 0) return;
  s.clock![s.actor] -= Math.max(0, now - (s.tStart || now));
  s.tStart = now;
}
const lagOf = (s: S) => (s.nin ? NIN_LAG : LAG);
const leftMs = (s: S, a: number, now: number) => s.clock![a] - Math.max(0, now - (s.tStart || now));
// the Oya draw before round 1 of a new match: both players pick a card on screen (up to 4 s each, then it is picked for them),
// so the first clock starts later. game.html lets them pick only when at least 9 s are left before tStart.
const OYA_MS = 14000;
const drawn = (s: S) => (s.match || 1) === 1 && (!s.ru || !!s.ru.und);
// start the clock of whoever must act now; the grace covers the card animations on screen (timer paused there)
function arm(s: S, now: number, pre?: Snap) {
  if (!s.timed) return;
  const a = actorOf(s);
  if (s.nin) return armNin(s, a, now, pre);
  if (a < 0) { s.actor = -1; if (s.phase === "roundEnd") s.reAt = now; return; }
  let grace = 2000;
  if (s.phase === "play") {
    const key = `${s.round}:${s.hands[0].length + s.hands[1].length}:${s.turn}`;
    if (key !== s.tKey) { s.tKey = key; s.clock![a] = Math.min(s.bank ?? BANK, s.clock![a] + (s.add ?? ADD)); grace = s.hands[0].length + s.hands[1].length === 16 ? (s.round === 1 && drawn(s) ? OYA_MS : 5000) : 3200; }
  }
  s.actor = a; s.tStart = now + grace;
}
// Ninja: how long the scenes of the last action take on screen (the waits in game.html applyView at normal speed),
// so that a 4-second turn really starts after them
type Snap = { round: number; phase: string; koi: number; last: number[]; lives: number };
const snap = (s: S): Snap => ({ round: s.round, phase: s.phase, koi: s.koi[0] + s.koi[1], last: s.last.slice(), lives: s.nin ? s.nin.left[0] + s.nin.left[1] : 0 });
function sceneMs(s: S, pre?: Snap): number {
  if (!pre || pre.round !== s.round) return s.round === 1 ? (drawn(s) ? OYA_MS : 6800) : 2650; // deal and banners (round 1: also opening the table and the Oya draw)
  let ms = s.nin!.left[0] + s.nin!.left[1] < pre.lives ? 1100 : 0;
  if (s.koi[0] + s.koi[1] > pre.koi) return ms + 1200;
  const L = s.log; if (!L) return ms;
  const t = (x?: number[]) => (x && x.length ? 970 : 450);
  if (pre.phase === "play") ms += t(L.playTake) + 700 + (L.drawTake ? t(L.drawTake) : 0);
  else if (pre.phase === "choose") ms += t(L.drawTake);
  for (const p of [0, 1]) if (s.last[p] > pre.last[p]) ms += 1400 * ys(s, s.cap[p]).length;
  return ms;
}
function armNin(s: S, a: number, now: number, pre?: Snap) {
  const n = s.nin!, fresh = !pre || pre.round !== s.round;
  n.scene = (fresh ? now : Math.max(n.scene, now)) + sceneMs(s, pre);
  if (a < 0) { s.actor = -1; if (s.phase === "roundEnd") s.reAt = now; return; }
  if (s.phase === "play") s.clock![a] = n.full[a] = ninTurn(s, a);
  else if (s.phase === "decide") s.clock![a] = n.full[a] = NIN_KOI;
  else s.clock![a] = Math.max(NIN_PICK, s.clock![a]); // picking for the drawn card: the rest of the turn, at least 3 s
  s.clock![1 - a] = n.full[1 - a] = ninTurn(s, 1 - a); // the waiting player sees the time of their next turn
  s.actor = a; s.tStart = n.scene + NIN_NET;
}
// Ninja: time is up for player a. One shuriken less and an automatic move, or the match is lost with the last one.
function missNin(s: S, a: number) {
  s.clock![a] = 0;
  if (--s.nin!.left[a] <= 0) { s.nin!.left[a] = 0; return endMatch(s, 1 - a, "timeout"); }
  const any = (x: number[]) => x[Math.floor(Math.random() * x.length)];
  if (s.phase === "decide") return act(s, a, { action: "decide", stop: true });
  if (s.phase === "play") {
    const card = any(s.hands[a]), ms = s.field.filter((id) => C(id).m === C(card).m);
    act(s, a, { action: "play", card, target: ms.length === 2 ? any(ms) : null });
  }
  if ((s.phase as string) === "choose") act(s, a, { action: "choose", target: any(s.pending!.options) });
}
// 3D scene (yaku3d.js) on the acting player's screen, right when their capture makes a yaku worth all of the opponent's
// coins. The clock waits for it. The server checks the condition itself, so asking (y3) never gives time otherwise;
// at most once per turn. Y3_PUBLIC false = developers (shop_admins) only.
const Y3_PUBLIC = false, Y3_MS = 6500;
function stopPts(s: S, p: number): number {
  const b = scs(s, s.cap[p]); if (!b) return 0;
  const k = s.koi[1 - p] ? 2 : 1;
  if (s.mode === "emperor") return emperorPts(s, p).pts;
  if (s.mode === "emperor2" || s.e2) return b * (s.koi[p] + 1) * k;
  return b * (b >= 7 ? 2 : 1) * k * (s.mode === "samurai" && s.round >= 9 ? s.round - 7 : 1);
}
function y3Grant(s: S, p: number, before: number) {
  if (!s.timed || !(s.phase === "decide" ? s.decider === p : s.phase === "choose" && s.pending?.p === p)) return;
  if (scs(s, s.cap[p]) <= before || stopPts(s, p) < s.coins[1 - p]) return;
  const key = `${s.match || 1}:${s.round}:${s.hands[0].length + s.hands[1].length}`;
  if (s.y3k === key) return;
  s.y3k = key; s.y3 = p; s.tStart = (s.tStart || Date.now()) + Y3_MS;
  if (s.nin) s.nin.scene += Y3_MS;
}
function endMatch(s: S, winner: number | null, reason: string) {
  s.phase = "over"; s.final = { winner, reason }; s.pending = null; s.actor = -1;
  if (!s.result) s.result = { winner: null, pts: 0, pay: 0, special: null, cards: null, mults: [], yaku: [], over: true };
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
  s.cap = [[], []]; s.koi = [0, 0]; s.klog = [[], []]; s.kat = [[], []]; s.last = [0, 0];
  s.turn = s.dealer; s.phase = "play"; s.pending = null; s.ready = [false, false]; s.log = null; s.result = null; s.reveal = null; s.lift = [];
  const inst = s.ru && !s.ru.inst ? [null, null] : [instant(s.hands[0]), instant(s.hands[1])];
  if (inst[0] || inst[1]) {
    const w = inst[s.dealer] ? s.dealer : inst[0] ? 0 : 1, it = inst[w]!;
    s.lift = it.cards; s.reveal = w;
    endRound(s, w, it.name, it.cards);
  }
}
function endRound(s: S, w: number | null, special?: string, cards?: number[]) {
  const d0 = s.dealer;
  if (w === null && s.ru?.draw6) { w = s.dealer; special = "oya6"; cards = []; } // house rule: a drawn round pays the Oya 6
  let pts = 0, pay = 0; const mults: string[] = []; let stages: number[] | null = null, cuts: number[] | null = null, base = 0, cut = 0;
  if (w !== null) {
    if (special) pts = 6;
    else if (s.mode === "emperor") {
      // Emperor: stacked stages, no "7 points or more" doubling; the opponent's Koi-Koi doubles, then the cuts
      const e = emperorPts(s, w); stages = e.stages; cuts = e.cuts; base = e.base; cut = e.cut; pts = e.pts;
      if (e.x2) mults.push("koi");
    } else if (s.mode === "emperor2" || s.e2) {
      pts = base = scs(s, s.cap[w]);
      if (s.koi[w]) { pts *= s.koi[w] + 1; mults.push("kmul" + (s.koi[w] + 1)); }
      if (s.koi[1 - w]) { pts *= 2; mults.push("koi"); }
    } else {
      pts = base = scs(s, s.cap[w]);
      if (pts >= 7) { pts *= 2; mults.push("seven"); } if (s.koi[1 - w]) { pts *= 2; mults.push("koi"); }
    }
    // Samurai: from round 9 the payout is multiplied by round − 7 (×2, ×3, ×4, ...)
    if (s.mode === "samurai" && s.round >= 9) { pts *= s.round - 7; mults.push("bushido" + (s.round - 7)); }
    pay = pts >= 0 ? Math.min(pts, s.coins[1 - w]) : -Math.min(-pts, s.coins[w]); s.coins[w] += pay; s.coins[1 - w] -= pay; s.dealer = w;
  }
  if (s.ru?.alt) s.dealer = 1 - d0; // house rule: the Oya alternates
  const over = s.coins[0] <= 0 || s.coins[1] <= 0 || (s.rounds > 0 && s.round >= s.rounds);
  s.result = { winner: w, pts, pay, special: special || null, cards: cards || null, mults, yaku: w === null || special ? [] : ys(s, s.cap[w]).map((y) => y[0]), over, base, stages, cuts, cut };
  s.phase = over ? "over" : "roundEnd"; s.ready = [false, false]; s.pending = null;
  if (over) s.final = { winner: s.coins[0] === s.coins[1] ? null : s.coins[0] > s.coins[1] ? 0 : 1, reason: "coins" };
}
function afterDraw(s: S, p: number) {
  const tot = scs(s, s.cap[p]);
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
  if (s.phase === "left" || (s.phase === "over" && a !== "leave" && a !== "rematch")) throw new Bad("pertandingan sudah selesai");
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
    (s.kat ??= [[], []])[p].push(s.koi[0] + s.koi[1]); s.koi[p]++; s.klog[p].push(s.cap[p].slice());
    return passTurn(s, p);
  }
  if (a === "ready") {
    if (s.phase !== "roundEnd") throw new Bad("ronde belum selesai");
    s.ready[p] = true; if (s.bot) s.ready[1] = true;
    if (s.ready[0] && s.ready[1]) nextRound(s);
    return;
  }
  if (a === "rematch") {
    // friend rooms only: the host starts a new match with the same settings; the loser of the last match plays first
    if (s.phase !== "over") throw new Bad("pertandingan belum selesai");
    if (s.ranked || s.bot || s.arena) throw new Bad("tidak tersedia di ranked");
    if (p !== 0) throw new Bad("hanya pembuat ruangan yang bisa memulai lagi");
    if (s.gone?.[1]) throw new Bad("lawan sudah keluar");
    const loser = s.coins[0] === s.coins[1] ? (Math.random() < 0.5 ? 0 : 1) : s.coins[0] < s.coins[1] ? 0 : 1;
    s.coins = [s.start, s.start]; s.round = 0; s.dealer = loser; s.final = null; s.rated = null; s.leftBy = null;
    s.gone = [false, false]; s.match = (s.match || 1) + 1; s.reAt = undefined;
    if (s.timed && s.bank) s.clock = [s.bank - (s.add ?? ADD), s.bank - (s.add ?? ADD)];
    nextRound(s);
    return;
  }
  if (a === "leave" && s.phase === "over") { s.gone = s.gone || [false, false]; s.gone[p] = true; return; }
  if (a === "leave") { if (s.phase !== "over") { s.phase = "left"; s.leftBy = p; s.final = { winner: 1 - p, reason: "left" }; s.actor = -1; } return; }
  throw new Bad("aksi tidak dikenal");
}

/* ---------------- ranked bot (seat 1), plays on the server ---------------- */
const BOT_NAMES = ["Kenta", "Yui", "Hiro", "Sakura", "Daichi", "Mei", "Ren", "Aoi", "Sora", "Kaito"];
function val(id: number) {
  const c = C(id); let v = ({ B: 20, A: 10, R: 6, C: 1 } as Record<string, number>)[c.t];
  if (c.s === "sake") v += 8; if (["boar", "deer", "butterfly"].includes(c.s)) v += 3; if (["poem", "blue"].includes(c.s)) v += 3;
  return v;
}
// Emperor Koi-Koi choice for the bot (seat 1). Stopping early is cut hard (−4 / −2), and a negative total is
// paid to the opponent, so a sharp bot keeps going while the cut still bites and stops once the stack is big
// or the hand is nearly empty; a stop at a loss is avoided while cards remain (a round nobody wins pays 0).
function empKoi(s: S, sharp: boolean): boolean {
  const hand = s.hands[1].length, n = s.koi[0] + s.koi[1];
  const now = emperorPts(s, 1).pts;
  if (hand === 0) return false;
  if (now <= 0) return sharp || Math.random() < 0.6;
  if (!sharp) return hand >= 3 && Math.random() < 0.5;
  if (hand < 3) return false;
  if (s.koi[0]) return now < 6 && Math.random() < 0.35; // opponent already Koi-Koi'd: our stop is doubled, take it
  if (n < 2) return now < 12 && Math.random() < 0.8;    // the cut still bites: one more stage is worth a lot
  return now < 20 && hand >= 4 && Math.random() < 0.5;
}
// Emperor v2: every Koi-Koi raises the multiplier, so a sharp bot keeps going while it has cards to spare,
// and takes the points once the opponent has called Koi-Koi (its stop is doubled then).
function emp2Koi(s: S, sharp: boolean): boolean {
  const hand = s.hands[1].length, tot = score(s.cap[1]);
  if (hand < 2) return false;
  if (!sharp) return hand >= 3 && Math.random() < 0.5;
  if (s.koi[0]) return false;
  if (hand < 3) return false;
  return tot * (s.koi[1] + 1) < 15 && Math.random() < 0.7;
}
// Standard Koi-Koi choice for the bot (seat 1), same idea as the AI in game.html: last round and a stop still loses
// the match = always go on; a stop that bankrupts or wins = take it; otherwise weigh its own hand (a yaku within
// reach), the threat from the opponent, the coin lead and the 7-point double. true = Koi-Koi.
function stdKoi(s: S, sharp: boolean): boolean {
  const h = s.hands[1], n = h.length, me = s.cap[1], tot = score(me);
  if (!n) return false;
  let stopPts = tot * (s.e2 ? s.koi[1] + 1 : tot >= 7 ? 2 : 1) * (s.koi[0] ? 2 : 1);
  if (s.mode === "samurai" && s.round >= 9) stopPts *= s.round - 7;
  const pay = Math.min(stopPts, s.coins[0]), after = s.coins[1] + pay - (s.coins[0] - pay), last = s.rounds > 0 && s.round >= s.rounds;
  if (last && after < 0) return true;
  if (pay >= s.coins[0] || last) return false;
  if (s.koi[0] || n < 2) return false;
  let best = 0, big = 0;
  for (const id of h) {
    const fm = s.field.filter((f) => C(f).m === C(id).m), pair = h.some((x) => x !== id && C(x).m === C(id).m);
    if (!fm.length && !pair) continue;
    const take = fm.length ? [id, fm.reduce((a, b) => (val(a) >= val(b) ? a : b))] : [id];
    const up = score(me.concat(take)) - tot; if (up > best) best = up; if (up >= 3) big++;
  }
  const oc = s.cap[0].map(C), cnt = (f: (c: ReturnType<typeof C>) => boolean) => oc.filter(f).length;
  const threat = score(s.cap[0]) > 0 || cnt((c) => c.t === "B") >= 2 || cnt((c) => ["boar", "deer", "butterfly"].includes(c.s)) >= 2 || cnt((c) => c.s === "poem") >= 2 || cnt((c) => c.s === "blue") >= 2;
  if (threat && !(best >= 3 && n >= 4)) return false;
  const lead = (s.coins[1] - s.coins[0]) / s.start, left = s.rounds > 0 ? s.rounds - s.round : 9;
  let p = sharp ? 0.45 : 0.35;
  if (lead < -0.3) p += left <= 1 ? 0.3 : 0.15; else if (lead > 0.3) p -= 0.15;
  if (best >= 3) p += 0.3; else if (best >= 1) p += 0.1; else p -= 0.1;
  if (big > 1) p += 0.1;
  if (tot >= 7) p = best >= 3 && n >= 4 && !threat ? p * 0.5 : 0;
  else if (tot >= 5) p = n >= 4 && best >= 2 ? p + 0.15 : p * 0.4;
  else if (n < 3) p *= 0.5;
  if ((tot + best) * (tot + best >= 7 ? 2 : 1) >= s.coins[0] && best >= 2) p += 0.2;
  return Math.random() < Math.min(0.95, Math.max(0, p));
}
function botStep(s: S) {
  const sharp = Math.random() < (s.botD ?? 0.6);
  if (s.phase === "play") {
    const opts = s.hands[1].map((id) => {
      const ms = s.field.filter((f) => C(f).m === C(id).m);
      const best = ms.length === 2 ? [ms.reduce((a, b) => (val(a) >= val(b) ? a : b))] : ms;
      const gain = ms.length ? val(id) + best.reduce((a, b) => a + val(b), 0) : -val(id) * 0.4;
      return { id, target: ms.length === 2 ? best[0] : null, gain };
    }).sort((a, b) => b.gain - a.gain);
    const o = sharp ? opts[0] : opts[Math.floor(Math.random() * opts.length)];
    return act(s, 1, { action: "play", card: o.id, target: o.target });
  }
  if (s.phase === "choose" && s.pending) {
    const t = sharp ? s.pending.options.reduce((a, b) => (val(a) >= val(b) ? a : b)) : s.pending.options[0];
    return act(s, 1, { action: "choose", target: t });
  }
  if (s.phase === "decide") {
    const tot = score(s.cap[1]), koi = s.mode === "emperor" ? empKoi(s, sharp) : s.mode === "emperor2" ? emp2Koi(s, sharp) : stdKoi(s, sharp);
    const pay = Math.max(0, Math.min(s.mode === "emperor" ? emperorPts(s, 1).pts : tot * (s.koi[1] + 1) * (s.koi[0] ? 2 : 1), s.coins[0]));
    const lose = !!s.mode?.startsWith("emperor") && s.rounds > 0 && s.round >= s.rounds && s.coins[1] + pay < s.coins[0] - pay;
    return act(s, 1, { action: "decide", stop: !(koi || (lose && s.hands[1].length > 0)) });
  }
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
    ru: s.ru || null, e2: !!s.e2,
    koi: [s.koi[p], s.koi[o]], klog: [s.klog[p] || [], s.klog[o] || []], kat: [s.kat?.[p] || [], s.kat?.[o] || []],
    last: s.log ? { ...s.log, by: rel(s.log.by) } : null,
    pending: s.pending ? { mine: s.pending.p === p, card: s.pending.card, options: s.pending.options } : null,
    decide: s.phase === "decide" ? { mine: s.decider === p } : null,
    ready: [s.ready[p], s.ready[o]],
    result: r ? { ...r, winner: rel(r.winner as number | null) } : null,
    leftBy: rel(s.leftBy),
    ranked: !!s.ranked, bot: !!s.bot, timed: !!s.timed, bank: s.bank ?? BANK, now: Date.now(),
    nin: s.nin ? { left: [s.nin.left[p], s.nin.left[o]], full: [s.nin.full[p], s.nin.full[o]] } : null,
    clock: s.timed ? [s.clock![p], s.clock![o]] : null, actor: s.timed ? rel(s.actor != null && s.actor >= 0 ? s.actor : null) : null, tStart: s.tStart || 0, y3: s.y3 === p,
    final: s.final ? { winner: rel(s.final.winner), reason: s.final.reason } : null,
    gone: [!!s.gone?.[p], !!s.gone?.[o]], match: s.match || 1, host: p === 0,
    arena: s.arena ? { mode: s.mode, mkey: s.mkey, dev: !!s.dev } : null,
    mat: s.mat ? { theme: s.mat.theme, months: matMonths(s.mat.prog[p] || 0), ks: (s.mat.ks || []).slice(0, matMonths(s.mat.prog[p] || 0) / 2) } : null,
    arts: { mine: !!s.arts?.[p], opp: Object.fromEntries(Object.entries(s.arts?.[o] || {}).map(([cid, aid]) => [cid, [aid, s.akeys?.["artc:" + aid.slice(4)] || ""]]).filter((x) => (x[1] as string[])[1])) },
    ladder: s.ladder ? { old: s.ladder.old[p], tier: s.ladder.tier[p], streak: s.ladder.streak[p], tw: s.ladder.tw[p], up: s.ladder.up[p], ...(s.ladder.mp ? { mp: s.ladder.mp[p], mc: !!s.ladder.mc?.[p] } : {}), ...(s.ladder.same ? { same: true } : {}) } : null,
    rated: s.rated ? { old: [s.rated.old[p], s.rated.old[o]], r: [s.rated.r[p], s.rated.r[o]], d: [s.rated.d[p], s.rated.d[o]], bk: !!s.rated.bk && !!s.final && s.final.winner === p, ...(s.rated.same ? { same: true } : {}) } : null,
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

/* ---------------- ranked: Elo rating ---------------- */
const SEASON = "S1", TIERS = [0, 1100, 1300, 1500, 1700];
const tierOf = (r: number) => TIERS.filter((t) => r >= t).length - 1;
// Demotion shield: a loss that would drop you below your tier's floor keeps you at the floor,
// until it is the 3rd such loss in a row; a win or draw resets the count.
function applyShield(old: number, r: number, sc: number, fl: number) {
  const floor = TIERS[tierOf(old)];
  if (sc === 0 && floor > 0 && r < floor) {
    if (fl + 1 >= 3) return { r, fl: 0 };
    return { r: floor, fl: fl + 1 };
  }
  return { r, fl: sc === 0 ? fl : 0 };
}
async function rateMatch(roomId: string, s: S) {
  if (!s.ranked || s.rated || !s.final) return;
  // Bankruptcy bonus: winning by emptying the opponent's coins doubles the winner's gain (the loser's change is unchanged)
  const bk = s.final.reason === "coins" && s.final.winner !== null && s.coins[1 - s.final.winner] <= 0;
  const fill = (m: Record<string, number>) => { s.rated = { old: [m.r0 - m.d0, m.r1 - m.d1], r: [m.r0, m.r1], d: [m.d0, m.d1], bk }; };
  const { data: ex } = await admin.from("ranked_matches").select("*").eq("room_id", roomId).maybeSingle();
  if (ex) return fill(ex);
  if (s.bot) {
    // vs bot: the bot is rated like the player, and the change is halved
    const { data: me } = await admin.from("ranked_players").select("*").eq("user_id", s.players[0]).maybeSingle();
    const x = me || { user_id: s.players[0], rating: 1000, placement: 5, floor_losses: 0, games: 0, wins: 0, losses: 0, draws: 0, peak: 1000 };
    const w = s.final.winner, sc = w === null ? 0.5 : w === 0 ? 1 : 0, K = (x.placement > 0 ? 64 : 32) / 2;
    const sh = applyShield(x.rating, x.rating + Math.round(K * (sc - 0.5)) * (bk && sc === 1 ? 2 : 1), sc, x.floor_losses || 0);
    const r = Math.max(0, sh.r), d = r - x.rating;
    const { error } = await admin.from("ranked_matches").insert({ room_id: roomId, p0: x.user_id, p1: null, bot: true, winner: w, reason: s.final.reason, d0: d, d1: 0, r0: r, r1: x.rating, season: SEASON });
    if (error) { const { data: again } = await admin.from("ranked_matches").select("*").eq("room_id", roomId).maybeSingle(); if (again) fill(again); return; }
    await admin.from("ranked_players").update({ rating: r, games: x.games + 1, wins: x.wins + (sc === 1 ? 1 : 0), losses: x.losses + (sc === 0 ? 1 : 0), draws: x.draws + (sc === 0.5 ? 1 : 0), peak: Math.max(x.peak, r), placement: Math.max(0, x.placement - 1), floor_losses: sh.fl, updated_at: new Date().toISOString() }).eq("user_id", x.user_id);
    s.rated = { old: [x.rating, x.rating], r: [r, x.rating], d: [d, 0], bk };
    return;
  }
  const { data: P } = await admin.from("ranked_players").select("*").in("user_id", s.players);
  const same = await metToday("ranked_matches", roomId, s.players[0], s.players[1]);
  const pl = s.players.map((u) => (P || []).find((x) => x.user_id === u) || { user_id: u, rating: 1000, placement: 5, floor_losses: 0, games: 0, wins: 0, losses: 0, draws: 0, peak: 1000 });
  const w = s.final.winner, sc = w === null ? [0.5, 0.5] : w === 0 ? [1, 0] : [0, 1];
  const e0 = 1 / (1 + 10 ** ((pl[1].rating - pl[0].rating) / 400)), E = [e0, 1 - e0];
  const nr: number[] = [], fls: number[] = [];
  for (const i of [0, 1]) {
    const K = pl[i].placement > 0 ? 64 : 32;
    const gain = Math.round(K * (sc[i] - E[i]));
    if (same) { nr[i] = pl[i].rating; fls[i] = pl[i].floor_losses || 0; continue; }
    const sh = applyShield(pl[i].rating, pl[i].rating + (bk && sc[i] === 1 && gain > 0 ? gain * 2 : gain), sc[i], pl[i].floor_losses || 0);
    nr[i] = Math.max(0, sh.r); fls[i] = sh.fl;
  }
  const d = [nr[0] - pl[0].rating, nr[1] - pl[1].rating];
  const { error } = await admin.from("ranked_matches").insert({ room_id: roomId, p0: s.players[0], p1: s.players[1], winner: w, reason: s.final.reason, d0: d[0], d1: d[1], r0: nr[0], r1: nr[1], season: SEASON });
  if (error) { const { data: again } = await admin.from("ranked_matches").select("*").eq("room_id", roomId).maybeSingle(); if (again) fill(again); return; }
  for (const i of [0, 1]) {
    const x = pl[i];
    await admin.from("ranked_players").update({ rating: nr[i], games: x.games + 1, wins: x.wins + (sc[i] === 1 ? 1 : 0), losses: x.losses + (sc[i] === 0 ? 1 : 0), draws: x.draws + (sc[i] === 0.5 ? 1 : 0), peak: Math.max(x.peak, nr[i]), placement: same ? x.placement : Math.max(0, x.placement - 1), floor_losses: fls[i], updated_at: new Date().toISOString() }).eq("user_id", x.user_id);
  }
  s.rated = { old: [pl[0].rating, pl[1].rating], r: nr, d, bk, ...(same ? { same: true } : {}) };
}
// Win-trading guard: two people who already played a rated/ladder match in the last 24 hours get no rating or tier change from the next ones
async function metToday(table: string, roomId: string, a: string, b: string) {
  if (!a || !b) return false;
  const since = new Date(Date.now() - 864e5).toISOString();
  const { count } = await admin.from(table).select("room_id", { count: "exact", head: true }).neq("room_id", roomId).gt("created_at", since)
    .or(`and(p0.eq.${a},p1.eq.${b}),and(p0.eq.${b},p1.eq.${a})`);
  return (count || 0) > 0;
}

/* ---------------- Arena Musim: ladder ---------------- */
// 4 tiers (Kasu, Tan, Tane, Hikari). Up one tier after 3 wins in a row or 4 wins in the tier. Never down.
const A_TOP = 3;
type ArenaRow = { user_id: string; mkey: string; mode: string; name: string; tier: number; streak: number; tier_wins: number; wins: number; losses: number; draws: number; games: number; mprog?: number };
const arenaBlank = (u: string, s: S, name: string): ArenaRow => ({ user_id: u, mkey: s.mkey!, mode: s.mode!, name, tier: 0, streak: 0, tier_wins: 0, wins: 0, losses: 0, draws: 0, games: 0, mprog: 0 });
async function arenaRow(uid: string, mkey: string) {
  const { data } = await admin.from("arena_players").select("*").eq("user_id", uid).eq("mkey", mkey).maybeSingle();
  return data as ArenaRow | null;
}
function arenaStep(x: ArenaRow, sc: number): ArenaRow & { up: boolean } {
  const y = { ...x, games: x.games + 1, up: false };
  if (sc === 1) {
    y.wins++; y.streak++; y.tier_wins++;
    if (y.tier < A_TOP && (y.streak >= 3 || y.tier_wins >= 4)) { y.tier++; y.streak = 0; y.tier_wins = 0; y.up = true; }
  } else { y.streak = 0; if (sc === 0) y.losses++; else y.draws++; }
  return y;
}
async function rateArena(roomId: string, s: S) {
  if (!s.arena || s.ladder || !s.final) return; // developer rooms go to their own test ladder (mkey dev-<mode>)
  const { error } = await admin.from("arena_matches").insert({ room_id: roomId, mkey: s.mkey, mode: s.mode, p0: s.players[0], p1: s.bot ? null : s.players[1], bot: !!s.bot, winner: s.final.winner, reason: s.final.reason });
  if (error) return; // already counted (another request got here first)
  const w = s.final.winner, L: NonNullable<S["ladder"]> = { old: [0, 0], tier: [0, 0], streak: [0, 0], tw: [0, 0], up: [false, false] };
  const mat = s.mode === "matsuri";
  if (mat) { L.mp = [0, 0]; L.mc = [false, false]; }
  const same = !s.bot && await metToday("arena_matches", roomId, s.players[0], s.players[1]);
  if (same) L.same = true;
  for (const i of [0, 1]) {
    if (s.bot && i === 1) continue;
    const u = s.players[i], x = (await arenaRow(u, s.mkey!)) || arenaBlank(u, s, s.names[i]);
    if (same) { L.old[i] = x.tier; L.tier[i] = x.tier; L.streak[i] = x.streak; L.tw[i] = x.tier_wins; if (mat) L.mp![i] = x.mprog || 0; continue; }
    const y = arenaStep(x, w === null ? 0.5 : w === i ? 1 : 0);
    const { up: _up, ...row } = y;
    if (mat) {
      // Matsuri theme progress: a finished duel counts; surrender ("left") or timeout counts only for the other player
      const counted = s.final.reason === "coins" || w === i;
      row.mprog = (x.mprog || 0) + (counted ? 1 : 0); L.mp![i] = row.mprog; L.mc![i] = counted;
    }
    await admin.from("arena_players").upsert({ ...row, name: s.names[i] || x.name, updated_at: new Date().toISOString() }, { onConflict: "user_id,mkey" });
    L.old[i] = x.tier; L.tier[i] = y.tier; L.streak[i] = y.streak; L.tw[i] = y.tier_wins; L.up[i] = y.up;
  }
  s.ladder = L;
}

async function makeRoom(host: string, hostName: string, guest: string | null, guestName: string, rounds: number, coins: number, ranked: boolean, bot = 0, tl = 0, mode: Mode | null = null, dev = false, ru: RU | null = null, e2 = false) {
  const sea = mode ? seasonNow() : null;
  if (mode) { rounds = PRESET[mode].rounds; coins = PRESET[mode].coins; }
  if (!guest) {
    // a room the player opens alone (friend room or a bot): at most 30 in 10 minutes, so nobody can flood the tables
    const { count } = await admin.from("rooms").select("id", { count: "exact", head: true }).eq("host", host).gt("created_at", new Date(Date.now() - 600e3).toISOString());
    if ((count || 0) >= 30) throw new Bad("Terlalu sering membuat ruangan. Tunggu beberapa menit.", 429);
  }
  let room: { id: string; code: string } | null = null;
  for (let i = 0; i < 5 && !room; i++) {
    const { data, error } = await admin.from("rooms").insert({ code: mkCode(), host, guest, status: guest || bot ? "playing" : "waiting", settings: { rounds, coins, ranked, bot: !!bot, tl, ...(mode ? { arena: true, mode, mkey: dev ? "dev-" + mode : sea!.mkey, ...(dev ? { dev: true } : {}) } : {}) } }).select("id,code").single();
    if (!error) room = data;
  }
  if (!room) throw new Bad("gagal membuat ruangan", 500);
  const s: S = { players: [host, guest || ""], names: [hostName, guestName], rounds, start: coins, coins: [coins, coins], round: 0, dealer: Math.random() < 0.5 ? 0 : 1,
    deck: [], hands: [[], []], field: [], cap: [[], []], koi: [0, 0], klog: [[], []], last: [0, 0], turn: 0, phase: "waiting", pending: null, decider: 0,
    ready: [false, false], log: null, result: null, reveal: null, lift: [], seq: 1, leftBy: null };
  if (ranked) { s.ranked = true; s.timed = true; s.clock = [BANK - ADD, BANK - ADD]; }
  if (!ranked && !mode && !bot) { if (ru) s.ru = ru; if (e2) s.e2 = true; }
  if (bot) { s.bot = true; s.botD = bot; s.players[1] = "bot"; }
  if (mode === "matsuri") {
    const mk = dev ? "dev-matsuri" : sea!.mkey, ids = [host, guest].filter((x): x is string => !!x);
    // never the full theme's key (a paid theme): the Matsuri copy has its own key per two months (made by mat-gen)
    const names = [0, 1, 2, 3, 4, 5].map((g) => `mat:${MATSURI_THEME}-${g}`);
    const [{ data: rows }, { data: keys }] = await Promise.all([
      admin.from("arena_players").select("user_id,mprog").eq("mkey", mk).in("user_id", ids),
      admin.from("theme_keys").select("theme,k").in("theme", names)]);
    const km: Record<string, string> = {}; for (const r of keys || []) km[r.theme] = r.k;
    const pr = (u: string) => ((rows || []).find((r) => r.user_id === u) || { mprog: 0 }).mprog || 0;
    s.mat = { theme: MATSURI_THEME, prog: [pr(host), guest ? pr(guest) : 0], ks: names.map((n) => km[n] || "") };
  }
  if (mode) {
    const P = PRESET[mode];
    s.arena = true; s.mode = mode; s.mkey = dev ? "dev-" + mode : sea!.mkey; s.timed = true; if (dev) s.dev = true; s.bank = P.bank; s.add = P.add; s.clock = [P.bank - P.add, P.bank - P.add];
    if (mode === "ninja" && (dev || NIN_PUBLIC)) { s.nin = { left: [NIN_LIVES, NIN_LIVES], full: [NIN_TURN[0], NIN_TURN[0]], scene: 0 }; s.clock = [NIN_TURN[0], NIN_TURN[0]]; }
  }
  const TL: Record<number, number[]> = { 1: [120000, 15000], 2: [60000, 10000], 3: [30000, 5000] };
  if (!ranked && TL[tl]) { s.timed = true; s.bank = TL[tl][0]; s.add = TL[tl][1]; s.clock = [s.bank - s.add, s.bank - s.add]; }
  if (guest || bot) { nextRound(s); arm(s, Date.now()); }
  await admin.from("room_state").insert({ room_id: room.id, state: s, seq: 1 });
  await publish(room.id, s, guest || bot ? "playing" : "waiting");
  return room;
}

/* ---------------- ranked: matchmaking queue ---------------- */
async function rqTry(uid: string, kind = "ranked") {
  const { data: opp } = await admin.rpc("rq_pair", { p_uid: uid });
  if (!opp) return null;
  if (kind === "arena") {
    const sea = seasonNow();
    const { data: P } = await admin.from("arena_players").select("user_id,name").eq("mkey", sea.mkey).in("user_id", [uid, opp]);
    const nm = (u: string) => ((P || []).find((x) => x.user_id === u) || { name: "Pemain" }).name;
    const [a, b] = Math.random() < 0.5 ? [uid, opp as string] : [opp as string, uid];
    const room = await makeRoom(a, nm(a), b, nm(b), 6, 30, false, 0, 0, sea.mode);
    await admin.from("ranked_queue").update({ room_id: room.id, code: room.code }).in("user_id", [uid, opp]);
    return room;
  }
  const { data: P } = await admin.from("ranked_players").select("user_id,name").in("user_id", [uid, opp]);
  const nm = (u: string) => ((P || []).find((x) => x.user_id === u) || { name: "Pemain" }).name;
  const first = Math.random() < 0.5;
  const [a, b] = first ? [uid, opp as string] : [opp as string, uid];
  const room = await makeRoom(a, nm(a), b, nm(b), 6, 30, true);
  await admin.from("ranked_queue").update({ room_id: room.id, code: room.code }).in("user_id", [uid, opp]);
  return room;
}
async function rqStatus(_uid: string, kind = "ranked") {
  const since = new Date(Date.now() - 10000).toISOString();
  const { count } = await admin.from("ranked_queue").select("user_id", { count: "exact", head: true }).eq("kind", kind).is("room_id", null).gt("seen_at", since);
  return count || 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const cl = claims(req.headers.get("Authorization") || "");
    if (typeof cl.sub !== "string" || cl.role !== "authenticated") throw new Bad("belum masuk", 401);
    const uid = cl.sub, isAnon = cl.is_anonymous === true;
    const b = await req.json().catch(() => ({})) as Record<string, unknown>;

    if (b.action === "create") {
      const rounds = [3, 6, 12].includes(Number(b.rounds)) ? Number(b.rounds) : 6;
      const ask = Number(b.coins);
      // starting coins: the host's custom amount (5-500, from the Advanced menu) or the default for the match length
      const coins = Number.isInteger(ask) && ask >= 5 && ask <= 500 ? ask : (({ 3: 20, 6: 30, 12: 50 } as Record<number, number>)[rounds] ?? 30);
      const name = cleanName(b.name);
      await admin.from("profiles").upsert({ id: uid, name });
      const tl = [1, 2, 3].includes(Number(b.tl)) ? Number(b.tl) : 0; // optional time bank from the Advanced menu
      // a host waits in one friend room at a time: older rooms nobody joined are closed
      await admin.from("rooms").update({ status: "left", updated_at: new Date().toISOString() }).eq("host", uid).eq("status", "waiting").is("guest", null);
      const room = await makeRoom(uid, name, null, "", rounds, coins, false, 0, tl, null, false, cleanRu(b.ru), !!b.e2);
      return json({ room: room.id, code: room.code });
    }

    /* Developer (shop admins only): try any seasonal mode against a bot on any day, on a separate test ladder
       per mode (arena_players.mkey = "dev-<mode>"), so the real ladder and its leaderboard are never touched */
    if (b.action === "aq_dev" || b.action === "aq_dev_reset") {
      const { data: adm } = await admin.from("shop_admins").select("user_id").eq("user_id", uid).maybeSingle();
      if (!adm) throw new Bad("khusus developer", 403);
      const mode = DEV_MODES.includes(b.mode as Mode) ? (b.mode as Mode) : seasonNow().mode, dk = "dev-" + mode;
      if (b.action === "aq_dev_reset") { await admin.from("arena_players").delete().eq("user_id", uid).eq("mkey", dk); return json({ ok: true }); }
      const me = await arenaRow(uid, dk), tier = me ? me.tier : 0; // the bot follows the test tier
      const room = await makeRoom(uid, cleanName(b.name), null, "Bot " + BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)], 6, 30, false, [0.35, 0.55, 0.75, 0.95][tier], 0, mode, true);
      return json({ status: "matched", room: room.id, code: room.code, bot: true, dev: true });
    }

    /* Arena Musim: queue join / poll / leave, and a bot when nobody is around */
    if (b.action === "aq_bot" || b.action === "aq_join" || b.action === "aq_poll" || b.action === "aq_leave") {
      if (isAnon) throw new Bad("Masuk dengan Google dulu untuk main Arena Musim.", 403);
      const sea = seasonNow(), name = cleanName(b.name);
      if (!sea.open && b.action !== "aq_leave") throw new Bad(sea.mkey !== "2026-12" && ROT[sea.month % 4] === null ? "Mode baru segera hadir." : "Arena Musim dibuka lagi tanggal 5.", 403);
      if (b.action === "aq_leave") { await admin.from("ranked_queue").delete().eq("user_id", uid).eq("kind", "arena").is("room_id", null); return json({ ok: true }); }
      if (b.action === "aq_bot" || b.action === "aq_join") {
        const ex = await arenaRow(uid, sea.mkey);
        if (!ex) await admin.from("arena_players").upsert({ user_id: uid, mkey: sea.mkey, mode: sea.mode, name }, { onConflict: "user_id,mkey" });
        else if (ex.name !== name && b.name) await admin.from("arena_players").update({ name }).eq("user_id", uid).eq("mkey", sea.mkey);
      }
      if (b.action === "aq_bot") {
        const { data: q } = await admin.from("ranked_queue").select("*").eq("user_id", uid).maybeSingle();
        if (q && q.room_id) return json({ status: "matched", room: q.room_id, code: q.code });
        await admin.from("ranked_queue").delete().eq("user_id", uid);
        const me = await arenaRow(uid, sea.mkey), tier = me ? me.tier : 0;
        const room = await makeRoom(uid, name, null, "Bot " + BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)], 6, 30, false, [0.35, 0.55, 0.75, 0.95][tier], 0, sea.mode);
        return json({ status: "matched", room: room.id, code: room.code, bot: true });
      }
      const now = new Date().toISOString();
      if (b.action === "aq_join") {
        const me = await arenaRow(uid, sea.mkey);
        await admin.from("ranked_queue").upsert({ user_id: uid, rating: 1000 + 100 * (me ? me.tier : 0), joined_at: now, seen_at: now, matched_with: null, matched_at: null, room_id: null, code: null, kind: "arena" });
      }
      let { data: q } = await admin.from("ranked_queue").select("*").eq("user_id", uid).eq("kind", "arena").maybeSingle();
      if (!q) return json({ status: "none" });
      await admin.from("ranked_queue").update({ seen_at: now }).eq("user_id", uid);
      if (!q.room_id && q.matched_with && q.matched_at && Date.now() - Date.parse(q.matched_at) > 15000) {
        await admin.from("ranked_queue").update({ matched_with: null, matched_at: null }).in("user_id", [uid, q.matched_with]).is("room_id", null);
        q = { ...q, matched_with: null };
      }
      if (!q.room_id && !q.matched_with) { const room = await rqTry(uid, "arena"); if (room) q = { ...q, room_id: room.id, code: room.code }; }
      if (q.room_id) { await admin.from("ranked_queue").delete().eq("user_id", uid); return json({ status: "matched", room: q.room_id, code: q.code }); }
      return json({ status: "waiting", n: await rqStatus(uid, "arena"), wait: Math.round((Date.now() - Date.parse(q.joined_at)) / 1000) });
    }

    /* ranked queue: join / poll / leave */
    if (b.action === "rq_bot") {
      if (isAnon) throw new Bad("Masuk dengan Google dulu untuk main Ranked.", 403);
      const { data: q } = await admin.from("ranked_queue").select("*").eq("user_id", uid).maybeSingle();
      if (q && q.room_id) return json({ status: "matched", room: q.room_id, code: q.code });
      await admin.from("ranked_queue").delete().eq("user_id", uid);
      const name = cleanName(b.name);
      await admin.from("ranked_players").upsert({ user_id: uid, name }, { onConflict: "user_id" });
      const { data: me } = await admin.from("ranked_players").select("rating").eq("user_id", uid).single();
      const d = Math.min(0.92, Math.max(0.35, 0.35 + (me!.rating - 900) / 1000));
      const room = await makeRoom(uid, name, null, "Bot " + BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)], 6, 30, true, d);
      return json({ status: "matched", room: room.id, code: room.code, bot: true });
    }

    if (b.action === "rq_join" || b.action === "rq_poll" || b.action === "rq_leave") {
      if (isAnon) throw new Bad("Masuk dengan Google dulu untuk main Ranked.", 403);
      if (b.action === "rq_leave") { await admin.from("ranked_queue").delete().eq("user_id", uid).is("room_id", null); return json({ ok: true }); }
      const now = new Date().toISOString();
      if (b.action === "rq_join") {
        const name = cleanName(b.name);
        await admin.from("ranked_players").upsert({ user_id: uid, name }, { onConflict: "user_id" });
        const { data: me } = await admin.from("ranked_players").select("rating").eq("user_id", uid).single();
        await admin.from("ranked_queue").upsert({ user_id: uid, rating: me!.rating, joined_at: now, seen_at: now, matched_with: null, matched_at: null, room_id: null, code: null, kind: "ranked" });
      }
      let { data: q } = await admin.from("ranked_queue").select("*").eq("user_id", uid).eq("kind", "ranked").maybeSingle();
      if (!q) return json({ status: "none" });
      await admin.from("ranked_queue").update({ seen_at: now }).eq("user_id", uid);
      if (!q.room_id && q.matched_with && q.matched_at && Date.now() - Date.parse(q.matched_at) > 15000) {
        await admin.from("ranked_queue").update({ matched_with: null, matched_at: null }).in("user_id", [uid, q.matched_with]).is("room_id", null);
        q = { ...q, matched_with: null };
      }
      if (!q.room_id && !q.matched_with) { const room = await rqTry(uid); if (room) q = { ...q, room_id: room.id, code: room.code }; }
      if (q.room_id) { await admin.from("ranked_queue").delete().eq("user_id", uid); return json({ status: "matched", room: q.room_id, code: q.code }); }
      return json({ status: "waiting", n: await rqStatus(uid), wait: Math.round((Date.now() - Date.parse(q.joined_at)) / 1000) });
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
      nextRound(s); arm(s, Date.now());
      await admin.from("room_state").update({ state: s, seq: s.seq, updated_at: new Date().toISOString() }).eq("room_id", room.id);
      await publish(room.id, s, "playing");
      return json({ room: room.id, code: room.code });
    }

    // actions inside a room
    const roomId = String(b.room || "");
    const readState = () => admin.from("room_state").select("state,seq").eq("room_id", roomId).single();
    const [{ data: room }, first] = await Promise.all([admin.from("rooms").select("*").eq("id", roomId).maybeSingle(), readState()]);
    if (!room) throw new Bad("ruangan tidak ditemukan", 404);
    const p = room.host === uid ? 0 : room.guest === uid ? 1 : -1;
    if (p < 0) throw new Bad("kamu bukan pemain di ruangan ini", 403);
    if (b.action === "sync") return json({ view: view(first.data!.state as S, p, room.status) });
    // the artworks this player wears: only ones they own (admins own every artwork), and only those with an opponent-view copy
    let wear: { m: Record<string, string>; keys: Record<string, string> } | null = null;
    if (b.action === "arts" && (room.settings as Record<string, unknown> | null)?.mode === "matsuri") return json({ ok: true }); // skins are off in Matsuri
    if (b.action === "arts") {
      const want = b.arts && typeof b.arts === "object" ? Object.entries(b.arts as Record<string, unknown>).slice(0, 48) : [];
      const [{ data: own }, { data: adm }] = await Promise.all([
        admin.from("theme_owned").select("theme").eq("user_id", uid).like("theme", "art:%"),
        admin.from("shop_admins").select("user_id").eq("user_id", uid).maybeSingle()]);
      const has = new Set((own || []).map((r) => r.theme as string)), m: Record<string, string> = {};
      for (const [cid, aid] of want) if (typeof aid === "string" && /^art:[a-z0-9]+-\d+$/.test(aid) && aid.endsWith("-" + Number(cid)) && Number(cid) >= 0 && Number(cid) < 48 && (adm || has.has(aid))) m[String(Number(cid))] = aid;
      const keys: Record<string, string> = {}, names = Object.values(m).map((a) => "artc:" + a.slice(4));
      if (names.length) for (const r of (await admin.from("theme_keys").select("theme,k").in("theme", names)).data || []) keys[r.theme] = r.k;
      for (const cid of Object.keys(m)) if (!keys["artc:" + m[cid].slice(4)]) delete m[cid];
      wear = { m, keys };
    }
    const y3ok = b.y3 === 1 && (b.action === "play" || b.action === "choose") && (Y3_PUBLIC || !!(await admin.from("shop_admins").select("user_id").eq("user_id", uid).maybeSingle()).data);
    for (let attempt = 0; attempt < 3; attempt++) {
      const { data: st } = attempt === 0 ? first : await readState();
      const s = st!.state as S;
      if (b.action === "leave" && s.phase === "waiting") {
        await admin.from("rooms").update({ status: "left" }).eq("id", roomId);
        s.phase = "left"; s.leftBy = p; s.seq = st!.seq + 1;
        await admin.from("room_state").update({ state: s, seq: s.seq }).eq("room_id", roomId);
        await publish(roomId, s, "left"); return json({ ok: true });
      }
      const now = Date.now(), pre = snap(s); s.y3 = null;
      if (wear) {
        s.arts = s.arts || [null, null]; s.arts[p] = wear.m; s.akeys = { ...(s.akeys || {}), ...wear.keys };
      } else if (b.action === "botgo") {
        // the player's screen asks the bot to move once its animations are done
        if (!s.bot || actorOf(s) !== 1) return json({ ok: false });
        botStep(s); arm(s, now, pre);
      } else if (b.action === "timeout") {
        // either player may report a stalled clock; the server checks it against its own time
        if (!s.timed || s.phase === "over" || s.phase === "left") return json({ ok: false });
        const a = actorOf(s);
        if (a >= 0 && !(s.bot && a === 1) && leftMs(s, a, now) < -lagOf(s)) { if (s.nin) { missNin(s, a); arm(s, now, pre); } else { s.clock![a] = 0; endMatch(s, 1 - a, "timeout"); } }
        else if (s.phase === "roundEnd" && s.reAt && now - s.reAt > RE_WAIT) { nextRound(s); arm(s, now, pre); }
        else return json({ ok: false });
      } else {
        let late = false;
        if (s.timed && actorOf(s) === p && ["play", "choose", "decide"].includes(String(b.action))) {
          spend(s, now);
          if (s.clock![p] < -lagOf(s)) { late = true; if (s.nin) { missNin(s, p); arm(s, now, pre); } else { s.clock![p] = 0; endMatch(s, 1 - p, "timeout"); } }
        }
        const before = scs(s, s.cap[p] || []);
        if (!late) { act(s, p, b); if (s.timed) arm(s, now, pre); if (y3ok) y3Grant(s, p, before); }
      }
      if (!wear && (s.phase === "over" || s.phase === "left") && s.ranked) await rateMatch(roomId, s);
      if (!wear && (s.phase === "over" || s.phase === "left") && s.arena) await rateArena(roomId, s);
      s.seq = st!.seq + 1;
      const { data: ok } = await admin.from("room_state").update({ state: s, seq: s.seq, updated_at: new Date().toISOString() }).eq("room_id", roomId).eq("seq", st!.seq).select("room_id");
      if (!ok?.length) continue; // someone else wrote first: retry on fresh state
      const status = s.phase === "over" ? "done" : s.phase === "left" ? "left" : "playing";
      // the room status is saved before answering, so the menu never sees a finished match as unfinished
      if (status !== room.status) await admin.from("rooms").update({ status, updated_at: new Date().toISOString() }).eq("id", roomId);
      await later(publish(roomId, s, status));
      // send the acting player's new view straight back, so their screen does not wait for the realtime tick
      return json({ ok: true, seq: s.seq, view: view(s, p, status) });
    }
    throw new Bad("server sibuk, coba lagi", 409);
  } catch (e) {
    const code = e instanceof Bad ? e.code : 500;
    return json({ error: e instanceof Error ? e.message : String(e) }, code);
  }
});
