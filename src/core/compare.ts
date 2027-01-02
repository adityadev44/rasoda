/* "Which atta should I buy": the platform's results in its own order, with the sums done by code.
   No AI, and no verdict on quality: nothing here knows it. */
import { right } from "./agent";
import { P } from "./catalogue";
import { read } from "./names";
import { MORE } from "./products";
import { size, type Product } from "./real";

export const SHOWN = 5, SIDES = 3;
/** The words of a question that don't name the thing. */
const FILLER = new Set(("show dikhao dikha dikhaiye batao bataiye which kaunsa kaun sa kaunsi konsa best better compare sasta sasti cheaper cheapest accha achha acha good lena loon lun lu le chahiye chaiye hai hain should i we buy get me mujhe do the a an is are of for in mein me ka ke ki kya one wala wali please brand kind sabse " +
  "कौन कौनसा कौनसी सा सी सबसे सस्ता सस्ती अच्छा अच्छी लेना लूँ लूं चाहिए है हैं का के की में मुझे").split(" "));

/** The shop's word for something in our own catalogue: "atta", not "wheat flour". */
const word = (id: string) => (id === "dal" ? P[id].n.toLowerCase() : MORE[id].aliases[0]);
/** Brand names the shop only knows in English letters. */
const BRANDS: [RegExp, string][] = [[/अमूल/g, "amul"], [/मदर डेयरी/g, "mother dairy"], [/आशीर्वाद/g, "aashirvaad"], [/फ[ॉो]र्च्यून/g, "fortune"], [/टाटा/g, "tata"]];
const ROMAN: [RegExp, string][] = [[/\bchawal\b/g, "rice"], [/\bdoodh\b/g, "milk"], [/\b(chini|cheeni)\b/g, "sugar"], [/\bnamak\b/g, "salt"], [/\b\d+(\.\d+)? ?(kilo|kg|grams?|gm|g|litres?|liters?|l|ml)?\b/g, " "]];
/** What is being compared: one thing, or the two named either side of "vs". */
export function subjects(text: string): string[] {
  const sides = [...BRANDS, ...ROMAN].reduce((t, [r, brand]) => t.replace(r, brand), text.toLowerCase()).split(/\s+(?:vs\.?|versus|or|ya|या)\s+|(?<=compare .+)\s+(?:and|aur)\s+/).slice(0, 2).flatMap((part) => {
    const left = part.split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w && !FILLER.has(w)).join(" ");
    const got = read(left)[0], id = got?.productId;
    // Hindi script is turned into the store's own word for the thing, when it has one.
    return left ? [{ asked: id && /[^\x00-\x7f]/.test(left) ? `${left.replace(/[^a-z ]+/g, " ").trim()} ${word(id)}`.trim() : left, id }] : [];
  });
  // "Amul vs Mother Dairy paneer" means Amul paneer: a brand named alone takes the other side's item.
  return sides.map((s, i) => {
    const other = sides[1 - i], item = other?.id ? word(other.id) : "";
    return !s.id && item && other.asked !== item ? `${s.asked} ${item}` : s.asked;
  });
}

/** Paise for a kilo, a litre or a piece. Null when the pack doesn't say its size. */
export function unitPrice(p: Product): { paise: number; per: "kg" | "L" | "piece" } | null {
  const s = size(p.pack);
  if (!s || !(s.n > 0)) return null;
  return s.kind === "piece" ? { paise: Math.round(p.paise / s.n), per: "piece" } : { paise: Math.round((p.paise * 1000) / s.n), per: s.kind === "g" ? "kg" : "L" };
}

export type Row = { product: Product; asked: string; note: string };
export function compare(asked: string[], found: Product[][]): Row[] {
  const seen = new Set<string>();
  const rows = asked.flatMap((name, i) => right(name, found[i] ?? []).filter((p) => p.stock > 0 && !seen.has(p.variantId) && !!seen.add(p.variantId))
    .slice(0, asked.length > 1 ? SIDES : SHOWN).map((product) => ({ product, asked: name })));
  const priced = rows.map((r) => unitPrice(r.product));
  // Only like is compared with like: rupees a kilo say nothing about rupees a piece.
  const per = priced.find(Boolean)?.per, alike = priced.filter((u) => u?.per === per).map((u) => u!.paise);
  const best = alike.length > 1 ? Math.min(...alike) : null, lowest = rows.length > 1 ? Math.min(...rows.map((r) => r.product.paise)) : null;
  return rows.map((r, i) => {
    const u = priced[i], first = rows.findIndex((x) => x.asked === r.asked) === i;
    const note = [first ? "the shop's first" : "", u && u.per === per && u.paise === best ? `cheapest per ${per}` : "", r.product.paise === lowest ? "lowest price" : "",
      u ? `${r.product.currency && r.product.currency !== "INR" ? `${r.product.currency} ${(u.paise / 100).toFixed(2)}` : `₹${Math.round(u.paise / 100)}`} per ${u.per}` : "pack size not clear"].filter(Boolean).join(" · ");
    return { ...r, note };
  });
}
