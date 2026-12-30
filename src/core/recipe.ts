/* "Lauki ki sabzi banani hai, 4 roti": the AI knows what goes into a dish. Code decides what to buy for it. */
import { z } from "zod";
import { P, bigOf } from "./catalogue";
import type { Change } from "./changes";
import { NOT_A_NAME, plain } from "./matcher";
import { packing, sells, split } from "./names";
import { MORE, known, most } from "./products";
import { NON_VEG, SMALLER } from "./shelf";

/** Is she talking about cooking something? Only then is the AI asked for a recipe. */
const COOKING = [
  /(?:^|\s)(?:banana|banaana|banani|banaani|banane)\s+(?:hai|hain|he|h|hoga|hogi|ke|ka|ki)(?=$|[\s.,!?])/i,
  /(?:^|\s)(?:bana rah[aie]|banaung[ai]|banaun|banayeng[aei]|banaeng[aei]|banayeg[ai]|pakana|pakaana|pakani|pakaani|paka rah[aie]|recipe|ingredients?|samagri|cook|cooking|prepare)(?=$|[\s.,!?])/i,
  /(?:to|i'?m|we'?re|am|are|let'?s|gonna)\s+(?:make|making)\s/i,
  /ke liye (?:kya|kiya)|(?:ka|ke|ki) (?:saara |sara |pura |poora )?(?:saman|samaan|saaman)/i,
  /बनान[ाीे]|बना रह|बनाऊ|बनाएँ?ग|बनायें?ग|पकान[ाीे]|पका रह|रेसिपी|सामग्री|के लिए क्या|का (?:सारा |पूरा )?सामान/,
  /बनवा?य|करायच|બનાવ|রান্না|বানা|ਬਣਾ|செய்ய|சமை|చేయా|వండ|ಮಾಡಬೇಕ|ಅಡುಗೆ/,
];
export const asksForDish = (text: string) => COOKING.some((r) => r.test(text));

/** Words that say she wants to cook, but not what: a taste, a meal, "something". And the small words around them. */
const NO_DISH = new Set(("teekha tikha teekhi tikhi teeka tika meetha mitha meethi mithi namkeen chatpata chatpati spicy sweet tasty healthy halka halki garam thanda accha acha achha naya kuch kuchh something some food khana khaana nashta naashta sabzi sabji lunch dinner breakfast " +
  "तीखा तीखी मीठा मीठी नमकीन चटपटा चटपटी हल्का हल्की गरम ठंडा अच्छा नया कुछ खाना नाश्ता सब्ज़ी सब्जी " +
  "banana banaana banani banaani banane banao bana banaungi banaunga rahi raha rahe hoon hun hai hain he h hoga hogi karna chahiye make making cook cooking prepare want to i we am are is lets gonna " +
  "बनाना बनानी बनाने बनाओ बना बनाऊंगी रही रहा हूं हूँ है हैं होगा होगी करना चाहिए " +
  "aaj kal raat dopahar subah shaam ko mein me mai ke ka ki liye hum humein mujhe main ne aur bhi to toh wala wali sa si thoda thodi bahut zyada for today tonight tomorrow " +
  "आज कल रात दोपहर सुबह शाम को में के का की लिए हम हमें मुझे मैं ने और भी तो वाला वाली सा सी थोड़ा थोड़ी बहुत").split(" ").map(plain));
/** "Teekha banana hai": there is nothing to buy until she names the dish. */
export const noDish = (text: string) => asksForDish(text) && split(text).every((w) => NO_DISH.has(w) || NOT_A_NAME(w));

const NOT_FOOD = new Set(["dish", "soap", "detergent", "toothpaste", "shampoo", "phenyl", "matches"]);
export const FOOD = Object.keys(P).filter((id) => !NOT_FOOD.has(id) && bigOf(id) === id);

export const Recipe = z.object({ dishes: z.array(z.object({
  name: z.string().max(60), count: z.number().nullable().catch(null), of: z.enum(["people", "pieces"]).nullable().catch(null),
  items: z.array(z.object({ productId: z.string(), amount: z.number().catch(0), unit: z.enum(["g", "ml", "piece"]).catch("g"), main: z.boolean().catch(false) })).max(30),
  /** Its main ingredient, if the store doesn't have it: "crab" for crab curry. */
  lacks: z.string().max(40).nullable().catch(null),
})).max(4) });
export type Recipe = z.infer<typeof Recipe>;

/** Used by the spoon, and already in most kitchens. */
const BASICS = new Set("salt sugar oil mustardoil ghee turmeric redchilli dhaniapowder cumin mustardseeds garammasala pepper cardamom cloves cinnamon ajwain".split(" "));
/** A pack this dear is not bought for a few spoons of it. */
const DEAR = 100, LITTLE = 0.2, SOME = 0.5;
/** The most one person's plate uses, in grams, ml or pieces. The AI sometimes gives the amount for everyone, and that must never be multiplied again. */
const MOST: Record<string, number> = Object.fromEntries(([
  [1.5, "turmeric redchilli dhaniapowder cumin mustardseeds garammasala curryleaves"], [0.4, "pepper cardamom cloves cinnamon ajwain"], [4, "ginger garlic chilli salt"], [6, "coriander"], [10, "mint cashew almond raisin peanut makhana"],
  [12, "butter ghee oil mustardoil"], [30, "sugar jaggery"], [50, "besan suji sevai"], [60, "onion dal moong chanadal masoor urad rajma chole poha sabudana peas"], [80, "tomato rice noodles curd capsicum"], [100, "paneer atta maida pasta mushroom carrot beans"],
  [150, "potato"], [200, "milk"], [0.25, "lauki cabbage cauliflower lemon coconut"], [1, "corn banana apple"], [2, "egg"], [180, "chicken mutton fish"], [120, "prawns"],
] as [number, string][]).flatMap(([n, ids]) => ids.split(" ").map((id) => [id, n])));
const mostFor = (id: string, piece: boolean) => (MOST[id] ?? 200) / (piece ? 2 : 1);
/** How people say the things a dish may still need, for the words the mic suggests. */
export const SPOKEN_AS: Record<string, string> = { oil: "tel", mustardoil: "sarson ka tel", salt: "namak", sugar: "cheeni", turmeric: "haldi", redchilli: "lal mirch", dhaniapowder: "dhaniya powder", cumin: "jeera", mustardseeds: "rai", garammasala: "garam masala", pepper: "kali mirch", cardamom: "elaichi", cloves: "laung", cinnamon: "dalchini", ajwain: "ajwain", ghee: "ghee", cashew: "kaju", almond: "badam", raisin: "kishmish" };
/** What a dish still needs when its main ingredient isn't sold. The AI likes to put a vegetable in the chicken's place. */
const GRAVY = new Set("onion tomato ginger garlic chilli coriander curd curryleaves coconut lemon mint".split(" "));
/** "paneer butter masala, 6 people", "4 roti". Letters and spaces only, because the AI wrote it. */
function label(d: Recipe["dishes"][number]) {
  const name = d.name.replace(/[^\p{L}\p{M} ]/gu, "").replace(/\s+/g, " ").trim().slice(0, 32), n = d.count && d.count > 0 && d.count <= 100 ? Math.round(d.count) : 0;
  return !n || !d.of ? name : d.of === "people" ? `${name}, ${n} ${n === 1 ? "person" : "people"}` : `${n} ${name}`;
}

/** The AI gives what one person, or one roti, needs. Everything after that is a sum. `people` is the number she said. Whole packs to buy, things to check at home, and what the store doesn't have. */
export function shopping(recipe: Recipe, people: number | null = null, home: string[] = [], text = ""): Change[] {
  // Meat, fish and eggs only when she named them, or the dish does.
  const spoken = ` ${split(`${text} ${recipe.dishes.map((d) => d.name).join(" ")}`).join(" ")} `, named = (id: string) => MORE[id].aliases.some((a) => spoken.includes(` ${split(a).join(" ")} `)), meant = (id: string) => !NON_VEG.has(id) || named(id) || (id === "egg" && /om+[ae]?let+|ऑमलेट|आमलेट|bhurji/i.test(spoken) && !/paneer|पनीर/.test(spoken));
  const need = new Map<string, { part: number; main: boolean; dishes: string[] }>(), missing = new Set<string>();
  for (const dish of recipe.dishes) {
    const d = people && dish.of !== "pieces" ? { ...dish, count: people, of: "people" as const } : // She said no number of people, so a "1" is the AI repeating "for one person".
      { ...dish, count: dish.count && dish.count > (dish.of === "pieces" ? 0 : 1) ? dish.count : 4, of: dish.of ?? ("people" as const) };
    const name = label(d), times = Math.min(d.count!, 50)
    if (!name) continue;
    const word = (d.lacks ?? "").replace(/[^\p{L}\p{M} ]/gu, " ").replace(/\s+/g, " ").trim().toLowerCase();
    // Only believed if the dish is named after it, because the AI likes to invent these.
    const lacks = word && !sells(word) && d.name.toLowerCase().includes(word) ? word : "";
    if (lacks) missing.add(lacks);
    const seen = new Set<string>(); // The AI sometimes names one thing twice in a dish. The first real amount counts.
    const extra = (id: string) => known(id) && !named(id) && ((id === "chole" && d.items.some((i) => i.productId === "dal")) || (id === "rice" && /^(sambar|rasam|dal( tadka| fry)?)$/.test(name.split(",")[0].toLowerCase())));
    for (const item of d.items) {
      const id = item.productId;
      if (extra(id)) continue; // The AI sometimes puts chickpeas or rice in a sambar.
      if (!known(id) || !meant(id) || home.includes(id) || NOT_FOOD.has(id) || !(item.amount > 0) || seen.has(id) || (lacks && !GRAVY.has(id) && !BASICS.has(id))) continue;
      seen.add(id);
      const whole = P[id].ut === "pieces" || P[id].ut === "piece";
      // How much of one pack is used. A measure that doesn't fit the pack, such as 4 pieces of onion, is one pack.
      const packs = whole === (item.unit === "piece") ? (Math.min(item.amount, mostFor(id, d.of === "pieces")) * times) / (P[id].u * (P[id].ut === "kg" || P[id].ut === "L" ? 1000 : 1)) : 1;
      const had = need.get(id) ?? { part: 0, main: false, dishes: [] };
      need.set(id, { part: had.part + packs, main: had.main || item.main, dishes: had.dishes.includes(name) ? had.dishes : [...had.dishes, name] });
    }
  }
  const bought = [...need].flatMap(([productId, n]): Change[] => {
    const check = BASICS.has(productId) ? n.part <= LITTLE : !n.main && P[productId].pr >= DEAR && n.part <= SOME;
    const dish = n.dishes.join(" and ").slice(0, 80);
    if (SMALLER[productId]) return packing(productId, n.part * P[productId].u * (/^[gm]/.test(P[productId].ut) ? 1 : 1000)).map((x) => ({ action: "add", productId: x.id, heard: "", amount: Math.min(most(x.id), x.packs), unit: "pack", people: null, dish }));
    return [{ action: "add", productId, heard: "", amount: Math.min(most(productId), Math.max(1, Math.ceil(+n.part.toFixed(3)))), unit: "pack", people: null, dish, ...(check ? { check: true } : {}) }];
  });
  return [...bought.filter((c) => !c.check), ...bought.filter((c) => c.check), ...[...missing].slice(0, 3).map((heard): Change => ({ action: "add", productId: null, heard, amount: null, unit: null, people: null }))];
}

/** The dish, and anything else she asked for in the same breath: "lauki ki sabzi banani hai, aur doodh khatam". */
export function withDish(plain: Change[], dish: Change[], home: string[] = [], cart: { productId: string }[] = []): Change[] {
  // Any pack of it in the cart, of either size, is enough: a dish uses less than a pack of these.
  const other = (id: string) => (bigOf(id) === id ? SMALLER[id] : bigOf(id)), have = (id: string) => cart.some((l) => l.productId === other(id)) && !cart.some((l) => l.productId === id);
  return dish.length ? [...dish.filter((c) => !c.productId || !other(c.productId) || !have(c.productId)), ...plain.filter((c) => c.productId && !home.includes(c.productId) && !dish.some((d) => d.productId && bigOf(d.productId) === bigOf(c.productId!)))] : plain;
}
