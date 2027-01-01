/* A real platform's search results, and what our code may do with them: never re-order them. */
import { asksToRemove, occasion } from "./intent";
import { z } from "zod";
import { P } from "./catalogue";
import type { Change } from "./changes";
import { read, unsold } from "./names";
import { asksForDish } from "./recipe";

const Raw = z.object({ name: z.string(), price: z.number(), packSize: z.string().catch(""), imageUrl: z.string().nullish(), availableQuantity: z.number().catch(0), isAd: z.boolean().catch(false), productVariantId: z.string(), storeProductId: z.string() });
export type Product = { /** Set when the shop would not answer and an earlier answer was used. */ savedAt?: number; currency?: string; /** Set when the shop shelves it with things already made. */ shelf?: "biscuits" | "namkeens" | "ready"; name: string; paise: number; pack: string; image: string | null; stock: number; ad: boolean; variantId: string; storeProductId: string };
/** In the platform's order. A result that can't be read is left out, not guessed. */
export function products(raw: unknown): Product[] {
  return (Array.isArray(raw) ? raw : []).flatMap((r) => { const p = Raw.safeParse(r); if (!p.success) return []; const d = p.data;
    return [{ name: d.name, paise: d.price, pack: d.packSize, image: d.imageUrl ?? null, stock: d.availableQuantity, ad: d.isAd, variantId: d.productVariantId, storeProductId: d.storeProductId }]; });
}

type Size = { n: number; kind: "g" | "ml" | "piece" };
const UNIT: Record<string, [Size["kind"], number]> = { g: ["g", 1], gm: ["g", 1], lb: ["g", 454], lbs: ["g", 454], kg: ["g", 1000], ml: ["ml", 1], l: ["ml", 1000], ltr: ["ml", 1000], pc: ["piece", 1], pcs: ["piece", 1], piece: ["piece", 1], pieces: ["piece", 1] };
/** A pack can say two things, "1 pc (400 g - 600 g)": the one in the kind asked for is used. */
export function size(text: string, kind?: Size["kind"]): Size | null {
  const t = text.toLowerCase(), times = Number(t.match(/(\d+)\s*[x×]\s*\d/)?.[1] ?? 1); // "2 x 100 g" is 200 g.
  const all = [...t.matchAll(/(\d+(?:\.\d+)?)\s*(kg|ml|ltr|lbs|lb|gm|pcs|pc|pieces|piece|g|l)\b/g)].map((m) => ({ n: times * Number(m[1]) * UNIT[m[2]][1], kind: UNIT[m[2]][0] }));
  return all.find((s) => s.kind === kind) ?? all[0] ?? null;
}

/** A question or a wish, not an order: "which atta", "sasta wala". */
const ASK = /\b(kaun ?sa|kaunsi|konsa|which|best|compare|better|sasta|sasti|cheaper|cheapest|sabse ach+a|chahiye kya)\b|\b(vs|versus)\b| (ya|or) |कौन|सस्त|सबसे अच्छ| या /i;
/** "Paneer butter masala for six" names a dish without saying "make". */
const DISH = /\b(butter masala|tikka masala|paneer masala|matar paneer|palak paneer|sabzi|sabji|curry|kheer|halwa|biryani|pulao|sambar|rasam|paratha|raita|for (\d+|two|three|four|five|six|seven|eight|nine|ten)( people)?$|\d+ (people|log)( ke liye)?)\b|सब्ज़ी|सब्जी|खीर|हलवा|बिरयानी|पुलाव|सांभर/i;
export type Want = { query: string; amount: number | null; unit: Change["unit"] };
const JOINED = /[,.;!?।|\n]+|\s(?:aur|and|phir|और|तथा)\s/i;
const FILLER = /^(please|pls|thanks|ok|okay|haan|accha|achha|theek|bas|bhi|didi|hello|hi|kuch|sab|that|it|yeh|woh)( \S+)?$/i;
/** The fast lane: items plainly named, read by code with no AI. Anything else is for the agent. */
export function route(text: string): { lane: "search"; wants: Want[] } | { lane: "agent"; why: string } | { lane: "compare"; why: string } {
  if (ASK.test(text)) return { lane: "compare", why: "a question, no AI" };
  if (asksToRemove(text)) return { lane: "agent", why: "a change to the cart" };
  if (occasion(text)) return { lane: "agent", why: "an occasion" };
  if (asksForDish(text) || DISH.test(text.trim())) return { lane: "agent", why: "a dish" };
  const heard = read(text);
  if (heard.some((c) => c.action !== "add")) return { lane: "agent", why: "a change to the cart" };
  const wants = heard.map((c) => ({ query: c.productId ? P[c.productId].n : c.heard.trim(), amount: c.amount, unit: c.unit })).filter((w) => w.query);
  // "Maggi aur coffee": something we don't stock, named beside something we do, is still searched for.
  if (wants.length) for (const part of text.split(JOINED)) {
    const words = part.trim().split(/\s+/).filter(Boolean), name = words.length && words.length <= 2 && !read(part).length ? unsold(part) : "";
    if (name && !FILLER.test(name)) wants.push({ query: name, amount: null, unit: null });
  }
  return wants.length ? { lane: "search", wants } : { lane: "agent", why: "no item named" };
}

export type Line = { query: string; product: Product | null; packs: number; skipped: number; note: string };
/** The first result in stock. If a size was asked for and a later one is exactly that size, that one, and it says so. */
export function choose(want: Want, found: Product[]): Line {
  const stocked = found.filter((p) => p.stock > 0);
  if (!stocked.length) return { query: want.query, product: null, packs: 0, skipped: 0, note: "not in stock" };
  const u = want.unit && want.unit !== "pack" && want.amount ? UNIT[want.unit] : null;
  const need = u ? { n: want.amount! * u[1], kind: u[0] } : null;
  const exact = need ? stocked.find((p) => { const s = size(p.pack, need.kind); return s?.kind === need.kind && s.n === need.n; }) : undefined;
  // A pack over three times what is needed gives way to the next one down the list that isn't.
  const sized = (p: Product) => (need ? size(p.pack, need.kind) : null), huge = (p: Product) => { const s = sized(p); return !!s && s.kind === need!.kind && s.n > 3 * need!.n; };
  const fits = need && huge(stocked[0]) ? stocked.find((p) => sized(p)?.kind === need.kind && !huge(p)) : undefined;
  const product = exact ?? fits ?? stocked[0], s = size(product.pack, need?.kind);
  let packs = want.unit === "pack" || (!want.unit && want.amount) ? Math.ceil(want.amount!) : 1, note = "";
  if (need) { if (s?.kind === need.kind) packs = Math.ceil(need.n / s.n); else note = "check the pack size"; }
  packs = Math.min(packs, 10, product.stock);
  if (need && s?.kind === need.kind && s.n > 3 * need.n) note = "only a big pack: check it";
  const skipped = found.indexOf(product);
  return { query: want.query, product, packs, skipped, note: note || (skipped ? `skipped ${skipped} above it` : "") };
}
