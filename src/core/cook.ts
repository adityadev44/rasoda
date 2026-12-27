/* Rashi's whole screen as one state, like home.ts for Kokilaben. */
import { z } from "zod";
import { applyChanges } from "./cart";
import type { Change } from "./changes";
import type { ToCook } from "./messages";
import { USUALS, known } from "./products";

export type Step = "idle" | "listening" | "working" | "missed" | "unsold" | "blocked" | "check" | "sent" | "coming" | "delivered" | "later" | "cancelled" | "unseen";
const id = z.string().refine(known);
/** Only what has really been sent, or answered, survives a refresh. */
const Shape = z.object({ version: z.literal(1), step: z.enum(["idle", "sent", "coming", "delivered", "later", "cancelled", "unseen"]), ids: z.array(z.tuple([id, z.number().int().min(1).max(10)])), gone: z.array(id), sentAt: z.number() });
export type Said = { text: string; changes: Change[]; source: "ai" | "matcher"; model: string; heardBy: string; costPaise: number };
export type Cook = Omit<z.infer<typeof Shape>, "step"> & { step: Step; left: number; said: Said | null; held: ToCook | null; /** What she asked for that the store doesn't have. */ missing: string[] };

export type CookEvent =
  | { type: "talk" } | { type: "working" } | { type: "missed" } | { type: "blocked" }
  | { type: "heard"; said: Said }
  | { type: "tick" } | { type: "sent"; now: number } | { type: "reply"; reply: ToCook; now: number } | { type: "clock"; now: number };

export const COUNTDOWN = 5, UNSEEN = 5 * 60_000;
const FIRST: Cook["ids"] = [["dal", 1], ["paneer", 3]];
const busy = (s: Cook) => ["listening", "working", "check"].includes(s.step);

export const cookStart = (): Cook => ({ version: 1, step: "idle", ids: FIRST, gone: [], sentAt: 0, left: COUNTDOWN, said: null, held: null, missing: [] });
/** Rashi's first note, already with Kokilaben. */
export const cookSent = (now: number): Cook => ({ ...cookStart(), step: "sent", sentAt: now });

export function cookNext(s: Cook, ev: CookEvent): Cook {
  switch (ev.type) {
    case "talk": return { ...s, step: "listening", said: null };
    case "working": return { ...s, step: "working" };
    // An answer that came while she talked waits until she has seen that she wasn't heard.
    case "missed": case "blocked": return { ...s, step: ev.type, said: null, left: 2 };
    case "heard": {
      const { lines, missing } = applyChanges([], ev.said.changes, "cook", (p) => p in USUALS);
      if (!lines.length) return missing.length ? { ...s, step: "unsold", said: null, left: 2, missing } : cookNext(s, { type: "missed" });
      return { ...s, step: "check", ids: lines.map((l) => [l.productId, l.packs]), gone: [], left: COUNTDOWN, said: ev.said, missing };
    }
    case "tick": return s.step === "check" && s.left > 0 ? { ...s, left: s.left - 1 } : s;
    case "sent": return s.step === "check" ? { ...s, step: "sent", sentAt: ev.now, said: null, held: null } : s;
    // She is never interrupted while she talks or checks. If she sends a new list, that is the news.
    case "reply": return busy(s) ? { ...s, held: ev.reply } : answer(s, ev.reply, ev.now);
    case "clock":
      if (s.held && !busy(s)) return s.left > 0 ? { ...s, left: s.left - 1 } : answer(s, s.held, ev.now);
      return s.step === "sent" && ev.now - s.sentAt >= UNSEEN ? { ...s, step: "unseen" } : s;
  }
}

function answer(s: Cook, r: ToCook, now: number): Cook {
  if (r.type === "restart") return cookSent(now);
  // She has sent a new list since, so the last order arriving isn't its answer.
  if (r.type === "delivered" && (s.step === "sent" || s.step === "unseen")) return s.held ? { ...s, held: null } : s;
  return { ...s, step: r.type, ids: r.ids.length ? r.ids : s.ids, gone: r.gone, sentAt: r.type === "sent" ? now : s.sentAt, said: null, held: null };
}

export function cookSave(s: Cook): string {
  const step = Shape.shape.step.safeParse(s.step);
  return JSON.stringify({ version: 1, step: step.success ? step.data : "idle", ids: s.ids, gone: s.gone, sentAt: s.sentAt });
}
export function cookLoad(text: string | null): Cook | null {
  if (!text) return null;
  try { const got = Shape.safeParse(JSON.parse(text)); return got.success && got.data.ids.length ? { ...cookStart(), ...got.data } : null; } catch { return null; }
}
