/* The dish agent. The AI is asked one thing: what the dish needs. It never sees a price, a stock
   count or a platform's reply. Code searches, keeps the platform's order, does the sums and says what it did. */
import { z } from "zod";
import { P } from "./catalogue";
import type { Ask } from "./help";
import { occasion, table, type Plate } from "./intent";
import { read } from "./names";
import { choose, type Product, size } from "./real";

export const LIMITS = { items: 18, searches: 2, words: 300, people: 30, perPerson: { g: 200, ml: 250, piece: 3 } };
/** All the AI may say. Amounts are for one person; code does the multiplying. */
export const Needs = z.object({
  dish: z.string().max(60), people: z.number().nullable().catch(null),
  items: z.array(z.object({ name: z.string().max(40), amount: z.number().catch(0), unit: z.enum(["g", "ml", "piece"]).catch("g"), hindi: z.string().max(30).optional().catch(undefined), also: z.string().max(40).optional().catch(undefined) })).max(30),
});
export type Needs = z.infer<typeof Needs>;
/** For words that name nothing to shop for: a joke, a sum, a question about something else. */
export const ONLY_GROCERY = 'I only help with grocery shopping. Try "paneer butter masala for four". Nothing was added.';
/** A question about the world, not the kitchen: "who is", "when did". Code turns it away before the AI can make a list of it. */
const WORLD = /^\s*(?:please |can you |tell me |batao )?(?:who|whom|whose|when|where|why|kaun hai|kab|kahan|kyun|kyon)(?:'s| is| was| are| were| did| does| do| will| won| wrote| made| invented)?\b(?!.*\b(?:buy|get|order|cook|kharid\w*|milega|milegi|milta)\b)|^\s*(?:tell|sing|write) (?:me )?(?:a|an) (?:joke|poem|story|song|essay)\b[^,;]*$/i;
/** The AI's stand-by answer, tea for guests, when nobody spoke of guests, tea or anyone coming. */
const madeUpGuests = (dish: string, text: string) => /\bguests?\b/i.test(dish) && !occasion(text) && !/chai|\btea\b|चाय|coming|visit|\baa(?:ne|yenge|ye| rahe)\b|आ रहे|आने|आएंगे|\b(?:log|people|friends|dost|family)\b|लोग/i.test(text);
export type Step = { name: string; ms: number; detail: string; by?: "AI" | "Shop search" | "Code rule" };
/** What the shop itself returned for one line, in its order. Shown so the handoff can be seen, and to swap. */
export type Ranked = { product: Product; why: "picked" | "not what was asked" | "out of stock" | "" };
export type Item = { id: string; name: string; dish: string; product: Product | null; packs: number; note: string; /** For the cook's screen. */ hindi?: string; shop?: Ranked[]; each?: Plate };
export type Plan = { items: Item[]; atHome: string[]; steps: Step[]; paise: number; dish?: string; people?: number; stopped?: string; compare?: string[]; /** Something to say beside the answer. */ notice?: string; /** Limits that changed the answer. */ rules?: string[]; /** AI cost, in paise. */ cost?: number; /** One short question, with answers to tap. */ ask?: Ask };
export type Tools = {
  needs: (text: string) => Promise<(Needs & { costPaise?: number }) | null>;
  /** One search for all the items at once: a list of results for each query, in the platform's order. */
  search: (queries: string[]) => Promise<Product[][]>;
  /** Told what will be shopped for as soon as it is known, before the search. */
  listed?: (names: string[]) => void;
  /** What this household buys. It comes first, and the rest keeps the shop's order. */
  prefer?: (asked: string, product: Product) => boolean;
  /** How many this household is, when nobody says. */
  people?: number;
};

/** Two names for one thing, so that what she says finds what the shop calls it. */
const SAME: Record<string, string> = { aashirvaad: "aashirvad", dahi: "curd", yogurt: "curd", yoghurt: "curd", chawal: "rice", dhaniya: "coriander", nimbu: "lemon", pyaaz: "onion", haldi: "turmeric" };
const words = (s: string) => s.toLowerCase().replace(/\b(wheat|chapathi|chapati)( \/ chapathi)? flour\b/g, "atta").replace(/\bgram flour\b/g, "besan").split(/[^a-z0-9]+/).filter(Boolean)
  .map((w) => { const one = w.replace(/oo/g, "u").replace(/(es|s)$/, ""); return SAME[one] ?? SAME[w] ?? one; });
/** Words that describe the thing but don't name it. */
const GENERIC = new Set(words("fresh powder whole leaves nuts green red paste"));
/** Is this result the thing asked for? "Fresh cream" must not become a tomato chutney because both say fresh. */
export function ranked(all: Product[], picked: Product | null, right: (p: Product) => boolean): Ranked[] {
  const shown = all.slice(0, 6);
  if (picked && !shown.includes(picked)) shown.push(picked);
  return shown.map((p) => ({ product: p, why: p === picked ? "picked" : p.stock <= 0 ? "out of stock" : right(p) ? "" : "not what was asked" }));
}
/** A different thing that only borrows the name: atta noodles are not atta, butter chicken masala is not butter. */
const BORROWED = /\b(noodle|biscuit|cookie|sauce|pickle|chip|soup|masala|paratha|chicken|mutton|condensed|coconut|flavou?red|murukk?u|mixture|sev|cake|candy|peanut|paste|juice|oil|mix|tea|crumb|plant|cube|vada|vadai|bara|chaat|raita|lassi|burfi|barfi|peda|ladoo|laddu|chikki|flakes|jowar|juwar|bajra|ragi|makki|multigrain|chilli|chillie|nutricrunch|makhana)(s|es)?\b/gi;
/** Makers whose name alone is how people ask, where the shop doesn't always say who made a thing. */
const MAKERS = /^(maggi|kurkure|haldirams?|mtr)$/i;
export function isThe(asked: string, product: string, brand = "") {
  const own = ` ${words(asked).join(" ")} `;
  // Asked for by the maker's name alone, "maggi", whatever they make is it.
  const byMaker = MAKERS.test(asked.trim()) || (!!brand && words(asked).every((w) => words(brand).includes(w)));
  if (!byMaker && [...product.matchAll(BORROWED)].some((m) => !own.includes(` ${words(m[1])[0]} `))) return false;
  const said = ` ${words(product).join(" ")} `, all = words(asked), key = all.filter((w) => !GENERIC.has(w));
  return all.length > 0 && (key.length ? key : all).every((w) => said.includes(` ${w} `));
}

/** What someone says when they do want something from a shelf of things already made. */
const SHELVES = { biscuits: /\b(biscuit|cookie|rusk|toast|khari|cracker|snack)s?\b/i, namkeens: /\b(namkeen|mixture|sev|bhujia|murukk?u|chivda|chakri|khakhra|wafer|farsan|papad|fryum|makhana|chip|snack)s?\b/i, ready: /\b(ready|meal|puff|thepla|paratha|samosa|roti|naan|idli|dosa|tikki|frozen|snack)s?\b/i };
/** The results that are the thing asked for. A biscuit named after butter is not butter: the shop's shelf says so.
    For a dish, nothing off a shelf of made things counts unless one was asked for. For a thing asked for by name, which
    may be a brand of biscuit, it counts only when nothing else does. */
export function right(asked: string, found: Product[], dish = false) {
  const biscuit = /\bbiscuits?\b/i.test(asked);
  // "Parle-G" does not say biscuit: its shelf does.
  const all = found.filter((p) => isThe(asked, biscuit && p.shelf === "biscuits" ? `${p.name} biscuit` : p.name, p.brand));
  // Meat asked for as meat is never a packet or a ready meal with the word on it.
  const meat = MEAT.test(asked) && !/\b(masala|mix|cube|puff|cutlet)s?\b/i.test(asked);
  const plain = all.filter((p) => !p.shelf || (!meat && (p.shelf === "mix" || SHELVES[p.shelf].test(asked))));
  // Only a brand of biscuit or namkeen is ever asked for without saying what it is. A ready meal never is.
  return dish || meat || plain.length ? plain : all.filter((p) => p.shelf !== "ready");
}

/** Bought rarely and used by the spoon. Code decides this, not the AI. */
const STAPLE = /\b(salt|sugar|oil|ghee|turmeric|haldi|cumin|jeera|mustard seed|garam masala|pepper|cardamom|elaichi|clove|cinnamon|ajwain|hing|asafoetida|saffron)s?\b|\b(chilli|coriander|cumin|dhaniya|mirch) powder\b/;
/** What one person's plate takes of the things the AI most often overdoes, in grams or ml. */
const PLATE: [RegExp, number][] = [[/\bpaneer\b/, 100], [/cashew|kaju|almond|badam|raisin|kishmish/, 10], [/\bcream\b/, 30], [/\b(butter|ghee)\b/, 15], [/ginger|garlic|coriander lea|chilli/, 6], [/\bonion/, 60], [/tomato/, 80]];
const most = (name: string, unit: "g" | "ml" | "piece") => (unit === "piece" ? LIMITS.perPerson.piece : (PLATE.find(([r]) => r.test(name))?.[1] ?? LIMITS.perPerson[unit]));
const MEAT = /\b(egg|chicken|mutton|fish|prawn|meat|keema)/i;
/** The same, as people say them. */
const SAID_MEAT = /\b(egg|anda|ande|chicken|murgh|mutton|gosht|fish|machli|machhli|prawn|jhinga|meat|keema|omelette?)|अंड|चिकन|मुर्ग|मटन|मछली|झींगा|कीमा|ऑमलेट|आमलेट/i;
/** The AI's list, made safe: plain names, once each, no more than a plate can hold, no meat nobody named. */
export function checked(n: Needs, text: string) {
  const seen = new Map<string, number>(), again = new Map<string, number>();
  // "Cashew" for the gravy and "raw cashew" for the top are one thing to buy: once, with both amounts.
  const thing = (name: string) => words(name).filter((w) => !/^(raw|fresh|whole|chopped|sliced|extra)$/.test(w)).join(" ") || name;
  return n.items.flatMap((i) => {
    let name = i.name.replace(/[^a-z ]/gi, " ").replace(/\s+/g, " ").trim().toLowerCase().slice(0, 30);
    // Water comes from the tap.
    if (!name || /^((hot|warm|cold|drinking) )?water$/.test(name) || !(i.amount > 0) || (MEAT.test(name) && !SAID_MEAT.test(`${text} ${n.dish}`))) return [];
    const key = `${thing(name)} ${i.unit}`;
    if (seen.has(thing(name))) { if (seen.get(key)) again.set(key, (again.get(key) ?? 0) + i.amount); return []; }
    seen.set(thing(name), 1).set(key, 1);
    // Shown to the cook, so only Hindi letters get through.
    const hindi = /^[\u0900-\u097F ]+$/.test(i.hindi?.trim() ?? "") ? i.hindi!.trim() : undefined;
    // In a dish, turmeric is the powder: the shop lists the fresh root first.
    if (name.toLowerCase() === "turmeric") name = "turmeric powder";
    return [{ ...i, name, hindi, staple: STAPLE.test(name), key }];
  }).map(({ key, ...i }) => ({ ...i, amount: Math.min(i.amount + (again.get(key) ?? 0), most(i.name, i.unit)) })).slice(0, LIMITS.items);
}

export async function cook(text: string, tools: Tools, now: () => number = () => performance.now()): Promise<Plan> {
  const plan: Plan = { items: [], atHome: [], steps: [], paise: 0 };
  const step = async <T>(by: Step["by"], name: string, job: () => Promise<T>, detail: (got: T) => string) => {
    const t = now(), got = await job();
    plan.steps.push({ by, name, ms: Math.round(now() - t), detail: detail(got) });
    return got;
  };
  if (text.length > LIMITS.words) return { ...plan, stopped: "That is too long. Say the dish and for how many." };

  if (WORLD.test(text) && !read(text).some((c) => c.productId)) return { ...plan, stopped: ONLY_GROCERY };
  const needs = await step("AI", "Work out what is needed", () => tools.needs(text).catch(() => null), (n) => (n ? `${n.items.length} ingredients` : "the AI didn't answer"));
  if (!needs) return { ...plan, stopped: "I couldn't work out the dish just now. Nothing was added." };
  if (madeUpGuests(needs.dish, text)) return { ...plan, stopped: ONLY_GROCERY };
  // An occasion is not a recipe: one pack of each, and tea or sugar are part of the shopping.
  const party = occasion(text);
  const people = Math.min(LIMITS.people, Math.max(1, Math.round(table(text) ?? tools.people ?? needs.people ?? 4)));
  const list = checked(needs, text), buy = list.filter((i) => party || !i.staple);
  // What she named herself is on the list, whether or not the AI repeated it.
  if (party) for (const c of read(text)) {
    const name = c.productId ? (P[c.productId].n as string).toLowerCase() : "";
    if (name && !buy.some((i) => isThe(name, i.name) || isThe(i.name, name))) buy.unshift({ name, amount: 1, unit: "piece", hindi: P[c.productId!].h as string, staple: false });
  }
  plan.dish = needs.dish.replace(/[^\p{L}\p{M} ]/gu, "").trim();
  plan.people = party ? (table(text) ?? undefined) : people;
  plan.cost = needs.costPaise;
  plan.atHome = list.filter((i) => !party && i.staple).map((i) => i.name);
  // The AI listing nothing at all means nothing here was about shopping.
  if (!buy.length) return { ...plan, stopped: needs.items.length ? "I didn't find a dish to shop for." : ONLY_GROCERY };
  const rules = (plan.rules = ["The AI was shown no prices or stock, and nothing can be ordered"]);
  if (plan.atHome.length) rules.push(`Left out what a kitchen usually has: ${plan.atHome.join(", ")}`);
  const dropped = needs.items.filter((i) => MEAT.test(i.name) && !list.some((l) => l.name === i.name.toLowerCase().trim())).map((i) => i.name);
  if (dropped.length) rules.push(`Took out meat or egg nobody named: ${dropped.join(", ")}`);
  if (tools.people && !party && !table(text)) rules.push(`Sized for the household of ${tools.people}`);
  const capped = party ? [] : buy.filter((i) => needs.items.some((n) => n.name.toLowerCase().trim() === i.name && n.amount > i.amount)).map((i) => i.name);
  if (capped.length) rules.push(`Held to a plate's worth: ${capped.join(", ")}`);

  tools.listed?.(buy.map((i) => i.name));
  const found = await step("Shop search", "Search for each item, side by side", () => tools.search(buy.map((i) => i.name)).catch(() => null), (r) => (r ? `${buy.length} items in one search` : "the shop didn't answer"));
  if (!found) return { ...plan, stopped: "The shop didn't answer. It may be limiting searches: try again later. Nothing was added." };

  // One more look, under another name, for what the first search missed. Never more than one.
  const missed = buy.flatMap((i, at) => (i.also && i.also.toLowerCase() !== i.name && !right(i.name, found[at] ?? [], true).some((p) => p.stock > 0) ? [{ at, as: i.also.toLowerCase() }] : []));
  const asked = buy.map((i) => i.name);
  if (missed.length) await step("Shop search", "Search again under another name", async () => {
    const again = await tools.search(missed.map((m) => m.as)).catch(() => []);
    missed.forEach((m, k) => { if (right(m.as, again[k] ?? [], true).some((p) => p.stock > 0)) { found[m.at] = again[k]; asked[m.at] = m.as; } });
  }, () => missed.map((m) => `${buy[m.at].name} as ${m.as}`).join(", "));

  await step("Code rule", "Choose packs and do the sums", async () => {
    buy.forEach((i, at) => {
      const all = found[at] ?? [], kept = right(asked[at], all, true), fits = (p: Product) => kept.includes(p);
      const mine = kept.find((p) => p.stock > 0 && tools.prefer?.(asked[at], p));
      const line = kept.length ? choose({ query: asked[at], amount: party ? null : +(i.amount * people).toFixed(1), unit: party ? null : i.unit }, mine ? [mine, ...kept.filter((p) => p !== mine)] : kept) : null;
      // Say how many of the shop's own results were passed over, wrong ones included.
      const passed = line?.product ? all.indexOf(line.product) : 0;
      const note = !line ? "no match in the shop's results" : mine && line.product === mine ? "your usual brand" : !line.product || line.note === "check the pack size" ? line.note : passed ? `skipped ${passed} above it` : (size(line.product.pack, "g")?.n ?? 0) >= 1000 && !party && i.unit !== "g" ? "a big pack: check it" : "";
      // Two names that end at the same pack are one line.
      const twin = line?.product && plan.items.find((x) => x.product?.variantId === line.product!.variantId);
      if (twin) { twin.packs = Math.max(twin.packs, line!.packs); return; }
      plan.items.push({ id: i.name, name: i.name, hindi: i.hindi, dish: plan.dish!, product: line?.product ?? null, packs: line?.packs ?? 0, note, shop: ranked(all, line?.product ?? null, fits), ...(!party && { each: { n: i.amount, unit: i.unit, ...(i.also && { also: i.also }) } }) });
    });
    plan.paise = plan.items.reduce((s, x) => s + x.packs * (x.product?.paise ?? 0), 0);
  }, () => `${plan.items.filter((x) => x.product).length} of ${plan.items.length} found`);
  return plan;
}
