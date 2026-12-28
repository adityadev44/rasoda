/* Turns changes into cart lines. All quantities, limits and prices are decided here, in code. */
import { P, qty } from "./catalogue";
import type { Change } from "./changes";
import { unsold } from "./names";
import { MORE, USUALS, known, most } from "./products";

export type Line = { productId: string; packs: number; reason: string };
export type Asker = "cook" | "owner";

const BASE: Record<string, [string, number]> = { g: ["g", 1], kg: ["g", 1000], ml: ["ml", 1], l: ["ml", 1000], L: ["ml", 1000], pieces: ["pieces", 1], piece: ["pieces", 1] };

/** Packs needed for a spoken amount, rounded up. Null when the unit makes no sense for the product. */
export function packsFor(id: string, amount: number, unit: Change["unit"]): number | null {
  // "Chaar nimbu" is four lemons, which is one pack of four.
  if (!unit && P[id].ut === "pieces" && P[id].u > 1) return Math.ceil(amount / P[id].u);
  if (!unit || unit === "pack") return Math.ceil(amount);
  const [have, haveSize] = BASE[P[id].ut];
  const [want, wantSize] = BASE[unit];
  // A kilo of milk and a litre of milk are the same thing to a shopper.
  if (have !== want && (have === "pieces" || want === "pieces")) return want === "pieces" ? Math.ceil(amount) : null;
  return Math.ceil(+((amount * wantSize) / (P[id].u * haveSize)).toFixed(6));
}

function spoken(id: string, amount: number, unit: Change["unit"], packs: number) {
  if (!unit || unit === "pack" || (unit === "piece" && P[id].ut !== "pieces")) return qty(id, packs);
  if (unit === "piece") return `${amount} ${amount === 1 ? "piece" : "pieces"}`;
  const [name, size] = BASE[unit];
  const v = +(amount * size).toFixed(3);
  return v >= 1000 ? `${v / 1000} ${name === "g" ? "kg" : "L"}` : `${v} ${name}`;
}

/** How many packs, and the small line that says why. */
export function amountFor(change: Change, asker: Asker, bought: (id: string) => boolean) {
  const id = change.productId!;
  // "4 logon ke liye" is four people, even if the 4 also came back as an amount.
  const count = !!change.people && change.amount === change.people && !change.unit;
  const fromAmount = change.amount && !count ? packsFor(id, change.amount, change.unit) : null;
  if (fromAmount && change.dish) return { packs: fromAmount, reason: `For ${change.dish}`, said: true, people: false };
  if (fromAmount) {
    const said = spoken(id, change.amount!, change.unit, fromAmount);
    const reason = asker === "owner" ? `You asked for ${said}` : bought(id) ? `Rashi asked for ${said}` : "New for your home";
    return { packs: fromAmount, reason, said: true, people: false };
  }
  const each = MORE[id].perPersonGrams;
  if (change.people && each) return { packs: Math.ceil((change.people * each) / P[id].u), reason: `For ${change.people} people`, said: true, people: true };
  return { packs: 1, reason: asker === "owner" ? "You asked for this" : bought(id) ? "Your usual" : "New for your home", said: false, people: false };
}

export type Applied<L extends Line> = { lines: L[]; removed: string[]; added: string[]; changed: string[]; missing: string[]; /** Sold out, and cut down to what is left. */ out: string[]; few: string[]; /** Needed for a dish, and probably at home already. */ check: string[] };

const usual = (id: string) => Object.hasOwn(USUALS, id);

/** Applies changes in the order they were said. Never throws, and ignores ids the store doesn't have. */
export function applyChanges<L extends Line>(lines: L[], changes: Change[], asker: Asker, bought: (id: string) => boolean = usual, max: (id: string) => number = most): Applied<L | Line> {
  const out: (L | Line)[] = lines.map((l) => ({ ...l }));
  const none: string[] = [], few: string[] = [], fit = (id: string, packs: number) => { if (packs > max(id) && max(id) < most(id) && !few.includes(id)) few.push(id); return Math.min(packs, max(id)); };
  const removed: string[] = [], added: string[] = [], changed: string[] = [], missing: string[] = [];
  const check: string[] = [];
  for (const c of changes) {
    const id = c.productId;
    if (!id || !known(id)) { const word = c.action === "remove" ? "" : unsold(c.heard); if (word) missing.push(word); continue; }
    const at = out.findIndex((l) => l.productId === id);
    if (c.action === "remove") {
      if (at < 0) continue;
      out.splice(at, 1);
      if (added.includes(id)) added.splice(added.indexOf(id), 1);
      else removed.push(id);
      continue;
    }
    if (c.check) { if (at < 0 && !check.includes(id)) check.push(id); continue; }
    if (max(id) < 1) { if (!none.includes(id)) none.push(id); continue; }
    const want = amountFor(c, asker, bought);
    if (at < 0) {
      out.push({ productId: id, packs: fit(id, want.packs), reason: want.reason });
      const back = removed.indexOf(id);
      if (back >= 0) { removed.splice(back, 1); changed.push(id); } else added.push(id);
    } else if (want.said) {
      // Saying the same thing twice is one line, not double.
      // A number of people is how much is needed in all, so it sets the amount and never adds to it.
      const set = c.action === "set" || want.people, again = set || !!c.dish || added.includes(id) || changed.includes(id);
      const packs = fit(id, again ? (set ? want.packs : Math.max(out[at].packs, want.packs)) : out[at].packs + want.packs);
      // What is in the cart already counts towards the dish.
      if ((c.action === "set" || c.dish) && packs === out[at].packs && c.unit === "pack") continue;
      out[at] = { ...out[at], packs, reason: want.reason };
      if (!added.includes(id) && !changed.includes(id)) changed.push(id);
    }
  }
  return { lines: out, removed, added, changed, missing, out: none, few, check };
}

/** What she needs, added to what she already asked for. Asking twice is one line, and the bigger amount wins. */
export function merge<L extends { productId: string; packs: number }>(before: L[], got: L[], changes: Change[]): L[] {
  const no = changes.filter((c) => c.action === "remove").map((c) => c.productId), set = changes.filter((c) => c.action === "set").map((c) => c.productId);
  const kept = before.filter((l) => !no.includes(l.productId) || got.some((g) => g.productId === l.productId))
    .map((l) => { const g = got.find((x) => x.productId === l.productId); return g && (g.packs > l.packs || set.includes(g.productId)) ? g : l; });
  return [...kept, ...got.filter((g) => !before.some((l) => l.productId === g.productId))];
}

export const total = (lines: { productId: string; packs: number }[], price: (id: string) => number = (id) => P[id].pr) =>
  lines.reduce((sum, l) => sum + price(l.productId) * l.packs, 0);
