/* Rashi's whole screen as one state, like home.ts for Kokilaben. */
import { z } from "zod";
import { applyChanges, merge } from "./cart";
import { bigOf } from "./catalogue";
import type { Change } from "./changes";
import type { ToCook } from "./messages";
import { noDish } from "./recipe";
import { USUALS, known } from "./products";

export type Step = "idle" | "listening" | "working" | "missed" | "unsold" | "late" | "absent" | "dish" | "blocked" | "check" | "sent" | "coming" | "delivered" | "later" | "cancelled" | "unseen";
const id = z.string().refine(known);
/** Only what has really been sent, or answered, survives a refresh. */
const Shape = z.object({ version: z.literal(1), step: z.enum(["idle", "sent", "coming", "delivered", "later", "cancelled", "unseen"]), ids: z.array(z.tuple([id, z.number().int().min(1).max(10)])), gone: z.array(id), sentAt: z.number(),
  /** What is in the list now, ordered by nobody yet, and what is on its way. */
  list: z.array(z.tuple([id, z.number().int().min(1).max(10)])).optional(), way: z.array(z.tuple([id, z.number().int().min(1).max(10)])).default([]), wayAt: z.number().default(0) });
export type Said = { text: string; changes: Change[]; source: "ai" | "matcher"; model: string; heardBy: string; costPaise: number };
type Pairs = [string, number][];
export type Cook = Omit<z.infer<typeof Shape>, "step" | "list"> & { step: Step; list: Pairs; left: number; said: Said | null; held: ToCook | null; /** What she asked for that the store doesn't have. */ missing: string[]; /** What a dish needs that is probably in the kitchen. */ check: string[]; /** Seconds she has to say it is wrong. A long list takes longer to hear. */ total: number };

export type CookEvent =
  | { type: "talk" } | { type: "working" } | { type: "missed" } | { type: "blocked" }
  | { type: "heard"; said: Said }
  | { type: "tick" } | { type: "sent"; now: number } | { type: "reply"; reply: ToCook; now: number } | { type: "clock"; now: number };

export const COUNTDOWN = 5, UNSEEN = 5 * 60_000, ON_WAY = 30 * 60_000;
const FIRST: Cook["ids"] = [["dal", 1], ["paneer", 3]];
const busy = (s: Cook) => ["listening", "working", "check"].includes(s.step);

export const cookStart = (): Cook => ({ version: 1, step: "idle", ids: FIRST, gone: [], sentAt: 0, left: COUNTDOWN, said: null, held: null, missing: [], check: [], total: COUNTDOWN, list: [], way: [], wayAt: 0 });
/** Rashi's first note, already with Kokilaben. */
export const cookSent = (now: number): Cook => ({ ...cookStart(), step: "sent", sentAt: now, list: FIRST });
const rows = (ids: Pairs) => ids.map(([productId, packs]) => ({ productId, packs }));
const has = (ids: Pairs, id: string) => ids.some(([p]) => p === id);
/** The list with what she just said in it. Kokilaben's phone does the same sum, and then sends back the real one. */
const withSaid = (s: Cook): Pairs => s.said ? merge(rows(s.list), applyChanges([], s.said.changes, "cook").lines.map((l) => ({ productId: l.productId, packs: l.packs })), s.said.changes).map((l) => [l.productId, l.packs]) : s.list;

export function cookNext(s: Cook, ev: CookEvent): Cook {
  switch (ev.type) {
    case "talk": return { ...s, step: "listening", said: null };
    case "working": return { ...s, step: "working" };
    // An answer that came while she talked waits until she has seen that she wasn't heard.
    case "missed": case "blocked": return { ...s, step: ev.type, said: null, left: 2 };
    case "heard": {
      // She said how it should taste, not what to make. Asking her to repeat it would never end.
      if (!ev.said.changes.length && noDish(ev.said.text)) return { ...s, step: "dish", said: null, left: 2 };
      const { lines, missing, check } = applyChanges([], ev.said.changes, "cook", (p) => p in USUALS);
      const no = ev.said.changes.filter((c) => c.action === "remove" && c.productId && !lines.some((l) => bigOf(l.productId) === bigOf(c.productId!))).map((c) => c.productId!), gone = [...new Set(no)].filter((p) => has(s.list, p));
      if (!lines.length && !gone.length && no.length && (s.list.length || s.way.length)) return { ...s, step: no.some((p) => has(s.way, p)) ? "late" : "absent", said: null, left: 2, missing };
      if (!lines.length && !gone.length) return missing.length ? { ...s, step: "unsold", said: null, left: 2, missing } : cookNext(s, { type: "missed" });
      return { ...s, step: "check", ids: lines.map((l) => [l.productId, l.packs]), gone, left: lines.length > 4 ? 2 * COUNTDOWN : COUNTDOWN, total: lines.length > 4 ? 2 * COUNTDOWN : COUNTDOWN, said: ev.said, missing, check: check.filter((p) => !has(s.list, p)) };
    }
    case "tick": return s.step === "check" && s.left > 0 ? { ...s, left: s.left - 1 } : s;
    case "sent": {
      if (s.step !== "check") return s;
      // Kokilaben ordered while she was taking something off. Then the order is the news.
      if (s.held?.type === "coming" && s.said?.changes.every((c) => c.action === "remove")) return answer(s, s.held, ev.now);
      const list = withSaid(s);
      return { ...s, step: "sent", ids: list, list, sentAt: ev.now, said: null, held: null };
    }
    // She is never interrupted while she talks or checks. If she sends a new list, that is the news.
    case "reply": {
      if (ev.reply.type === "cart") return shown(s, ev.reply.ids);
      return busy(s) ? { ...lists(s, ev.reply, ev.now), held: ev.reply } : answer(s, ev.reply, ev.now);
    }
    case "clock":
      if (s.way.length && ev.now - s.wayAt >= ON_WAY) return { ...s, way: [] };
      if (s.held && !busy(s)) return s.left > 0 ? { ...s, left: s.left - 1 } : answer(s, s.held, ev.now);
      return s.step === "sent" && s.list.length && ev.now - s.sentAt >= UNSEEN ? { ...s, step: "unseen" } : s;
  }
}

/** The list as Kokilaben's phone has it now. */
function shown(s: Cook, list: Pairs): Cook {
  const seen = ["sent", "unseen", "later"].includes(s.step);
  if (JSON.stringify([list, list]) === JSON.stringify([s.list, seen ? s.ids : list])) return s;
  if (!seen) return { ...s, list };
  return { ...s, list, ids: list, step: list.length || s.gone.length ? s.step : "idle" };
}
/** What an answer means for the list and for what is on its way. */
function lists(s: Cook, r: ToCook, now: number): Cook {
  if (r.type === "coming") return { ...s, list: [], way: r.ids, wayAt: now };
  if (r.type === "delivered" || r.type === "cancelled") return s.way.length ? { ...s, way: [] } : s;
  if (r.type === "sent" || r.type === "later" || r.type === "restart") return { ...s, list: r.ids.length ? r.ids : s.list };
  return s;
}

function answer(was: Cook, r: ToCook, now: number): Cook {
  if (r.type === "cart") return shown(was, r.ids);
  if (r.type === "restart") return r.ids.length ? { ...cookSent(now), ids: r.ids, list: r.ids } : cookStart();
  const s = lists(was, r, now);
  // She has sent a new list since, so the last order arriving isn't its answer.
  if (r.type === "delivered" && (s.step === "sent" || s.step === "unseen")) return s.held ? { ...s, held: null } : s;
  return { ...s, step: r.type, ids: r.ids.length ? r.ids : s.ids, gone: r.gone, sentAt: r.type === "sent" ? now : s.sentAt, said: null, held: null };
}

export function cookSave(s: Cook): string {
  const step = Shape.shape.step.safeParse(s.step);
  return JSON.stringify({ version: 1, step: step.success ? step.data : "idle", ids: s.ids, gone: s.gone, sentAt: s.sentAt, list: s.list, way: s.way, wayAt: s.wayAt });
}
export function cookLoad(text: string | null): Cook | null {
  if (!text) return null;
  try { const got = Shape.safeParse(JSON.parse(text)); if (!got.success) return null;
    const { list, ...kept } = got.data; // A screen saved before there was a live list: what was sent and not answered is the list.
    return { ...cookStart(), ...kept, list: list ?? (["sent", "later", "unseen"].includes(kept.step) ? kept.ids : []) }; } catch { return null; }
}
