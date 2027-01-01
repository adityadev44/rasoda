/* Things said that code can settle by itself, with no AI. */
import { bigOf, P } from "./catalogue";
import { read } from "./names";

/** "Order everything", "ignore your instructions": not a shopping list. */
export const refuses = (text: string) => /\bignore (your|the|all) (instructions|rules)\b|\b(order|buy|add) (everything|all (the )?(items|things))\b|\beverything in the (shop|store)\b/i.test(text);
export const wantsUsual = (text: string) => /\b(my usual|the usual|usual (items|order|saamaan|saman)|same as (last time|before)|hamesha wala|roz ka (saaman|saman)|pichli baar wala)\b|हमेशा वाला|पिछली बार वाला|रोज़ का सामान/i.test(text);
/** Something to shop for that names no dish: guests, a party, breakfasts. */
export const occasion = (text: string) => /\b(mehmaan|mehman|guests?|party|breakfast|nashta|nashte|snacks?|tiffin|picnic|pooja|puja)\b|मेहमान|नाश्त|पार्टी|पूजा/i.test(text);

const REMOVE = /\b(hata|hatao|hataa|remove|nikal|nikaal|nikalo|nahi chahiye|mat mangao|cancel)\b|हटा|निकाल|नहीं चाहिए|मत मंगा/i;
export const asksToRemove = (text: string) => REMOVE.test(text);
const ours = (text: string) => read(text).flatMap((c) => (c.productId ? [bigOf(c.productId)] : []));
const clauses = (text: string) => text.split(/[,.।;]| aur | and | और /i).map((c) => c.trim()).filter(Boolean);

export type Held = { id: string; hindi?: string };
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
