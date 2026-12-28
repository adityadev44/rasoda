/* Checks what the AI said it heard against each product's own names. It never trusts the AI's pick alone. */
import { P, bigOf } from "./catalogue";
import { SMALLER } from "./shelf";
import type { Change } from "./changes";
import { packsFor } from "./cart";
import { INSTEAD, NOT_A_NAME, NUMBERS, OTHER, PEOPLE, PUT, UNITS, VERBS, match, plain } from "./matcher";
import { MORE } from "./products";
import { NOT_THESE } from "./shelf";

/** English names as a Hindi recogniser writes them. Only for this check: "बनाना" is also "to make". */
const HEARD_AS: Record<string, string[]> = {
  curd: ["कर्ड", "योगर्ट"], milk: ["मिल्क"], cashew: ["कैश्यू", "कैशू"], tomato: ["टोमेटो", "टमेटो"], onion: ["ओनियन", "अनियन"], potato: ["पोटैटो", "पटेटो"],
  banana: ["बनाना"], coriander: ["कोरिएंडर"], rice: ["राइस"], oil: ["ऑयल", "आयल"], tea: ["टी"], dish: ["डिशवॉश", "डिश वॉश"],
};
export const split = (text: string) => plain(text).split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
const NAMES = Object.fromEntries(Object.keys(MORE).filter((id) => bigOf(id) === id).map((id) => [id, [...MORE[id].aliases, P[id].n, ...(HEARD_AS[id] ?? [])].map(split)]));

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
const ALL = [...Object.entries(NAMES).flatMap(([id, names]) => names.map((name) => ({ id, name }))), ...NOT_THESE.map((a) => ({ id: "", name: split(a) }))];
/** Each thing named here, longest name first: "chana dal" is chana dal, not dal. An exact word beats a near one. */
function things(all: string[]) {
  const out: { id: string; words: string[]; off: number }[] = [];
  for (let i = 0; i < all.length; ) {
    let best: { id: string; size: number; off: number } | undefined;
    for (const { id, name } of ALL) {
      if (best && name.length < best.size) continue;
      if (i + name.length > all.length || !name.every((w, j) => alike(all[i + j], w))) continue;
      const off = name.reduce((n, w, j) => n + (w === all[i + j] ? 0 : apart(all[i + j], w)), 0);
      if (!best || name.length > best.size || off < best.off) best = { id, size: name.length, off };
    }
    if (best) out.push({ id: best.id, words: all.slice(i, i + best.size), off: best.off });
    i += best?.size ?? 1;
  }
  return out;
}
/** The words here that name the product. */
const found = (id: string, all: string[]) => things(all).filter((t) => t.id === id).flatMap((t) => t.words);

/** Is this product really named, both in what the AI says it heard and in what was said? */
export function named(id: string, heard: string, text: string) {
  const words = split(heard), said = split(text);
  if (words.some((w) => OTHER.has(w)) || !found(id, words).length) return false;
  const names = found(id, said);
  if (!names.length) return false;
  // In "ande daal do", "daal" means put. The matcher knows which one it is.
  return id !== "dal" || names.some((w) => !PUT.has(w)) || match(text).some((c) => c.productId === "dal");
}

/** The product these words name in full, letter for letter. "दाल" is dal, "chana dal" is nothing we have. */
const exactly = (heard: string) => { const words = split(heard).join(" "); return Object.keys(NAMES).find((id) => NAMES[id].some((n) => n.join(" ") === words)) ?? null; };

const AT_HOME = /ghar (?:pe|par|mein|me|pr)(?: (?!nah|khat|khal|nai)\S+)? (?:hai|hain|he|h|pada|rakha)|(?:already|i|we) have|mere paas hai|hamare paas hai|घर (?:पे|पर|में)(?: (?!नह|ख)[^ ]+)? (?:है|हैं|पड़ा|रखा)|(?:मेरे|हमारे) पास है/i;
/** What she says is at home: "aloo ghar pe hai" is potatoes. */
export const atHome = (text: string) => text.split(JOINS).filter((p) => AT_HOME.test(p)).flatMap((p) => things(split(p)).flatMap((t) => (t.id ? [t.id] : [])));
/** Is this word for something the store does sell? */
export const sells = (word: string) => things(split(word)).some((t) => t.id);
/** "Kheer banana hai" is "to make kheer", not bananas. */
export const MAKE = /(?:^|\s)(?:banana|banaana|banani|banaani|banane|बनाना|बनानी|बनाने)\s+(?:hai|hain|he|h|tha|thi|hoga|hogi|ke|ka|ki|है|हैं|था|थी|होगा|होगी|के|का|की)(?=$|[\s.,!?।])/gi;

/** How many people were said, wherever it was said: "chhe nahi, sirf 4 log hain" is 4. */
export function headcount(text: string) {
  const all = split(text), at = all.findLastIndex((w) => PEOPLE.has(w)), n = at > 0 ? all[at - 1] : "";
  return /^\d+$/.test(n) ? Number(n) : Object.hasOwn(NUMBERS, n) ? NUMBERS[n] : null;
}

/** Is it a word from another language that the AI can translate? Its English name must be a product's own name, and the word must really have been said. */
function translated(c: Change, text: string) {
  const words = split(c.heard), said = split(text), id = c.english ? exactly(c.english) : null;
  if (!id || !words.length || !words.every((w) => said.includes(w)) || (c.productId && c.productId !== id)) return null;
  // Hindi and English words we know to be something else stay something else.
  return words.some((w) => OTHER.has(w) || NOT_A_NAME(w)) || things(words).some((t) => !t.off) ? null : id;
}

/** Checks the AI's answer against the words, and fills in what it left out. `inCart` is what is in the cart now. */
export function checkNames(answer: Change[], said: string, inCart: string[] = []): Change[] {
  const text = said.replace(MAKE, " "), making = text !== said;
  const byRule = match(text);
  // A dish isn't sold, but what it names is: "paneer butter masala banana hai".
  const changes = making ? [...things(split(text)).filter((t) => t.id).map((t): Change => answer.find((c) => c.productId === t.id) ?? { action: "add", productId: t.id, heard: t.words.join(" "), amount: null, unit: null, people: headcount(text) })] : answer;
  // Nothing at all from the AI: the keyword rules say what was asked.
  if (!changes.length) return read(text);
  const checked = changes.map(({ english, ...c }) => {
    // "Sab hata do", "sirf 4 log hain": no product is named, so the AI means what is already in the cart. It may change that, never add to it.
    const meant = c.action !== "add" ? (exactly(c.heard) ?? (split(c.heard).length ? null : c.productId)) : null;
    if (meant && inCart.includes(meant) && !things(split(text)).some((t) => !t.off && t.words.some((w) => !PUT.has(w)))) {
      const people = c.action === "set" ? headcount(text) : null;
      return people ? { ...c, productId: meant, amount: null, unit: null, people } : { ...c, productId: meant };
    }

    // The words decide. A product's own name is that product, whatever the AI picked. Words that name nothing here are something the store doesn't have.
    const ok = (id: string | null) => (id && named(id, c.heard, text) ? id : null), productId = ok(c.productId) ?? ok(exactly(c.heard)) ?? translated({ ...c, english }, text);
    // If only a number of people was said, that is the size. The AI may lose it, or turn it into four packs.
    const rule = byRule.find((r) => r.productId === productId && r.people && !r.amount);
    const people = productId && rule && c.action !== "remove";
    if (people) return { ...c, productId, amount: null, unit: null, people: rule.people };
    // "Do kilo kaju": the AI may keep the two and lose the kilo. The words say which it was.
    const said = productId && c.action !== "remove" && c.amount && (!c.unit || c.unit === "pack") ? byRule.find((r) => r.productId === productId && r.amount && r.unit && r.unit !== "pack") : undefined;
    return said ? { ...c, productId, amount: said.amount, unit: said.unit } : { ...c, productId };
  });
  // The AI may give one thing twice. If we already have it, "do kilo kaju" isn't also something we don't sell.
  const have = new Set(checked.map((c) => c.productId)), once = checked.filter((c) => c.productId || !things(split(c.heard)).some((t) => t.id && !t.off && have.has(t.id))).filter((c) => c.productId || !aTime(c.heard))
    // The AI sometimes repeats what is in the cart. She didn't say it, and we do sell it, so it is never "We don't have dal".
    .filter((c) => c.productId || !exactly(c.heard));
  const own = onlyTheirs(once, text);
  return [...own, ...askedFor(text, own).filter((c) => !aTime(c.heard))];
}

const EACH = new Set("each both dono donon sab sabhi दोनों दोनो सब सभी".split(" ").map(plain));
/** "Bread and two kilos of rice": the AI may give the two kilos to both. An amount said once belongs to the item it was said with. */
function onlyTheirs(changes: Change[], text: string): Change[] {
  if (split(text).some((w) => EACH.has(w))) return changes;
  const phrases = text.split(JOINS).map(split), counted = (all: string[]) => all.some((w) => Object.hasOwn(NUMBERS, w) || Object.hasOwn(UNITS, w) || /^\d/.test(w));
  return changes.map((c) => {
    const same = c.productId && c.amount && changes.some((x) => x !== c && x.amount === c.amount && x.unit === c.unit);
    const mine = same ? phrases.filter((p) => found(c.productId!, p).length) : [];
    return mine.length && !mine.some(counted) ? { ...c, amount: null, unit: null } : c;
  });
}

const set = (words: string) => new Set(words.split(" ").map(plain));
const DOUBLE = set("double dugna duguna doguna dogunaa twice डबल दुगना दुगुना दोगुना"), HALF = set("aadha adha aadhi half आधा आधी");
const LESS = set("kam kum less fewer reduce ghata ghatao कम घटा घटाओ"), MORE_OF = set("zyada jyada zyaada badha badhao increase more ज़्यादा ज्यादा बढ़ा बढ़ाओ");
/** The amount said beside a product, whatever the verb: "ek packet paneer hata do" is one packet. */
function amountSaid(id: string, phrase: string) {
  const all = phrase.split(/\s+/).filter(Boolean), flat = all.map((w) => plain(w).replace(/[.,!?।]+$/, "")), kept: string[] = [];
  for (let i = 0; i < all.length; ) {
    const verb = VERBS.find((v) => v.words.every((w, j) => flat[i + j] === w));
    // In "daal do kilo", "do" is two.
    const n = verb && verb.words.length > 1 && Object.hasOwn(NUMBERS, verb.words.at(-1)!) && Object.hasOwn(UNITS, flat[i + verb.words.length] ?? "") ? verb.words.length - 1 : verb?.words.length;
    if (n) i += n; else kept.push(all[i++]);
  }
  const got = match(kept.join(" ")).find((c) => c.productId === id && c.amount);
  return got ? { amount: got.amount!, unit: got.unit } : null;
}
/** "Double", "half", "a bit less", "take one off": the AI says which item, and code does the sum from what is in the cart. */
export function relative(changes: Change[], said: string, cart: { productId: string; packs: number }[]): Change[] {
  const text = said.replace(INSTEAD, " "), sizes = cart.map((l) => bigOf(l.productId));
  // A sum is done on the pack that is in the cart. If both sizes are there, on the big one.
  const plainCart = cart.filter((l) => bigOf(l.productId) === l.productId || !cart.some((x) => x.productId === bigOf(l.productId))).map((l) => ({ productId: bigOf(l.productId), packs: l.packs }));
  const done = sums(changes, text, plainCart);
  return done.flatMap((c, i) => (c.productId && SMALLER[c.productId] ? sized(c, changes[i], text, cart, sizes) : [c]));
}

const SMALL_PACK = set("chhota chota chhotta chhoti choti chhote chote small smaller छोटा छोटी छोटे"), BIG_PACK = set("bada badaa badi bade big bigger large larger बड़ा बड़ी बड़े बडा");
export const sizeSaid = (text: string) => { const w = split(text), s = w.findLastIndex((x) => SMALL_PACK.has(x)), b = w.findLastIndex((x) => BIG_PACK.has(x)); return s < 0 && b < 0 ? null : s > b ? "small" as const : "big" as const; };
const GRAMS: Record<string, number> = { g: 1, ml: 1, kg: 1000, l: 1000, L: 1000 }, holds = (id: string) => P[id].u * GRAMS[P[id].ut];
/** The cheapest packs that hold this much: half a litre is the small milk, 4 kilos of atta is the big bag. */
export function packing(big: string, grams: number): { id: string; packs: number }[] {
  const small = SMALLER[big], whole = Math.floor(grams / holds(big) + 1e-6), rest = grams - whole * holds(big), few = rest > 1e-3 ? Math.ceil(rest / holds(small) - 1e-6) : 0;
  const more = few * P[small].pr >= P[big].pr;
  return [{ id: big, packs: whole + (more ? 1 : 0) }, { id: small, packs: more ? 0 : few }].filter((x) => x.packs > 0);
}
/** Which size she means, and what happens to the other one. `raw` is what the AI said, before any sum. */
function sized(c: Change, raw: Change, text: string, cart: { productId: string; packs: number }[], bases: string[]): Change[] {
  const big = c.productId!, small = SMALLER[big], count = (id: string) => cart.find((l) => l.productId === id)?.packs ?? 0, b = count(big), s = count(small), said = sizeSaid(phraseOf(big, text));
  const to = (productId: string, packs: number, action: Change["action"] = "set"): Change => ({ ...c, action, productId, amount: packs, unit: "pack", people: null }), off = (productId: string): Change => ({ ...c, action: "remove", productId, amount: null, unit: null, people: null });
  if (c.action === "remove") return said && b && s ? [off(said === "small" ? small : big)] : [...(b || !s ? [off(big)] : []), ...(s ? [off(small)] : [])];
  const byPack = !raw.unit || raw.unit === "pack", asked = byPack && raw.amount ? Math.ceil(raw.amount) : null;
  if (said) {
    const want = said === "small" ? small : big, other = want === small ? big : small, had = count(other), now = count(want);
    // "Chhota packet kar de" swaps the big one for the small one. "Ek chhota packet bhi daal do" adds one.
    const swap = had > 0 && !/(?:^|\s)(?:bhi|also|too|भी)(?=$|[\s.,!?।])/i.test(text);
    return [...(swap ? [off(other)] : []), to(want, asked ?? Math.max(now, 1), swap || c.action === "set" ? "set" : "add")];
  }
  const inCart = bases.includes(big), less = split(phraseOf(big, text)).some((w) => LESS.has(w));
  // One big pack, and she wants a bit less: that is the small one.
  if (less && b === 1 && !s && c.amount === 1 && c.unit === "pack") return [off(big), to(small, 1)];
  if (!byPack && c.unit && raw.amount && GRAMS[c.unit] && c.amount) {
    const packs = packing(big, c.amount * GRAMS[c.unit]);
    if (c.action === "set") return [...[big, small].filter((id) => count(id) && !packs.some((x) => x.id === id)).map(off), ...packs.map((x) => to(x.id, x.packs))];
    return packs.map((x) => to(x.id, x.packs, "add"));
  }
  return [inCart && !b ? { ...c, productId: small } : c];
}
/** The part of what she said that is about this product, or all of it if nothing is named. */
function phraseOf(id: string, text: string) {
  const phrases = text.split(JOINS).filter((p) => p.trim()), at = phrases.findIndex((p) => found(id, split(p)).length);
  if (at < 0) return things(split(text)).some((t) => !t.off) ? "" : text;
  let end = at + 1;
  while (end < phrases.length && !things(split(phrases[end])).length) end++;
  return phrases.slice(at, end).join(" ");
}
function sums(changes: Change[], text: string, cart: { productId: string; packs: number }[]): Change[] {
  // "Aur" is also "more": in "paneer thoda aur badha do", what follows it names no item, so it belongs with the paneer.
  const phrases: string[] = [], more = new Set<string>();
  for (const p of text.split(JOINS).filter((p) => p.trim())) {
    const last = phrases.at(-1);
    if (last && !things(split(p)).length && things(split(last)).length) { const both = `${last} ${p}`; if (/(^|\s)(aur|और)\s/i.test(text.slice(0, text.lastIndexOf(p)).slice(-5) || "")) more.add(both); phrases[phrases.length - 1] = both; } else phrases.push(p);
  }
  return changes.map((c) => {
    const id = c.productId;
    if (!id || c.people) return c;
    const now = cart.find((l) => l.productId === id)?.packs ?? 0;
    const phrase = phrases.find((p) => found(id, split(p)).length) ?? (things(split(text)).some((t) => !t.off) ? "" : text), words = split(phrase), has = (s: Set<string>) => words.some((w) => s.has(w));
    const said = phrase ? amountSaid(id, phrase) : null, packs = (n: number): Change => ({ ...c, action: "set", amount: Math.max(1, n), unit: "pack" });
    const by = said && !(has(HALF) && !said.unit) ? packsFor(id, said.amount, said.unit) : null;
    if (c.action === "remove") return now && by && by < now ? packs(now - by) : c;
    if (now && has(DOUBLE)) return packs(now * 2);
    if (now && has(HALF) && !said?.unit && !c.unit) return packs(Math.ceil(now / 2));
    const at = words.findIndex((w) => LESS.has(w) || MORE_OF.has(w)), sign = LESS.has(words[at]) ? -1 : 1;
    const atLeast = words[at + 1] === "se" && words[at + 2] === words[at]; // "Kam se kam do" is at least two.
    // "Ek packet kam" is one less. "Kam karke 400 gram" is down to 400 grams.
    const byThat = words.includes("by") || words.slice(0, Math.max(at, 0)).some((w) => /^\d/.test(w) || Object.hasOwn(NUMBERS, w));
    // "Paneer kam hai" is running low, so it is needed. "Paneer kam kar do" is less of it.
    const low = LESS.has(words[at]) && /^(hai|hain|he|h|bacha|bachi|bache|raha|rahi|ho|है|हैं|बचा|बची|बचे|रहा|रही|हो)$/.test(words[at + 1] ?? "");
    if (low) return said && !c.amount ? { ...c, ...said } : c;
    if (now && at >= 0 && !atLeast && (!said || byThat)) return packs(now + sign * (by ?? 1));
    if (now && at >= 0 && said) return { ...c, action: "set", ...said };
    if (now && !said && !c.amount && more.has(phrase)) return packs(now + 1);
    return said && !c.amount ? { ...c, ...said } : c;
  });
}

const LATER = set("kal aaj abhi parso subah shaam sham dopahar raat raat ko jaldi baad mein me tomorrow today tonight morning evening night now later soon baje bje order कल आज अभी परसों सुबह शाम दोपहर रात जल्दी बाद में बजे");
/** "Kal subah" is a time, not something the store is missing. */
const aTime = (heard: string) => { const w = split(heard); return w.length > 0 && w.every((x) => LATER.has(x) || NOT_AN_ITEM.has(x) || NOT_A_NAME(x)) && w.some((x) => LATER.has(x)); };

/** The keyword rules, and the items they can tell were asked for but the store doesn't have. */
export function read(said: string): Change[] { const text = said.replace(MAKE, " "), got = match(text); return [...got, ...askedFor(text, got).filter((c) => !aTime(c.heard))]; }

/** Her own word for something the store doesn't have: "a dozen eggs please" is "eggs". Empty if no item is named. */
export function unsold(heard: string) {
  const words = heard.trim().split(/[\s,.!?।"“”]+/).filter(Boolean), flat = words.map(plain);
  const verb = flat.findIndex((_, i) => i > 0 && VERBS.some((v) => !v.before && v.words.every((w, j) => flat[i + j] === w)));
  const end = verb < 0 ? words.length : verb;
  return words.slice(0, end).filter((_, i) => !NOT_A_NAME(flat[i])).slice(0, 3).join(" ").toLowerCase();
}

const JOINS = /[,.;!?।|\n]+|\s(?:aur|and|phir|और|तथा)\s/i;
const NOT_AN_ITEM = new Set("lana laana lena dena bhejna mangana mangwana लाना लेना देना भेजना मँगाना मंगाना मँगवाना मंगवाना it that this them me us you something anything everything kuch sab yeh ye woh wo isko usko ho gaya gayi gaye kar karo hai hain ko ka ki ke liye didi to help यह ये वह वो कुछ सब हो गया गई गए कर है हैं को का की के लिए दीदी".split(" ").map(plain));
/** "We need cheese" asks for cheese. Only with a clear asking word or a measure, one or two words left over, and no product in the phrase. */
function askedFor(text: string, got: Change[]): Change[] {
  const phrases = text.split(JOINS).filter((p) => p.trim());
  return phrases.flatMap((phrase): Change[] => {
    const all = split(phrase), at = (v: (typeof VERBS)[number]) => all.findIndex((_, i) => v.words.every((w, j) => all[i + j] === w));
    if (match(phrase).length || things(all).some((t) => t.id && t.words.some((w) => !PUT.has(w)))) return [];
    if (got.some((c) => split(c.heard).some((w) => all.includes(w)))) return [];
    const verb = VERBS.find((v) => at(v) >= 0);
    const measured = all.some((w, i) => i > 0 && Object.hasOwn(UNITS, w) && (Object.hasOwn(NUMBERS, all[i - 1]) || /^\d+$/.test(all[i - 1])));
    if (verb ? verb.is !== "add" : !measured) return [];
    const from = verb ? at(verb) : -1, rest = verb ? (verb.before ? all.slice(from + verb.words.length) : all.slice(0, from)) : all;
    const name = rest.filter((w) => !NOT_A_NAME(w) && !NOT_AN_ITEM.has(w));
    return name.length > 0 && name.length < 3 ? [{ action: "add", productId: null, heard: name.join(" "), amount: null, unit: null, people: null }] : [];
  });
}
