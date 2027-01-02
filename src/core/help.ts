/* What code can do for a person without the AI: a made-up household's habits, one short question,
   ideas when no dish is named, and "make it spicier". */
import { table } from "./intent";
import { NOT_A_NAME, NUMBERS, PEOPLE, plain } from "./matcher";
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

const set = (s: string) => new Set(s.split(" ").map(plain));
const HOTTER = set("spicy spicier spice spices hotter teekha teekhi teekhe tikha tikhi teeka tika तीखा तीखी तीखे"), MILDER = set("mild milder sada saada sadha सादा");
/** Beside a word for hot, these turn it round: "less spicy", "zyada teekha nahi", "too spicy". */
const TURNS = set("less not no too dont kam kum nahi nahin mat कम नहीं मत");
const AROUND = set("make making keep cook scale it its this that same dish now actually for and also plus then but instead please can could you i we want need to be is are am a an the bit little more extra of with have there will us quantity quantities amount amounts adjust accordingly increase update change " +
  "be being were having friends well theyre theyll coming tonight today everyone family kids children husband wife my our gravy can could should would " +
  "aa rahe raha rahi aaj raat badh bachche bachchon bacche khayenge khana ghar mere hamare sab sabke " +
  "isko ise iska yeh ye ab abhi arre aur bhi phir lekin magar thoda thodi thode zara zyada jyada bahut banana banani banaana banane banao banaiye bana banake do de dena dijiye kar karo kardo karna karke hai hain ho hoga gaye gaya hue ke ki ka ko liye mein rakho rakhna chahiye wala wali badha badhao " +
  "इसको इसे इसका यह ये अब अभी अरे और भी फिर लेकिन थोड़ा थोड़ी ज़रा ज़्यादा ज्यादा बहुत बनाना बनानी बनाने बनाओ बना दो दे देना दीजिए कर करो करना है हैं हो होगा गए गया के की का को लिए में रखो चाहिए वाला वाली मात्रा बढ़ा बढ़ाओ आ रहे रहा आज रात बढ़ बच्चे बच्चों खाएंगे घर सब");
/** "Mirchi zyada" is about heat. "Mirchi" alone is a thing to buy. */
const CHILLI = set("mirch mirchi chilli chillies मिर्च मिर्ची"), MUCH = set("zyada jyada more extra less kam ज़्यादा ज्यादा कम");
const TIMES: Record<string, number> = { double: 2, twice: 2, dugna: 2, doguna: 2, half: 0.5, aadha: 0.5 };
/** "Do log aur", "two more people": on top of who was coming. */
const MORE_PEOPLE = /(?:^|\s)(\S+) (?:(?:log|logon|people|guests|mehmaan|लोग|मेहमान) (?:aur|more|extra|और)|(?:more|extra|aur|और) (?:log|logon|people|guests|mehmaan|लोग|मेहमान))(?=\s|$)/i;
export type Adjust = { people: number | null; heat: "hot" | "mild" | null; /** Added to how many it is for now. */ more?: number; /** Times how many it is for now. */ times?: number };
/** Words that only change the dish already there: for how many, how hot, or both at once. Null when anything else is said. */
export function adjust(text: string): Adjust | null {
  const all = split(text), count = (w: string) => (/^\d{1,2}$/.test(w) ? Number(w) : Object.hasOwn(NUMBERS, w) ? NUMBERS[w] : 0);
  const number = (w: string) => Number.isInteger(count(w)) && count(w) > 0;
  const chilli = all.some((w) => CHILLI.has(w)) && all.some((w) => MUCH.has(w)), times = all.map((w) => (Object.hasOwn(TIMES, w) ? TIMES[w] : 0)).find(Boolean);
  if (all.length > 24 || !all.every((w) => AROUND.has(w) || (chilli && CHILLI.has(w)) || Object.hasOwn(TIMES, w) || HOTTER.has(w) || MILDER.has(w) || TURNS.has(w) || PEOPLE.has(w) || number(w))) return null;
  // "Do", "ek" and "a" are numbers only beside "log". "Make it 6" has nothing else the 6 could be, but a bare "6" is not enough.
  const loose = all.length > 1 ? all.filter((w) => number(w) && !AROUND.has(w) && !/^(ek|one|एक)$/.test(w)) : [];
  const more = count(plain(text).match(MORE_PEOPLE)?.[1] ?? "");
  const people = more || times ? null : table(text) ?? (loose.length ? count(loose[loose.length - 1]) : null);
  const heat = all.some((w) => MILDER.has(w)) ? "mild" : chilli || all.some((w) => HOTTER.has(w)) ? (all.some((w) => TURNS.has(w)) ? "mild" : "hot") : null;
  return people || heat || more || times ? { people, heat, ...(more && { more }), ...(times && { times }) } : null;
}
/** The same, said along with something else: "make it for six and add milk". `rest` is the something else. */
export function adjusting(text: string): (Adjust & { rest: string }) | null {
  const whole = adjust(text);
  if (whole) return { ...whole, rest: "" };
  const parts = text.split(/[,.;!?।\n]+|\s(?:aur|and|phir|but|lekin|magar|और|लेकिन)\s/i).map((p) => p?.trim()).filter(Boolean), got = parts.map(adjust), some = got.filter((g) => g !== null);
  if (!some.length) return null;
  return { ...some.find((g) => g.more || g.times), people: some.find((g) => g.people)?.people ?? null, heat: some.find((g) => g.heat)?.heat ?? null, rest: parts.filter((_, i) => !got[i]).join(", ") };
}
/** "Make it creamier", "isko healthy kar do": about the dish that is there, so never the start of a new one. */
export const aboutIt = (text: string) => /\b(make|keep|cook|turn|do|change) (it|this|that)\b|\b(isko|ise|isme|ismein|isse)\b|इसे|इसको|इसमें/i.test(text);
export const HOT = /chilli|mirch/i;
const SPICE_SAID = /\b(spicy|spicier|teekha|tikha|sada|mild)\b|तीखा|सादा/i;
/** One question, only after the list is there, and only what would change it. */
export function followUp(text: string, plan: { dish?: string; people?: number; items: { name: string; product: unknown }[] }, peopleKnown: boolean): Ask | undefined {
  if (!plan.dish || !plan.people || !plan.items.some((i) => i.product)) return;
  if (!peopleKnown) return { question: `This is for ${plan.people}. For how many?`, options: [2, 4, 6, 8].map((n) => ({ label: String(n), say: `make it for ${n}` })) };
  if (!SPICE_SAID.test(text) && plan.items.some((i) => HOT.test(i.name))) return { question: "Teekha or sada?", options: [{ label: "Teekha", say: "make it spicier" }, { label: "Sada", say: "make it less spicy" }] };
}
