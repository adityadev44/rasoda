/* Kokilaben's whole screen as one state. Every tap, AI answer and message is an event, and nothing else changes it. */
import { z } from "zod";
import { applyChanges, merge, total, type Line } from "./cart";
import { P, bigOf, cap, qty } from "./catalogue";
import { sizeSaid } from "./names";
import { Change } from "./changes";
import { addDays } from "./dates";
import { FIRST_NOTE } from "./first-note";
import { USUALS, known, most } from "./products";
import { SPOKEN_AS, noDish } from "./recipe";
import { NOTES } from "./replies";
import { decide, type AlwaysRule } from "./trust";

const VERSION = 1;
const id = z.string().refine(known), packs = z.number().int().min(1).max(10);
const LineShape = z.object({
  productId: id, packs, reason: z.string(), by: z.enum(["cook", "owner"]),
  /** Only for a moment after her voice changed it: a pale yellow row, a struck-out row, and a passing word. */
  fresh: z.boolean().optional(), gone: z.boolean().optional(), flash: z.string().optional(),
});
/** How one sentence was understood, for "How AI made this order". */
const Read = z.object({ text: z.string(), understood: z.string(), how: z.enum(["saved", "ai", "matcher"]), heardBy: z.string(), model: z.string(), costPaise: z.number() });
const Told = z.object({ n: z.number(), type: z.enum(["coming", "later", "cancelled", "sent", "restart", "delivered", "cart"]), ids: z.array(z.tuple([id, packs])), gone: z.array(id) });
const Pending = z.object({ id: z.string(), kind: z.enum(["tap", "auto"]), lines: z.array(z.object({ productId: id, packs })), total: z.number() });
const Shape = z.object({
  version: z.literal(VERSION),
  week: z.number().int().min(1),
  mode: z.enum(["card", "placed", "waiting", "auto", "cancelled", "none"]),
  from: z.enum(["cook", "owner"]),
  lines: z.array(LineShape),
  /** What Rashi asked for, before anyone changed it. */
  orig: z.array(LineShape),
  placed: z.array(z.object({ productId: id, packs })),
  placedTotal: z.number(),
  /** One pack's price, only where the server said it differs from the catalogue. */
  prices: z.record(z.string(), z.number()),
  note: Read.nullable(),
  said: z.array(Read),
  /** The last of Rashi's lists that is in this cart. A list is never used twice, and never skipped. */
  seq: z.number().default(0),
  /** The last thing Rashi was told. */
  toldTo: z.number().default(0),
  /** Rashi has a private link to this home. */
  linked: z.boolean().default(false),
  /** This is a family's own home now, not the example: no example note, and no "next week". */
  own: z.boolean().default(false),
  /** The order on screen, and one that Undo still has to cancel on the server. */
  placedId: z.string().default(""), placedAt: z.number().default(0), toCancel: z.string().default(""),
  /** The order on screen has arrived. */
  delivered: z.boolean().default(false),
  /** What is left in the store today. Only products that aren't full. */
  left: z.record(z.string(), z.number()).default({}),
  offer: z.boolean(), offered: z.boolean(), stopped: z.boolean(),
  /** The silent order has been shown, so the demo is over. */
  ended: z.boolean(),
  rules: z.array(z.object({ productId: id, maxPacks: z.number(), maxPrice: z.number(), minDaysBetween: z.number() })),
  lastOrdered: z.record(z.string(), z.string()),
  times: z.record(z.string(), z.number()),
  pending: Pending.nullable(),
  /** An order that got no answer. The same cart tries again under the same id. */
  retry: z.object({ id: z.string(), cart: z.string() }).nullable(),
  told: z.array(Told),
  open: z.string().nullable(), why: z.boolean(),
});
type Saved = z.infer<typeof Shape>;
export type HomeLine = z.infer<typeof LineShape>;
export type Read = z.infer<typeof Read>;
export type Told = z.infer<typeof Told>;
export type Home = Saved & {
  /** Gone after a refresh. */
  listening: boolean; heard: string; msg: string; typing: boolean; typed: string; typeNote: string; query: string; playing: "" | "note" | "reply";
  /** What a dish needs that is probably at home. Named while the message shows. */
  check: string[];
  /** Lists that came while an order was on its way. */
  inbox: Extract<Event, { type: "incoming" }>[];
  /** Rashi's own recordings, one for each list in the card. */
  tapes: string[];
  sheet: "" | "menu" | "rashi" | "orders" | "phone" | "clear";
};

export type Event =
  | { type: "restart"; today: string; note?: "cashews" }
  | { type: "add" | "toggle" | "drop"; id: string } | { type: "packs"; id: string; packs: number }
  | { type: "search"; text: string } | { type: "playing"; what: Home["playing"] } | { type: "why"; open: boolean }
  | { type: "listen" } | { type: "stopListening" } | { type: "working" } | { type: "missed" } | { type: "busy" } | { type: "refused" } | { type: "typed"; text: string }
  | { type: "heard"; text: string }
  | { type: "understood"; text: string; changes: Change[]; how: "ai" | "matcher"; heardBy: string; model: string; costPaise: number }
  | { type: "goneSettled" } | { type: "freshSettled" } | { type: "msgSettled" }
  | { type: "order"; id: string }
  | { type: "ordered"; id: string; lines: { productId: string; packs: number }[]; total: number; today: string }
  | { type: "repriced"; id: string; lines: { productId: string; packs: number; price: number }[]; left?: Record<string, number> }
  | { type: "orderFailed"; id: string } | { type: "delivered" }
  | { type: "sheet"; sheet: Home["sheet"] } | { type: "linked" } | { type: "own" } | { type: "left"; left: Record<string, number> } | { type: "toldTo"; n: number } | { type: "cancelSent" }
  | { type: "again"; lines: { productId: string; packs: number }[] }
  | { type: "notNow" } | { type: "reopen" } | { type: "always" } | { type: "keepAsking" } | { type: "undo" } | { type: "stopRule" }
  | { type: "nextWeek"; id: string; today: string }
  | { type: "incoming"; id: string; today: string; text: string; changes: Change[]; how: "ai" | "matcher"; heardBy: string; model: string; costPaise: number; recording?: string | null; seq?: number; /** Rashi can see the example on her own screen, as on /both, so her next list adds to it. */ join?: boolean };

export const MISSED = "Didn't catch that. Try again.", ONLY_ITEMS = "I can only change items. Try saying", SAME = "It's in your cart already.", LEAST = "It's one pack already.", WHICH_DISH = "Which dish? Say its name, like sambar.", WORKING = "Got it. One second.", BUSY = "Voice is busy. Type it instead.", REFUSED = "Type it instead.";
/** "We don't have eggs or hing yet." */
const notSold = (words: string[]) => { const w = [...new Set(words)]; return `We don't have ${w.length < 2 ? w[0] : `${w.slice(0, -1).join(", ")} or ${w.at(-1)}`} yet.`; };
const verb = (id: string) => (/s$/.test(P[id].n) ? "are" : "is");
/** What she should know about an amount or an item the store can't give. */
const short = (got: { missing: string[]; out: string[]; few: string[] }, max: (id: string) => number) => [
  ...(got.missing.length ? [notSold(got.missing)] : []), ...got.out.map((id) => `${P[id].n} ${verb(id)} out of stock.`), ...got.few.map((id) => `Only ${qty(id, max(id))} of ${P[id].n.toLowerCase()} left.`)].join(" ");
const andList = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
const checkHome = (ids: string[]) => (ids.length ? `Check you have ${andList(ids.map((id) => P[id].s))}. If not, say` : "");
/** The most she can have of one product now. */
export const room = (s: Pick<Home, "left">, id: string) => Math.min(most(id), s.left[id] ?? Infinity);
const empty = { mode: "none" as const, from: "owner" as const, lines: [], orig: [], note: null, said: [], tapes: [], open: null };
const L = (productId: string, n: number, reason: string): HomeLine => ({ productId, packs: n, reason, by: "cook" });
const saved = (note: { quote: string }, understood: string): Read => ({ text: note.quote, understood, how: "saved", heardBy: "", model: "", costPaise: 0 });
const quiet = { listening: false, heard: "", msg: "", typing: false, typed: "", typeNote: REFUSED, query: "", playing: "" as const, check: [] as string[], inbox: [], tapes: [], sheet: "" as const };

/** Rashi's first note, with what the real AI made of it when it was read, once, before anyone visited. */
const firstNote = (): Read => ({ text: NOTES.first.quote, understood: describe(FIRST_NOTE.changes), how: "saved", heardBy: FIRST_NOTE.heardBy, model: FIRST_NOTE.model, costPaise: FIRST_NOTE.costPaise });

export function fresh(today: string, note?: "cashews"): Home {
  const lines = note ? [L("cashew", 4, "New for your home")] : [L("dal", 1, "Your usual"), L("paneer", 3, "For 6 people")];
  return {
    version: VERSION, week: 1, mode: "card", from: "cook", lines, orig: lines, placed: [], placedTotal: 0, prices: {},
    note: note ? saved(NOTES.cashews, "cashews, 2 kg") : firstNote(),
    said: [], seq: 0, toldTo: 0, linked: false, own: false, placedId: "", placedAt: 0, delivered: false, toCancel: "", left: {}, offer: false, offered: false, stopped: false, ended: false, rules: [],
    lastOrdered: Object.fromEntries(Object.entries(USUALS).map(([k, u]) => [k, addDays(today, -u.daysAgo)])),
    times: Object.fromEntries(Object.entries(USUALS).map(([k, u]) => [k, u.timesOrdered])),
    pending: null, retry: null, told: [], open: null, why: false, ...quiet,
  };
}

export const live = (s: Home) => s.lines.filter((l) => !l.gone);
export const price = (s: Home, product: string) => s.prices[product] ?? P[product].pr;
export const cartTotal = (s: Home) => total(live(s), (p) => price(s, p));
const settle = (l: HomeLine): HomeLine => ({ productId: l.productId, packs: l.packs, reason: l.reason, by: l.by });
const pairs = (lines: { productId: string; packs: number }[]) => lines.map((l) => [l.productId, l.packs] as [string, number]);

/** Adds something to tell Rashi. */
const tell = (s: Home, type: Told["type"], lines: { productId: string; packs: number }[] = [], gone: string[] = []): Home => ({ ...s, told: [...s.told.filter((t) => t.type !== "cart" || t.n <= s.toldTo), { n: (s.told.at(-1)?.n ?? 0) + 1, type, ids: pairs(lines), gone }].slice(-8) });

/** Rashi's list is open on Kokilaben's phone. */
const theirs = (s: Home) => s.from === "cook" && (s.mode === "card" || s.mode === "waiting");
const CHANGES_LIST = ["add", "packs", "drop", "understood", "incoming", "again", "repriced"];
/** Rashi's screen shows the list as it is now, so she hears of every change to it that isn't news already. */
function share(before: Home, now: Home, ev: Event): Home {
  if (now === before || !CHANGES_LIST.includes(ev.type) || now.told.at(-1)?.n !== before.told.at(-1)?.n) return now;
  if (theirs(now)) return ev.type !== "incoming" && theirs(before) && JSON.stringify(pairs(live(now))) === JSON.stringify(pairs(live(before))) ? now : tell(now, "cart", live(now));
  return theirs(before) && (now.mode === "none" || now.mode === "card") ? tell(now, "cart") : now;
}

/** An empty card is never shown. */
function notEmpty(s: Home): Home {
  if (s.mode !== "card" || live(s).length) return s;
  if (s.from === "cook") return tell({ ...s, mode: "waiting", lines: s.orig, open: null }, "later", s.orig);
  return { ...s, mode: "none", lines: [], open: null };
}

/** A card to change: the open one, Rashi's waiting one, or a new "Your cart". */
function openCard(s: Home): Home {
  if (s.mode === "card") return s;
  if (s.mode === "waiting") return { ...s, mode: "card" };
  return { ...s, mode: "card", from: "owner", lines: [], orig: [], offer: false, open: null, note: null, said: [], tapes: [], playing: "", why: false };
}

function setPacks(s: Home, product: string, n: number, reason: string): Home {
  let lines = live(s).map((l) => ({ ...settle(l), fresh: false }));
  const at = lines.findIndex((l) => l.productId === product), max = room(s, product), few = n > max && max < most(product);
  if (few && max < 1) return notEmpty({ ...s, msg: short({ missing: [], out: [product], few: [] }, () => max) });
  if (n < 1) lines = lines.filter((l) => l.productId !== product);
  else if (at < 0) lines.push({ productId: product, packs: Math.min(n, max), reason, by: "owner", fresh: true });
  else lines[at] = { ...lines[at], packs: Math.min(n, max), reason, fresh: true };
  return notEmpty({ ...s, lines, msg: few ? short({ missing: [], out: [], few: [product] }, () => max) : s.msg });
}

/** What was understood, in words, for "How AI made this order". */
export function describe(changes: Change[]): string {
  // For a dish, its name says it best.
  const dish = changes.filter((c) => c.productId && c.dish && !c.check);
  if (dish.length) return [...[...new Set(dish.map((c) => c.dish!))].map((d) => `${d}: ${andList(dish.filter((c) => c.dish === d).map((c) => P[c.productId!].n.toLowerCase()))}`), describe(changes.filter((c) => !c.dish))].filter(Boolean).join(". ");
  const known = changes.filter((c) => c.productId && !c.check);
  const parts = known.map((c) => {
    const name = P[c.productId!].n.toLowerCase(), gap = known.length === 1 ? ", " : " ";
    const size = c.amount ? (c.unit === null || c.unit === "pack" ? `${gap}${c.amount} ${c.amount === 1 ? "pack" : "packs"}` : `${gap}${c.amount} ${c.unit === "l" ? "L" : c.unit === "piece" ? (c.amount === 1 ? "piece" : "pieces") : c.unit}`) : c.people ? ` for ${c.people} people` : "";
    return c.action === "remove" ? `no ${name}` : name + size;
  });
  return parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")}, and ${parts.at(-1)}`;
}

const cartKey = (s: Home) => JSON.stringify([pairs(live(s)), cartTotal(s)]);
const today = (s: Home, now: string) => addDays(now, 7 * (s.week - 1));

const after = (s: Home) => s.inbox.reduce((h, ev) => next(h, ev), { ...s, inbox: [] } as Home);

/** Rashi's list goes to one card, unless every item in it has a rule that allows it. */
function cookList(s: Home, lines: HomeLine[], ev: { id: string; today: string }, keep: HomeLine[], ask = false): Home {
  const card: Home = { ...s, mode: "card", from: "cook", lines: [...lines, ...keep], orig: lines, offer: false, offered: false, stopped: false, open: null, why: false, playing: "", heard: "", msg: "", listening: false, typing: false, typed: "", retry: null };
  if (ask || keep.length || decide(lines, s.rules, s.lastOrdered, today(s, ev.today)) === "ask") return card;
  return { ...card, pending: { id: ev.id, kind: "auto", lines: lines.map((l) => ({ productId: l.productId, packs: l.packs })), total: total(lines) } };
}

export const next = (s: Home, ev: Event): Home => share(s, step(s, ev), ev);
function step(s: Home, ev: Event): Home {
  // While an order is on its way, the cart can't change under it.
  if (s.pending && ["add", "drop", "packs", "toggle", "listen", "heard", "understood", "typed", "order", "notNow", "nextWeek"].includes(ev.type)) return s;
  switch (ev.type) {
    case "restart": { const first: Home = { ...fresh(ev.today, ev.note), told: s.told, toldTo: s.toldTo, seq: s.seq, linked: s.linked, ...(s.own ? { own: true, ...empty, times: {}, lastOrdered: {} } : {}) }; return tell(first, "restart", first.lines); }
    case "sheet": return { ...s, sheet: ev.sheet };
    case "linked": return s.linked ? s : { ...s, linked: true };
    case "own": {
      if (s.own) return s;
      // The example note was never Rashi's. Her usual items start from her own orders.
      const example = (s.mode === "card" || s.mode === "waiting") && s.from === "cook" && s.note?.how === "saved" && !s.pending;
      return { ...s, linked: true, own: true, ...(example ? empty : {}), ...(s.placed.length ? {} : { times: {}, lastOrdered: {} }) };
    }
    case "left": return { ...s, left: ev.left };
    case "toldTo": return ev.n > s.toldTo ? { ...s, toldTo: ev.n } : s;
    case "cancelSent": return { ...s, toCancel: "" };
    case "again": {
      if (s.pending) return s;
      const card = openCard({ ...s, heard: "", msg: "", sheet: "" });
      const all = ev.lines.reduce((h, l) => { const now = live(h).find((x) => x.productId === l.productId)?.packs ?? 0; const to = setPacks({ ...h, mode: "card" }, l.productId, Math.max(now, l.packs), "You ordered this before"); return { ...to, msg: [h.msg, to.msg === h.msg ? "" : to.msg].filter(Boolean).join(" ") }; }, card);
      return notEmpty(all);
    }
    case "search": return { ...s, query: ev.text };
    case "playing": return { ...s, playing: ev.what };
    case "why": return { ...s, why: ev.open };
    case "toggle": return { ...s, open: s.open === ev.id ? null : ev.id };

    case "add": {
      if (room(s, ev.id) < 1) return { ...s, heard: "", msg: short({ missing: [], out: [ev.id], few: [] }, () => 0) };
      const card = openCard({ ...s, heard: "", msg: "" });
      return setPacks(card, ev.id, (live(card).find((l) => l.productId === ev.id)?.packs ?? 0) + 1, "You added this");
    }
    case "packs": return s.mode === "card" ? setPacks(s, ev.id, ev.packs, "You changed this") : s;
    case "drop": return s.mode === "card" ? setPacks(s, ev.id, 0, "") : s;

    case "listen": return { ...s, check: [], listening: true, heard: "", msg: "", open: null, typing: false, playing: "" };
    case "stopListening": return { ...s, listening: false, msg: "" };
    case "working": return { ...s, listening: false, heard: "", msg: WORKING };
    case "missed": return { ...s, listening: false, heard: "", msg: MISSED };
    case "busy": return { ...s, listening: false, heard: "", msg: "", typing: true, typeNote: BUSY };
    case "refused": return { ...s, listening: false, heard: "", msg: "", typing: true, typeNote: REFUSED };
    case "typed": return { ...s, typed: ev.text };
    case "msgSettled": return { ...s, msg: "", check: [] };

    case "heard": return { ...s, check: [], mode: s.mode === "waiting" ? "card" : s.mode, listening: false, msg: "", heard: ev.text, typing: false, typed: "" };
    case "understood": {
      const wasOpen = s.mode === "card" || s.mode === "waiting";
      const card = openCard(s);
      const got = applyChanges(live(card).map(settle), ev.changes, "owner", (p) => (s.times[p] ?? 0) > 0, (p) => room(s, p));
      const missing = [short(got, (p) => room(s, p)), checkHome(got.check)].filter(Boolean).join(" ");
      if (!got.removed.length && !got.added.length && !got.changed.length) {
        // The words were read, but there was nothing to change: "dal daal do" when dal is already there.
        const same = wasOpen && ev.changes.some((c) => c.productId);
        if (!ev.changes.length && noDish(ev.text)) return { ...s, heard: "", msg: WHICH_DISH };
        return { ...s, check: got.check, heard: same && !got.check.length ? s.heard : "", msg: missing || (same && sizeSaid(ev.text) ? `That's the ${sizeSaid(ev.text) === "small" ? "smallest" : "biggest"} pack we have.` : same ? (ev.changes.some((c) => c.action === "set" && c.unit === "pack" && c.amount === 1) ? LEAST : wasOpen && ev.changes.every((c) => c.action === "add" && live(s).some((l) => l.productId === c.productId)) ? SAME : "") : ONLY_ITEMS) };
      }
      const lines: HomeLine[] = [];
      for (const l of live(card)) {
        const now = got.lines.find((x) => x.productId === l.productId);
        if (!now) lines.push({ ...settle(l), gone: true, flash: "Removed" });
        else lines.push({ ...settle(l), packs: now.packs, reason: now.reason, fresh: got.changed.includes(l.productId) });
      }
      for (const x of got.lines) if (!lines.some((l) => l.productId === x.productId)) lines.push({ ...(x as Line), by: "owner", fresh: true, flash: "Just added" });
      const read: Read = { text: ev.text, understood: describe(ev.changes), how: ev.how, heardBy: ev.heardBy, model: ev.model, costPaise: ev.costPaise };
      return notEmpty({ ...card, check: got.check, lines, said: [...card.said, read], msg: missing, heard: missing ? "" : s.heard, open: null });
    }
    case "goneSettled": return { ...s, lines: live(s) };
    case "freshSettled": return { ...s, heard: "", lines: s.lines.map((l) => (l.gone ? l : settle(l))) };

    case "order": {
      if (s.mode !== "card" || !live(s).length) return s;
      const cart = cartKey(s), orderId = s.retry?.cart === cart ? s.retry.id : ev.id;
      return { ...s, listening: false, heard: "", msg: "", typing: false, open: null, playing: "", pending: { id: orderId, kind: "tap", lines: live(s).map((l) => ({ productId: l.productId, packs: l.packs })), total: cartTotal(s) } };
    }
    case "ordered": {
      if (s.pending?.id !== ev.id) return s;
      const placed = ev.lines.map((l) => ({ productId: l.productId, packs: l.packs })), day = today(s, ev.today), auto = s.pending.kind === "auto";
      const dal = placed.some((l) => l.productId === "dal"), cook = s.from === "cook";
      const done: Home = {
        ...s, pending: null, retry: null, mode: auto ? "auto" : "placed", placed, placedId: ev.id, placedAt: Date.now(), delivered: false, left: Object.fromEntries(Object.entries(s.left).map(([k, n]) => [k, Math.max(0, n - (placed.find((l) => l.productId === k)?.packs ?? 0))])), placedTotal: ev.total, lines: live(s).map(settle), open: null, listening: false, heard: "", msg: "", typing: false, playing: "",
        offer: !auto && cook && dal && !s.rules.some((r) => r.productId === "dal") && (s.times.dal ?? 0) >= 3, offered: false, stopped: false, ended: s.ended || auto,
        lastOrdered: { ...s.lastOrdered, ...Object.fromEntries(placed.map((l) => [l.productId, day])) },
        times: { ...s.times, ...Object.fromEntries(placed.map((l) => [l.productId, (s.times[l.productId] ?? 0) + 1])) },
      };
      const told = cook ? tell(done, "coming", placed, s.orig.map((o) => o.productId).filter((o) => !placed.some((l) => l.productId === o))) : done;
      return after(told);
    }
    case "repriced": {
      if (s.pending?.id !== ev.id) return s;
      const lines = live(s).flatMap((l) => { const now = ev.lines.find((x) => x.productId === l.productId); return now ? [{ ...settle(l), packs: now.packs }] : []; });
      const card: Home = { ...s, pending: null, retry: null, lines, left: { ...s.left, ...ev.left }, msg: ev.left ? short({ missing: [], out: Object.keys(ev.left).filter((k) => ev.left![k] < 1), few: Object.keys(ev.left).filter((k) => ev.left![k] > 0) }, (k) => ev.left![k]) : s.msg, prices: { ...s.prices, ...Object.fromEntries(ev.lines.map((l) => [l.productId, l.price])) } };
      const told = notEmpty(s.pending.kind === "auto" ? tell(card, "sent", card.orig) : card);
      return after(told);
    }
    case "orderFailed": {
      if (s.pending?.id !== ev.id) return s;
      const card: Home = { ...s, pending: null, retry: { id: ev.id, cart: cartKey(s) } };
      // The silent order didn't go through, so nothing is on its way. She is asked instead, and Rashi hears that.
      const told = s.pending.kind === "auto" ? tell(card, "sent", card.orig) : card;
      return after(told);
    }

    // In the example, the silent order stays on "Dal is on its way", with Undo. In her own home it arrives too.
    case "delivered": {
      if (s.delivered || !(s.mode === "placed" || (s.mode === "auto" && s.own))) return s;
      const here: Home = { ...s, mode: "placed", delivered: true };
      return s.from === "cook" ? tell(here, "delivered", s.placed) : here;
    }

    case "notNow": {
      if (s.mode !== "card") return s;
      const shut: Home = { ...s, listening: false, heard: "", msg: "", typing: false, open: null, playing: "", lines: live(s).map(settle) };
      return s.from === "cook" ? tell({ ...shut, mode: "waiting" }, "later", live(s)) : { ...shut, mode: "none", lines: [] };
    }
    case "reopen": return s.mode === "waiting" ? { ...s, mode: "card" } : s;
    case "always": {
      const dal = s.placed.find((l) => l.productId === "dal");
      if (!s.offer || !dal) return s;
      const rule: AlwaysRule = { productId: "dal", maxPacks: dal.packs, maxPrice: price(s, "dal"), minDaysBetween: 7 };
      return { ...s, offer: false, offered: true, rules: [rule] };
    }
    case "keepAsking": return s.offer ? { ...s, offer: false, offered: true } : s;
    case "nextWeek": {
      if (s.mode !== "placed" || s.offer || s.ended || s.own) return s;
      const rule = s.rules.find((r) => r.productId === "dal"), lines = [L("dal", rule?.maxPacks ?? 1, "Your usual")];
      const later = cookList({ ...s, week: s.week + 1, note: saved(NOTES.dal, "toor dal"), said: [], tapes: [] }, lines, ev, []);
      return later.pending ? later : tell(later, "sent", lines);
    }
    case "undo": {
      if (s.mode !== "auto") return s;
      // As if it never happened, so asking again this week isn't blocked by an order that didn't come.
      const lastOrdered = { ...s.lastOrdered }, times = { ...s.times };
      for (const l of s.placed) { lastOrdered[l.productId] = addDays(lastOrdered[l.productId], -7); times[l.productId]--; }
      return tell({ ...s, mode: "cancelled", stopped: false, toCancel: s.placedId, lastOrdered, times }, "cancelled", s.placed);
    }
    case "stopRule": return s.mode === "cancelled" ? { ...s, stopped: true, rules: s.rules.filter((r) => !s.placed.some((l) => l.productId === r.productId)) } : s;

    case "incoming": {
      if (ev.seq && ev.seq <= s.seq) return s;
      if (s.pending) return { ...s, inbox: [...s.inbox, ev] };
      const now = ev.seq ? { ...s, seq: ev.seq } : s;
      const read = applyChanges([], ev.changes, "cook", (p) => (s.times[p] ?? 0) > 0, (p) => room(s, p)), got = read.lines.map((l) => ({ ...(l as Line), by: "cook" as const }));
      const sorry = short(read, (p) => room(s, p)), sold = read.out.map((p): HomeLine => L(p, 1, ""));
      const open = s.mode === "card" || s.mode === "waiting";
      // A second list adds to one she hasn't ordered yet. The example note makes way for the first real one.
      const earlier = open && s.from === "cook" && s.note && (s.note.how !== "saved" || ev.join) ? s.note : null;
      const mine = earlier ? live(s).filter((l) => l.by === "cook").map(settle) : [], lines = merge(mine, got, ev.changes);
      const no = ev.changes.filter((c) => c.action === "remove").map((c) => c.productId);
      // She knows what is in the kitchen, so she can take off what Kokilaben added too. Kokilaben is told.
      const keep = open ? live(s).filter((l) => l.by === "owner" && !lines.some((g) => g.productId === l.productId) && !(earlier && no.includes(l.productId))).map(settle) : [];
      const off = earlier ? live(s).filter((l) => ![...lines, ...keep].some((x) => bigOf(x.productId) === bigOf(l.productId))).map((l) => P[l.productId].n.toLowerCase()) : [];
      const took = off.length ? `Rashi took off ${off.length < 2 ? off[0] : `${off.slice(0, -1).join(", ")} and ${off.at(-1)}`}.` : "";
      if (!got.length && lines.length === mine.length && !took) return sorry || now !== s ? { ...now, msg: sorry || s.msg } : s;
      const note: Read = { text: ev.text, understood: describe(ev.changes), how: ev.how, heardBy: ev.heardBy, model: ev.model, costPaise: ev.costPaise };
      if (earlier) Object.assign(note, { text: `${earlier.text} ${ev.text}`, understood: [earlier.understood, note.understood].filter(Boolean).join(", then "), costPaise: earlier.costPaise + ev.costPaise });
      const base: Home = { ...now, note, said: earlier ? s.said : [], tapes: [...(earlier ? s.tapes : []), ...(ev.recording ? [ev.recording] : [])] };
      if (!lines.length && !keep.length) return { ...base, mode: "none", from: "owner", lines: [], orig: [], note: null, tapes: [], open: null, msg: took || s.msg };
      // Nothing of hers is left, so what Kokilaben added is simply Kokilaben's cart.
      if (!lines.length) return { ...base, mode: "card", from: "owner", lines: keep, orig: [], note: null, tapes: [], open: null, msg: took || s.msg };
      const list = cookList(base, lines, ev, keep, !!earlier);
      return { ...list, // What is sold out counts as asked for, so Rashi hears that it isn't coming.
        orig: [...(earlier ? merge(s.orig, got, ev.changes) : lines), ...sold.filter((l) => !lines.some((x) => x.productId === l.productId) && !s.orig.some((x) => earlier && x.productId === l.productId))], msg: list.pending ? list.msg : [took, sorry].filter(Boolean).join(" ") || list.msg };
    }
  }
}

/** The words the mic suggests. They always fit the cart. */
export function phrase(s: Home) {
  if (s.msg && s.check.length) return cap(`${andList(s.check.slice(0, 3).map((id) => SPOKEN_AS[id] ?? P[id].s)).replace(/ and /, " aur ")} daal do`);
  const has = (product: string) => live(s).find((l) => l.productId === product)?.packs ?? 0;
  if (s.mode !== "card" && s.mode !== "waiting") return "Paneer butter masala banana hai, 6 log";
  if (has("paneer")) return "Paneer hata do, dahi daal do";
  if (has("dal")) return has("dal") === 1 ? "Dal do kilo kar do" : "Dal ek kilo kar do";
  if (has("cashew")) return has("cashew") > 1 ? "Kaju aadha kilo kar do" : "Kaju do kilo kar do";
  if (has("milk")) return has("milk") === 1 ? "Doodh do litre kar do" : "Doodh ek litre kar do";
  return "Ek litre doodh, aur bread";
}

/* ---- keeping it on the device ---- */
export function save(s: Home): string {
  const kept: Record<string, unknown> = {};
  for (const key of Object.keys(Shape.shape)) kept[key] = s[key as keyof Home];
  return JSON.stringify({ ...kept, lines: live(s).map(settle), orig: s.orig.map(settle) });
}
/** The saved screen, or null if there is none or it can't be read. */
export function load(text: string | null): Home | null {
  if (!text) return null;
  try {
    const got = Shape.safeParse(JSON.parse(text));
    return got.success && (got.data.mode !== "card" || got.data.lines.length) ? { ...got.data, ...quiet } : null;
  } catch { return null; }
}

export const amountText = (l: { productId: string; packs: number }) => `${P[l.productId].n}, ${qty(l.productId, l.packs)}`;
