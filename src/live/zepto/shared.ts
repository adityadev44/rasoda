/* What both Zepto screens use: the call to our server, and our own drawing and names for a thing. */
import { P, bigOf } from "@/core/catalogue";
import { read } from "@/core/names";
import type { Item, Plan } from "@/core/agent";
import type { Product } from "@/core/real";

export type Got = Plan & { lane: "search" | "agent" | "compare" | "change" | "usual"; remove: string[]; firstMs?: number; ms?: number };
export type Line = Item & { packs: number; people?: number };
/** `tape` is her own recording, held in this window only, never saved or sent on. */
export type FromCook = { no: number; said: string; tape?: string; got: Got };
/** What she is told back: what went into the cart and what didn't, for one note. */
export type Reply = { no: number; added: string[]; left: string[] };

/** Which shop the screens are on. Zepto uses the sign-in on this computer; the public one anyone can open. */
export type Shop = { api: "/api/zepto" | "/api/shop"; base: "/zepto" | "/shop"; name: string; real: boolean };
export const ZEPTO: Shop = { api: "/api/zepto", base: "/zepto", name: "Zepto", real: true };
export const PUBLIC: Shop = { api: "/api/shop", base: "/shop", name: "Indian Grocery Store, Canada", real: false };
export const money = (paise: number, currency?: string) => (currency && currency !== "INR" ? `${currency === "CAD" ? "CA$" : `${currency} `}${(paise / 100).toFixed(2)}` : `₹${(paise / 100).toLocaleString("en-IN")}`);

export async function post<T>(shop: Shop, body: object): Promise<T> {
  const res = await fetch(shop.api, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}
/** What the last requests did, kept in this browser for the status page. Never what was said. */
export type Trace = { at: number; lane: string; ms: number; outcome: string; steps: { name: string; ms: number }[] };
export function traces(): Trace[] { try { return JSON.parse(localStorage.getItem("rasoda-trace") ?? "[]"); } catch { return []; } }
function trace(t: Trace) { try { localStorage.setItem("rasoda-trace", JSON.stringify([t, ...traces()].slice(0, 40))); } catch {} }
export type Quick = { phrase: string; products: Product[] };
/** A request in words. The shop's own results and the ingredient names arrive before the finished list. */
export async function ask(shop: Shop, text: string, cart: { id: string; hindi?: string; dish?: string; people?: number }[] = [], on: { listed?: (names: string[]) => void; quick?: (q: Quick) => void } = {}, home = false): Promise<Got> {
  const t = performance.now(), done = (lane: string, outcome: string, steps: Trace["steps"] = []) => trace({ at: Date.now(), lane, ms: Math.round(performance.now() - t), outcome, steps });
  try {
    const res = await fetch(shop.api, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, cart, ...(home && { home }) }) });
    if (!res.ok || !res.body) throw new Error(res.status === 429 ? "Too many requests from here. Try again in ten minutes" : "This app's server didn't answer");
    const reader = res.body.getReader(), text8 = new TextDecoder();
    let first = 0;
    for (let buffer = ""; ;) {
      const { value, done: end } = await reader.read();
      buffer += text8.decode(value, { stream: !end });
      const lines = buffer.split("\n");
      buffer = lines.pop()!;
      for (const line of lines) {
        const m = JSON.parse(line) as { listed?: string[]; quick?: Quick; got?: Got; error?: string };
        first ||= Math.round(performance.now() - t);
        if (m.listed) on.listed?.(m.listed);
        if (m.quick) on.quick?.(m.quick);
        if (m.got) { done(m.got.lane, m.got.stopped ?? "ok", m.got.steps.map((s) => ({ name: s.name, ms: s.ms }))); return { ...m.got, firstMs: first, ms: Math.round(performance.now() - t) }; }
        if (m.error) throw new Error(m.error);
      }
      if (end) throw new Error("The answer was cut off");
    }
  } catch (e) { done("failed", e instanceof Error ? e.message : "failed"); throw e; }
}

export const ourId = (name: string) => { const id = read(name)[0]?.productId; return id ? bigOf(id) : null; };
/** For something we have no drawing of: a plain packet. */
const PACKET = { a: "M16 18h32v40H16z", af: "#D5DBEA", b: "M16 10h32v8H16z", bf: "#3C62D9", c: "M22 30h20v16H22z", cf: "#FFFFFF", d: "", df: "none", e: "", ef: "none" };
export function drawing(name: string, said?: string) {
  const id = ourId(name);
  return { art: id ? P[id].art : PACKET, hindi: id ? (P[id].h as string) : (said ?? "एक और चीज़") };
}
/** A new line takes the place of any line for the same thing. */
export function merge(cart: Line[], add: Line[], remove: string[] = []) {
  const same = (a: Line, b: Line) => a.id === b.id || (!!ourId(a.id) && ourId(a.id) === ourId(b.id));
  return [...cart.filter((l) => !remove.includes(l.id) && !add.some((a) => same(a, l))), ...add];
}
const sameLine = (l: Line, id: string) => l.id === id || (!!ourId(id) && ourId(l.id) === ourId(id));
/** Of what she asked for, what reached the real cart. Anything taken off, or refused by Zepto, is "left". */
export function reply(note: FromCook, cart: Line[], inCart: string[]): Reply {
  const asked = note.got.items.filter((i) => i.product).map((i) => i.id);
  const added = asked.filter((id) => cart.some((l) => sameLine(l, id) && inCart.includes(l.product!.variantId)));
  return { no: note.no, added, left: asked.filter((id) => !added.includes(id)) };
}
export const total = (cart: Line[]) => cart.reduce((s, l) => s + l.packs * (l.product?.paise ?? 0), 0);
