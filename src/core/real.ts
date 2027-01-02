/* A real platform's search results, and what our code may do with them: never re-order them. */
import { asksToRemove, occasion, priceLimit } from "./intent";
import { z } from "zod";
import { P } from "./catalogue";
import type { Change } from "./changes";
import { NOT_A_NAME, VERBS, plain } from "./matcher";
import { read, unsold } from "./names";
import { asksForDish } from "./recipe";

const Raw = z.object({ name: z.string(), price: z.number(), packSize: z.string().catch(""), imageUrl: z.string().nullish(), availableQuantity: z.number().catch(0), isAd: z.boolean().catch(false), productVariantId: z.string(), storeProductId: z.string() });
export type Product = { /** Set when the shop would not answer and an earlier answer was used. */ savedAt?: number; currency?: string; /** The maker, where the shop says. */ brand?: string; /** Set when the shop shelves it with things already made. */ shelf?: "biscuits" | "namkeens" | "ready" | "mix"; name: string; paise: number; pack: string; image: string | null; stock: number; ad: boolean; variantId: string; storeProductId: string };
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
export const DISH = /\b((bhindi|chole|chana|aloo|egg|anda|mushroom|kadai|baingan) masala|rajma chawal|chole bhature|dal (makhani|tadka|fry)|aloo gobi|butter masala|tikka masala|paneer masala|matar paneer|palak paneer|sabzi|sabji|curry|kheer|halwa|biryani|pulao|sambar|rasam|paratha|raita|for (\d+|two|three|four|five|six|seven|eight|nine|ten)( people)?$|\d+ (people|log)( ke liye)?)\b|सब्ज़ी|सब्जी|खीर|हलवा|बिरयानी|पुलाव|सांभर/i;
export type Want = { query: string; amount: number | null; unit: Change["unit"]; /** A brand or kind she said with it: "organic", "amul". */ extra?: string };
const JOINED = /[,.;!?।|\n]+|\s(?:aur|and|phir|और|तथा)\s/i;
const FILLER = /^(please|pls|thanks|ok|okay|haan|accha|achha|theek|bas|bhi|didi|hello|hi|kuch|sab|that|it|yeh|woh)( \S+)?$/i;
const ASIDE = new Set([...VERBS.flatMap((v) => v.words), ...("please pls mujhe humein hume hamein ghar ke ki ka liye show options option dikhao dikha chahiye chaiye lao lana le lena mangao mangwa manga do de dena dijiye bhej bhejo add kar karo daal dal bhi aur and the a an some of for me i we need want get buy send order put khatam ho gaya gayi hara hari grocery mein me se wala wali thoda thodi zara kuch abhi aaj kal half quarter aadha pav kilo kilos kg kgs gram grams gm g litre litres liter liters l ml packet packets pack packs pkt piece pieces pc dozen bottle box bag fresh taaza taza accha good nahi hai hain our my is are also from with to it that this ok okay haan ji bhaiya didi one two three ek teen char paanch sabse sirf bas aur bhi").split(" ")].map(plain));
const COUNTED = /\b(\d+|ek|do|teen|one|two|three)\s*(?:packets?|packs?|pkt|dabba|bottles?)\b/i;
const COUNT: Record<string, number> = { ek: 1, one: 1, do: 2, two: 2, teen: 3, three: 3 };
/** Gives each thing the words said beside it. Only Latin script: the shop's names are in English. */
function detailed(text: string, wants: Want[], heard: string[]) {
  const clauses = text.split(JOINED), known = new Set(heard.flatMap((h) => plain(h).split(/\s+/)));
  return wants.map((w, i) => {
    const at = clauses.findIndex((c) => ` ${plain(c)} `.includes(` ${plain(heard[i])} `));
    if (at < 0) return w;
    const clause = clauses[at], packs = w.amount === null ? clause.match(COUNTED)?.[1].toLowerCase() : undefined;
    const extra = plain(clause).split(/[^a-z0-9]+/).filter((x) => x && !known.has(x) && !ASIDE.has(x) && !NOT_A_NAME(x)).slice(0, 3).join(" ");
    // A number said about one thing is not borrowed by the thing before it.
    const none = !plain(clause).split(/\s+/).some(NOT_A_NAME);
    return { ...w, ...(none && { amount: null, unit: null }), ...(packs && { amount: COUNT[packs] ?? Number(packs), unit: "pack" as const }), ...(extra && { extra }) };
  });
}
/** The fast lane: items plainly named, read by code with no AI. Anything else is for the agent. */
export function route(text: string): { lane: "search"; wants: Want[] } | { lane: "agent"; why: string } | { lane: "compare"; why: string } {
  if (ASK.test(text)) return { lane: "compare", why: "a question, no AI" };
  // "Paneer under ₹200" is a choice between packs of one thing.
  const limit = priceLimit(text);
  if (limit) { const plainly = route(limit.rest); return plainly.lane === "search" && plainly.wants.length === 1 ? { lane: "compare", why: "one item with a price limit, no AI" } : plainly; }
  if (asksToRemove(text)) return { lane: "agent", why: "a change to the cart" };
  if (occasion(text)) return { lane: "agent", why: "an occasion" };
  if (asksForDish(text) || DISH.test(text.trim())) return { lane: "agent", why: "a dish" };
  const heard = read(text);
  if (heard.some((c) => c.action !== "add")) return { lane: "agent", why: "a change to the cart" };
  const named = heard.filter((c) => c.productId || c.heard.trim()), said = named.map((c) => c.heard.trim());
  const wants: Want[] = named.map((c) => ({ query: c.productId && !(/^(namkeen|biscuits)$/i.test(P[c.productId].n) && /^[a-z -]+$/i.test(c.heard.trim())) ? P[c.productId].n : c.heard.trim(), amount: c.amount, unit: c.unit }));
  // "Maggi aur coffee": something we don't stock, named beside something we do, is still searched for.
  if (wants.length) for (const part of text.split(JOINED)) {
    const words = part.trim().split(/\s+/).filter(Boolean), name = words.length && words.length <= 2 && !read(part).length ? unsold(part) : "";
    const maker = part.trim().match(/^([a-z]+(?: [a-z]+)?) (?:wala|wali|brand(?: ka| ki)?|ka|ki)$/i)?.[1];
    if (maker && wants.length) wants[wants.length - 1].extra = maker.toLowerCase();
    else if (name && !FILLER.test(name)) { wants.push({ query: name, amount: null, unit: null }); said.push(name); }
  }
  return wants.length ? { lane: "search", wants: detailed(text, wants, said) } : { lane: "agent", why: "no item named" };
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
  const fits = need && huge(stocked[0]) ? stocked.find((p) => sized(p)?.kind === need.kind && !huge(p))
    // All of them too big: the smallest, or four people get a bigger bag than six.
    ?? stocked.filter((p) => sized(p)?.kind === need.kind).reduce((a, b) => (sized(b)!.n < sized(a)!.n ? b : a)) : undefined;
  const count = (p: Product) => { const s = sized(p); return s && s.kind === need!.kind ? Math.ceil(need!.n / s.n) : Infinity; };
  let product = exact ?? fits ?? stocked[0];
  if (need && sized(product)?.kind === need.kind && count(product) > 10) product = stocked.find((p) => count(p) <= 10) ?? product;
  const s = size(product.pack, need?.kind);
  let packs = want.unit === "pack" || (!want.unit && want.amount) ? Math.ceil(want.amount!) : 1, note = "";
  if (need) { if (s?.kind === need.kind) packs = Math.ceil(need.n / s.n); else note = "check the pack size"; }
  if (Math.min(10, product.stock) < packs && need) note = "less than you asked for: check it";
  packs = Math.min(packs, 10, product.stock);
  if (need && s?.kind === need.kind && s.n > 3 * need.n) note = "only a big pack: check it";
  const skipped = found.indexOf(product);
  return { query: want.query, product, packs, skipped, note: note || (skipped ? `skipped ${skipped} above it` : "") };
}
