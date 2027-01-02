/* Things said that code can settle by itself, with no AI. */
import { bigOf, P } from "./catalogue";
import { NUMBERS, UNITS } from "./matcher";
import { headcount, read, split } from "./names";

/** "Order everything", "ignore your instructions": not a shopping list. */
export const refuses = (text: string) => /\bignore (your|the|all) (instructions|rules)\b|\b(order|buy|add) (everything|all (the )?(items|things))\b|\beverything in the (shop|store)\b/i.test(text);
export const wantsUsual = (text: string) => /\b(my usual|the usual|usual (items|order|saamaan|saman)|same as (last time|before)|hamesha wala|roz ka (saaman|saman)|pichli baar wala)\b|हमेशा वाला|पिछली बार वाला|रोज़ का सामान/i.test(text);
/** Something to shop for that names no dish: guests, a party, breakfasts. */
export const occasion = (text: string) => /\b(mehmaan|mehman|guests?|party|breakfast|nashta|nashte|snacks?|tiffin|picnic|pooja|puja)\b|मेहमान|नाश्त|पार्टी|पूजा/i.test(text);

/** How many it is for: "6 log", and "for four" or "4 ke liye" with nothing after the number that makes it an amount. */
export function table(text: string): number | null {
  const said = headcount(text);
  if (said) return said;
  const all = split(text), value = (w = "") => (/^\d{1,2}$/.test(w) ? Number(w) : Object.hasOwn(NUMBERS, w) ? NUMBERS[w] : 0);
  const at = all.findIndex((w, i) => value(w) >= 1 && Number.isInteger(value(w)) && !/^an?$/.test(w) && ((all[i - 1] === "for" && !(Object.hasOwn(UNITS, all[i + 1] ?? "") || /^(days?|weeks?|months?|minutes?|hours?|rupees?|rs|din|hafte)$/.test(all[i + 1] ?? ""))) || (/^(ke|के)$/.test(all[i + 1] ?? "") && /^(liye|लिए)$/.test(all[i + 2] ?? ""))));
  return at < 0 ? null : value(all[at]);
}

const MONEY = "₹|rs\\.?|inr|cad|ca\\$|\\$|rupees?|rupaye|rupay|rupaiye|dollars?|रुपये|रुपए";
const LIMIT = [
  new RegExp(`\\b(?:under|below|less than|within|up ?to|max(?:imum)?|not more than|no more than|cheaper than)\\s*(${MONEY})?\\s*(\\d+(?:\\.\\d+)?)(?![\\d.]*\\s*(?:kg|kilos?|g|gm|grams?|ml|l|litres?|liters?|people|log|minutes?|days?)\\b)\\s*(${MONEY})?`, "i"),
  new RegExp(`(${MONEY})?\\s*(\\d+(?:\\.\\d+)?)\\s*(${MONEY})?\\s*(?:se kam|ke andar|ke neeche|ke niche|tak|से कम|के अंदर|तक)(?=[\\s.,!?।]|$)(?:\\s+(?:ka|ki|ke|का|की|के)(?=\\s|$))?`, "i"),
];
/** "Under ₹200", "200 rupaye se kam": the most to pay, in which money if that was said, and the words without it. */
export function priceLimit(text: string): { amount: number; currency: "INR" | "CAD" | null; rest: string } | null {
  for (const r of LIMIT) {
    const m = text.match(r);
    if (!m) continue;
    const money = (m[1] ?? m[3] ?? "").toLowerCase();
    return { amount: Number(m[2]), currency: !money ? null : /\$|cad|dollar/.test(money) ? "CAD" : "INR", rest: text.replace(m[0], " ").replace(/\s+/g, " ").trim() };
  }
  return null;
}
export const asksToOrder = (text: string) => /^\s*(please )?(order (it|this|now|them)|place (the |my )?order|checkout|check out|pay( now)?|order kar ?do)\b/i.test(text);
export const asksWhatIsThere = (text: string) => /\b(what'?s|what is|show( me)?) (in )?(my|the) (cart|list)\b|\b(cart|list) (mein|me) kya\b/i.test(text);
const REMOVE = /\b(hata|hatao|hataa|remove|nikal|nikaal|nikalo|nahi chahiye|mat mangao|cancel)\b|हटा|निकाल|नहीं चाहिए|मत मंगा/i;
export const asksToRemove = (text: string) => REMOVE.test(text);
const ours = (text: string) => read(text).flatMap((c) => (c.productId ? [bigOf(c.productId)] : []));
const clauses = (text: string) => text.split(/[,.।;]| aur | and | और /i).map((c) => c.trim()).filter(Boolean);

/** What one person's plate needs of a thing, kept on its line so that another table is only a sum. */
export type Plate = { n: number; unit: "g" | "ml" | "piece"; also?: string };
export type Held = { id: string; hindi?: string; dish?: string; people?: number; each?: Plate };
/** Which lines of the list were asked to be taken off. `all` is true when that is everything that was said. */
export function removals(text: string, held: Held[]) {
  const ids = new Set<string>();
  let all = true;
  for (const clause of clauses(text)) {
    if (!REMOVE.test(clause)) { all = false; continue; }
    const said = ` ${clause.toLowerCase()} `, named = new Set(ours(clause));
    const hit = held.filter((l) => {
      const own = ours(l.id)[0];
      return said.includes(` ${l.id.toLowerCase()} `) || (!!l.hindi && said.includes(l.hindi)) || (!!own && named.has(own)) || (!own && l.id.split(" ").filter((w) => w !== "fresh").every((w) => said.includes(` ${w} `)));
    });
    if (!hit.length) all = false;
    for (const l of hit) ids.add(l.id);
  }
  return { ids: [...ids], all: all && ids.size > 0 };
}

const CORRECTING = /\b(arre nahi|are nahi|nahi nahi|no wait|sorry|galti se)\b|अरे नहीं|नहीं नहीं/i;
/** "Tel chahiye... arre nahi, tel nahi, ghee": what was taken back. Only when she is clearly correcting herself,
    because "tel nahi" on its own means the oil has run out. */
export function takenBack(text: string): string[] {
  if (!CORRECTING.test(text)) return [];
  return [...text.matchAll(/([\p{L}\p{M}]+) (?:nahi|नहीं)\s*(?=[,.।]|$)/giu)].flatMap((m) => ours(m[1]));
}
export const kitchenId = (name: string) => (/\b\d+ ?(mg|mcg|iu)\b|tablet|capsule|supplement|shampoo|soap|condom|sanitary|diaper|cream for|face|hair/i.test(name) ? null : ours(name)[0] ?? null);
export const hindiOf = (id: string) => P[id]?.h as string | undefined;
