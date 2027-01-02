/* What code can do for a person without the AI: a made-up household's habits, one short question,
   ideas when no dish is named, and "make it spicier". */
import { NOT_A_NAME, plain } from "./matcher";
import { split } from "./names";

/** Made up, and said to be. Its past orders are brands this shop really lists. */
export const HOUSEHOLD = {
  name: "Made-up family of five",
  people: 5,
  past: [
    { item: /paneer/i, brand: "nanak" },
    { item: /atta|wheat flour/i, brand: "aashirvaad" },
    { item: /ghee/i, brand: "amul" },
    { item: /rice|chawal/i, brand: "daawat" },
    { item: /toor|moong|dal|besan/i, brand: "deep" },
    { item: /tea|chai/i, brand: "wagh bakri" },
  ],
  usual: ["atta", "toor dal", "basmati rice", "paneer", "ghee", "tea"],
};
/** Is this the brand the household buys, for the thing asked for? */
export const bought = (asked: string, product: { brand?: string; name: string }) =>
  HOUSEHOLD.past.some((p) => p.item.test(asked) && `${product.brand ?? ""} ${product.name}`.toLowerCase().includes(p.brand));

export type Ask = { question: string; options: { label: string; say: string }[] };

const MEALS: Record<string, string[]> = {
  protein: ["moong dal chilla", "paneer bhurji", "besan chilla"],
  breakfast: ["poha", "upma", "besan chilla"],
  lunch: ["rajma chawal", "dal tadka with jeera rice", "aloo gobi with roti"],
  dinner: ["paneer butter masala", "dal tadka with jeera rice", "chole"],
};
const VAGUE = new Set(("high protein rich healthy light quick easy simple good tasty suggest suggestion suggestions idea ideas recommend something some anything kuch batao bataiye what should can could cook make eat have " +
  "breakfast nashta nashte lunch dinner meal food khana snack ingredients saman samaan saaman samagri recipe banana banaye banayein chahiye " +
  "for of a an the me we us i to is it my our today tonight tomorrow aaj kal ke ka ki liye mein hum mujhe people persons person log logon " +
  "one two three four five six seven eight nine ten do teen chaar paanch chhe saat aath").split(" ").map(plain));
/** A meal with no dish named: three dishes to tap, and no AI. Null when a dish or anything else was said. */
export function ideas(text: string, people: number | null): (Ask & { meal: string }) | null {
  const meal = /\bdinner\b/i.test(text) ? "dinner" : /\blunch\b/i.test(text) ? "lunch" : /\b(breakfast|nashta|nashte)\b/i.test(text) ? "breakfast" : null;
  const protein = /\bprotein\b/i.test(text);
  // A bare "nashta chahiye" is an occasion to shop for. It takes a wish for ideas to ask which dish.
  if (!meal || (meal === "breakfast" && !protein && !/\b(suggest\w*|ideas?|recommend|batao|bataiye|what)\b/i.test(text))) return null;
  if (!split(text).every((w) => VAGUE.has(w) || NOT_A_NAME(w) || /^\d+$/.test(w))) return null;
  const n = people ?? 4;
  return { meal, question: `Which one for ${protein ? `a high-protein ${meal}` : meal}?`, options: MEALS[protein ? "protein" : meal].map((dish) => ({ label: dish[0].toUpperCase() + dish.slice(1), say: `I want to make ${dish} for ${n} people` })) };
}

const SPICE = /^(?:(?:actually|ab|arre|and|aur)[, ]+)?(?:(?:make|keep) (?:it|this|that) |isko |ise |thoda |thodi |a (?:bit|little) )*(spicier|more spicy|more spice|extra spicy|spicy|teekha|tikha|तीखा|less spicy|less spice|not (?:so |too )?spicy|mild|milder|sada|kam teekha|kam tikha|कम तीखा|सादा)(?: (?:kar do|karo|kar dijiye|banao|please|wala|कर दो))?[.!]?$/i;
/** "Make it spicier", "sada": the same dish, hotter or milder. Null when it says anything else. */
export function spice(text: string): "hot" | "mild" | null {
  const said = text.trim().match(SPICE)?.[1]?.toLowerCase();
  return said ? (/less|not|mild|sada|kam|कम|सादा/.test(said) ? "mild" : "hot") : null;
}
export const HOT = /chilli|mirch/i;
const SPICE_SAID = /\b(spicy|spicier|teekha|tikha|sada|mild)\b|तीखा|सादा/i;
/** One question, only after the list is there, and only what would change it. */
export function followUp(text: string, plan: { dish?: string; people?: number; items: { name: string; product: unknown }[] }, peopleKnown: boolean): Ask | undefined {
  if (!plan.dish || !plan.people || !plan.items.some((i) => i.product)) return;
  if (!peopleKnown) return { question: `This is for ${plan.people}. For how many?`, options: [2, 4, 6, 8].map((n) => ({ label: String(n), say: `make it for ${n}` })) };
  if (!SPICE_SAID.test(text) && plan.items.some((i) => HOT.test(i.name))) return { question: "Teekha or sada?", options: [{ label: "Teekha", say: "make it spicier" }, { label: "Sada", say: "make it less spicy" }] };
}
