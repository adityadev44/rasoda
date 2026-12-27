/* Checks what the AI said it heard against each product's own names. It never trusts the AI's pick alone. */
import { P } from "./catalogue";
import type { Change } from "./changes";
import { NOT_A_NAME, OTHER, PUT, VERBS, match, plain } from "./matcher";
import { MORE } from "./products";

/** English names as a Hindi recogniser writes them. Only for this check: "बनाना" is also "to make". */
const HEARD_AS: Record<string, string[]> = {
  curd: ["कर्ड", "योगर्ट"], milk: ["मिल्क"], cashew: ["कैश्यू", "कैशू"], tomato: ["टोमेटो", "टमेटो"], onion: ["ओनियन", "अनियन"], potato: ["पोटैटो", "पटेटो"],
  banana: ["बनाना"], coriander: ["कोरिएंडर"], rice: ["राइस"], oil: ["ऑयल", "आयल"], tea: ["टी"], dish: ["डिशवॉश", "डिश वॉश"],
};
const split = (text: string) => plain(text).split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
const NAMES = Object.fromEntries(Object.keys(MORE).map((id) => [id, [...MORE[id].aliases, P[id].n, ...(HEARD_AS[id] ?? [])].map(split)]));

/** Letters to change to turn one word into the other. */
function apart(a: string, b: string) {
  const x = [...a], y = [...b];
  let row = y.map((_, j) => j + 1);
  x.forEach((c, i) => {
    let left = i + 1, corner = i;
    row = y.map((d, j) => { const now = Math.min(left + 1, row[j] + 1, corner + (c === d ? 0 : 1)); corner = row[j]; return (left = now); });
  });
  return row[y.length - 1];
}
/** Small slips only, and never in the first letter: "anda" is not "kanda", and "tea" is not "tel". */
function alike(a: string, b: string) {
  if (a === b) return true;
  const most = Math.max([...a].length, [...b].length);
  return most > 3 && a[0] === b[0] && apart(a, b) <= (most < 7 ? 1 : 2);
}
/** The words here that name the product. */
const found = (id: string, all: string[]) => all.flatMap((_, i) => NAMES[id].filter((name) => i + name.length <= all.length && name.every((w, j) => alike(all[i + j], w))).flatMap((name) => all.slice(i, i + name.length)));

/** Is this product really named, both in what the AI says it heard and in what was said? */
export function named(id: string, heard: string, text: string) {
  const words = split(heard), said = split(text);
  if (words.some((w) => OTHER.has(w)) || !found(id, words).length) return false;
  const names = found(id, said);
  if (!names.length) return false;
  // In "ande daal do", "daal" means put. The matcher knows which one it is.
  return id !== "dal" || names.some((w) => !PUT.has(w)) || match(text).some((c) => c.productId === "dal");
}

/** A pick whose words don't name the product becomes an item the store doesn't have. */
export const checkNames = (changes: Change[], text: string): Change[] => changes.map((c) => (c.productId && !named(c.productId, c.heard, text) ? { ...c, productId: null } : c));

/** Her own word for something the store doesn't have: "a dozen eggs please" is "eggs". Empty if no item is named. */
export function unsold(heard: string) {
  const words = heard.trim().split(/[\s,.!?।"“”]+/).filter(Boolean), flat = words.map(plain);
  const verb = flat.findIndex((_, i) => i > 0 && VERBS.some((v) => !v.before && v.words.every((w, j) => flat[i + j] === w)));
  const end = verb < 0 ? words.length : verb;
  return words.slice(0, end).filter((_, i) => !NOT_A_NAME(flat[i])).slice(0, 3).join(" ").toLowerCase();
}
