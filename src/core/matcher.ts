/* Reads shopping words without any AI. It knows a fixed set of words and never guesses.
   Verbs are found first, because in "dahi daal do" the word "daal" means "put", not dal. */
import type { Change } from "./changes";
import { MORE } from "./products";
import { NOT_THESE } from "./shelf";

export const NUMBERS: Record<string, number> = {};
const num = (n: number, words: string) => words.split(" ").forEach((w) => (NUMBERS[plain(w)] = n));
export const UNITS: Record<string, Change["unit"] | "dozen" | "pav"> = {};
const unit = (u: Change["unit"] | "dozen" | "pav", words: string) => words.split(" ").forEach((w) => (UNITS[plain(w)] = u));

/** One spelling for each word: lower case, no nukta, Indian digits as 0 to 9. */
export function plain(text: string) {
  return text.normalize("NFD").replace(/[़̀-ͯ]/g, "").normalize("NFC").toLowerCase()
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966))
    .replace(/[’']/g, "");
}

num(1, "ek one एक a an"); num(2, "do two दो"); num(3, "teen tin three तीन"); num(4, "char chaar four चार"); num(5, "paanch panch five पांच पाँच");
num(6, "chhe che chhah chheh cheh chhai six छह छः छ छे"); num(7, "saat sat seven सात"); num(8, "aath aat eight आठ"); num(9, "nau nine नौ"); num(10, "das dus ten दस");
num(11, "gyarah eleven ग्यारह"); num(12, "barah baarah twelve बारह"); num(15, "pandrah fifteen पंद्रह"); num(20, "bees twenty बीस"); num(50, "pachas fifty पचास");
num(0.5, "aadha adha aadhaa half आधा आधी aadhi"); num(1.5, "dedh डेढ़"); num(2.5, "dhai dhaai ढाई");
unit("kg", "kg kgs kilo kilos kilogram kilograms किलो केजी किलोग्राम"); unit("g", "g gm gms gram grams graam ग्राम");
unit("l", "l litre litres liter liters ltr लीटर लिटर"); unit("ml", "ml एमएल मिली"); unit("pack", "pack packs packet packets paket पैकेट पैक");
unit("piece", "piece pieces pcs पीस"); unit("dozen", "dozen darjan darzan दर्जन डज़न");

const words = (list: string) => list.split(",").map((p) => p.trim().split(" ").map(plain));
export const PEOPLE = new Set("log logo logon people persons person guests mehmaan mehman जन लोग लोगों मेहमान".split(" ").map(plain));
const HUNDRED = new Set("sau hundred सौ".split(" "));
const JOIN = new Set("aur and phir और तथा".split(" ").map(plain));
export const PUT = new Set("daal dal dhal dall दाल डाल".split(" ").map(plain));
const DO = new Set("do दो".split(" "));
const FINISHED = new Set("hai he hain bachi bacha bache rahi raha rahe है हैं बची बचा बचे रही रहा रहे".split(" ").map(plain));
// Kinds of dal the store doesn't have. "Lobia dal" must not become toor dal.
export const OTHER = new Set("lobia matki kulthi panchmel mix mixed लोबिया मटकी कुल्थी पंचमेल".split(" ").map(plain));

/** Numbers, units and small words that are never part of an item's name. */
const SMALL = new Set("bhi please some the of any more add put get send order need want i we bhaiya zara thoda thode thodi भी कुछ थोड़ा थोड़े थोड़ी प्लीज़".split(" ").map(plain));
export const NOT_A_NAME = (w: string) => /^\d/.test(w) || Object.hasOwn(NUMBERS, w) || Object.hasOwn(UNITS, w) || HUNDRED.has(w) || PEOPLE.has(w) || JOIN.has(w) || SMALL.has(w);

type Verb = { words: string[]; is: "remove" | "add" | "set"; before?: boolean };
export const VERBS: Verb[] = ([
  ["remove", words("hata do, hata de, hataa do, hataa de, hata dena, hata dijiye, hata dijie, hatao, hatado, hata, nikal do, nikal de, nikaal do, nikaal de, nikal dena, nikalo, nahi chahiye, nahin chahiye, nahi chaiye, nai chahiye, mat bhejna, mat bhejo, mat lana, mat dena, mat daalna, mat, rehne do, rehne de, rahne do, rahne de, cancel kar do, cancel karo, हटा दो, हटा दे, हटा देना, हटा दीजिए, हटाओ, हटा, निकाल दो, निकाल दे, निकाल देना, निकालो, नहीं चाहिए, नही चाहिए, मत भेजना, मत भेजो, मत लाना, मत, रहने दो, रहने दे, कैंसल कर दो")],
  ["add", words("daal do, daal de, dal do, dal de, dhal do, daaldo, daal dena, dal dena, daal dijiye, dal dijiye, daalo, daliye, de do, de de, dede, dedo, de dena, de dijiye, bhej do, bhej de, bhejo, bhej dena, manga do, manga de, mangwa do, mangwa de, mangao, laga do, laga de, la do, la de, add kar do, add kar de, add karo, le lo, chahiye, chaiye, chahie, khatam ho gaya, khatam ho gayi, khatam, khatm, डाल दो, डाल दे, दाल दो, दाल दे, ऐड कर दो, ऐड कर दे, एड कर दो, एड कर दे, डाल देना, दाल देना, डाल दीजिए, डालो, डालिए, दे दो, दे दे, दे देना, दे दीजिए, भेज दो, भेज दे, भेजो, मंगा दो, मंगा दे, मँगवा दो, मँगवा दे, मंगवा दो, मंगवा दे, मंगाओ, लगा दो, ला दो, ला दे, ले लो, चाहिए, खत्म हो गया, खत्म हो गई, खत्म, ख़त्म")],
  ["set", words("kar do, kar de, kardo, karde, kar dena, karo, kar dijiye, bana do, bana de, कर दो, कर दे, कर देना, करो, कर दीजिए, बना दो, बना दे")],
] as [Verb["is"], string[][]][]).flatMap(([is, all]) => all.map((w) => ({ words: w, is })));
/** In "dal de do" the verb is "de do", so "dal" is dal. */
const ENDS_DE = new Set(["de", "दे"]), AFTER_DE = new Set("do dena dijiye dijie दो देना दीजिए".split(" ").map(plain));
const FRONT: Verb[] = ([
  ["remove", words("remove, delete, cancel, take out, take off, drop, without, no, not, dont want, do not want, dont need, dont send, i dont want")],
  ["add", words("add, put, get, send, order, i want, i need, we need, need, buy, please add")],
  ["set", words("make it, make, set, change")],
] as [Verb["is"], string[][]][]).flatMap(([is, all]) => all.map((w) => ({ words: w, is, before: true })));
const longest = <T extends { words: string[] }>(a: T, b: T) => b.words.length - a.words.length;
VERBS.push(...FRONT); VERBS.sort(longest);
const PRODUCTS = Object.entries(MORE).flatMap(([id, m]) => m.aliases.map((a) => ({ id, words: plain(a).split(" ") }))).concat(NOT_THESE.map((a) => ({ id: "", words: plain(a).split(" ") }))).sort(longest);

/** "Galti se add kar diya tha, woh hata do": what she did before is not what she asks for now. */
const BEFORE = /(?:^|\s)(?:add|daal|dal|ऐड|एड|डाल|bol|बोल|likh|लिख|mangwa|मंगवा)\s+(?:(?:kar|ho|कर|हो)\s+)?(?:diya|dia|di|diye|gaya|gayi|gya|दिया|दी|दिए|गया|गई|गयी)(?:\s+(?:tha|thi|the|hai|था|थी|थे|है))?(?=[\s.,!?।]|$)(?=.*(?:hata|hataa|hatao|nikal|nikaal|nahi chahiye|cancel|remove|हटा|निकाल|नहीं चाहिए|नही चाहिए|कैंसल))/gis;

/** "Do packet kar de, ek packet ke badle": the one is what it was, not what is wanted. */
export const INSTEAD = /(?:^|[\s,])(?:\d+|ek|do|teen|char|chaar|one|two|three|एक|दो|तीन|चार)(?:\s+(?:packet|pack|paket|kilo|kg|litre|liter|piece|पैकेट|पैक|किलो|लीटर|पीस))?\s+(?:(?:ke|ki|ka|के|की)\s+(?:badle|badla|jagah|jagha|बदले|जगह)(?:\s+(?:mein|me|में))?)(?=[\s.,!?।]|$)|instead of (?:one|two|three|\d+)(?: packets?| packs?)?/gi;

type Item = { id: string; heard: string; amount: number | null; unit: Change["unit"]; clause: number; action?: Verb["is"] };
type Token = { t: "item"; item: Item } | { t: "amount"; n: number; unit: Change["unit"]; clause: number } | { t: "people"; n: number } | { t: "verb"; verb: Verb; clause: number };

const starts = (all: string[], at: number, want: string[]) => want.every((w, i) => all[at + i] === w);
const productAt = (all: string[], at: number) => PRODUCTS.find((p) => starts(all, at, p.words));

export function match(text: string): Change[] {
  // "2kg" becomes "2 kg". Commas and full stops become ".", so we know where a phrase ends. "1.5" stays whole.
  const all = plain(text.replace(BEFORE, " ").replace(INSTEAD, " ")).replace(/(\d)([^\d.\s])/g, "$1 $2").replace(/([^\d.\s])(\d)/g, "$1 $2")
    .replace(/(\d)\.(\d)/g, "$1_$2").replace(/[.,;!?।|\n]+/g, " . ").replace(/[“”"()\-–—:/]/g, " ")
    .split(/\s+/).filter(Boolean).map((w) => w.replace("_", "."));
  const value = (w?: string) => (w === undefined ? undefined : /^\d+(\.\d+)?$/.test(w) ? Number(w) : Object.hasOwn(NUMBERS, w) ? NUMBERS[w] : undefined);
  const isUnit = (w?: string) => w !== undefined && Object.hasOwn(UNITS, w);
  const measures = (w?: string) => isUnit(w) || (w !== undefined && (PEOPLE.has(w) || HUNDRED.has(w)));

  const tokens: Token[] = [];
  let clause = 0;
  for (let i = 0; i < all.length; ) {
    const w = all[i];
    if (w === "." || JOIN.has(w)) { clause++; i++; continue; }

    // Verbs first. "daal do kilo" is the exception: a unit after "do" makes it the number two.
    const verb = VERBS.find((v) => starts(all, i, v.words) && !(ENDS_DE.has(v.words.at(-1)!) && v.words.length > 1 && AFTER_DE.has(all[i + v.words.length] ?? "")) && !(v.words.length > 1 && DO.has(v.words[v.words.length - 1]) && measures(all[i + v.words.length])));
    // "do" can also be the English helper word, as in "do not want".
    if (verb) { tokens.push({ t: "verb", verb, clause }); i += verb.words.length; continue; }
    if ((w === "nahi" || w === "nahin" || w === "नहीं" || w === "नही") && !FINISHED.has(all[i + 1] ?? "")) {
      tokens.push({ t: "verb", verb: { words: [w], is: "remove" }, clause }); i++; continue;
    }

    if (OTHER.has(w)) { i += PUT.has(all[i + 1] ?? "") || productAt(all, i + 1) ? 2 : 1; continue; }

    if (UNITS[w] === "dozen" && Object.hasOwn(UNITS, w)) { tokens.push({ t: "amount", n: 12, unit: "piece", clause }); i++; continue; }
    const n = value(w);
    if (n !== undefined) {
      let j = i + 1, amount = n;
      if (HUNDRED.has(all[j])) { amount *= 100; j++; }
      if (PEOPLE.has(all[j] ?? "")) { tokens.push({ t: "people", n: amount }); i = j + 1; continue; }
      const u = isUnit(all[j]) ? UNITS[all[j]] : null;
      const numeric = /^\d/.test(w);
      if (u || productAt(all, j) || numeric || !["do", "दो", "a", "an"].includes(w)) {
        // A bare small word such as "ek" with nothing after it is not an amount, except right after a product.
        tokens.push({ t: "amount", n: u === "dozen" ? amount * 12 : amount, unit: u === "dozen" ? "piece" : (u as Change["unit"]), clause });
      }
      i = u ? j + 1 : j;
      continue;
    }
    if (HUNDRED.has(w) && isUnit(all[i + 1])) { tokens.push({ t: "amount", n: 100, unit: UNITS[all[i + 1]] as Change["unit"], clause }); i += 2; continue; }

    const p = productAt(all, i) ?? (PUT.has(w) ? { id: "dal", words: [w] } : undefined);
    if (p && !p.id) { i += p.words.length; continue; }
    if (p) {
      const last = tokens.at(-1);
      // "toor dal" and "basmati rice" name one product.
      if (last?.t === "item" && last.item.id === p.id && last.item.clause === clause) last.item.heard += " " + p.words.join(" ");
      else tokens.push({ t: "item", item: { id: p.id, heard: p.words.join(" "), amount: null, unit: null, clause } });
      i += p.words.length;
      continue;
    }
    i++;
  }

  const items = tokens.flatMap((x) => (x.t === "item" ? [x.item] : []));

  // Amounts belong to the product right beside them.
  tokens.forEach((x, i) => {
    if (x.t !== "amount") return;
    const before = tokens[i - 1], after = tokens[i + 1];
    const prev = before?.t === "item" ? before.item : undefined, next = after?.t === "item" ? after.item : undefined;
    const near = [prev, next].filter((p): p is Item => !!p && p.amount === null && p.clause === x.clause);
    const first = tokens.find((y) => y.t === "amount" || y.t === "item");
    const pick = near.length === 2 ? (first?.t === "amount" ? next : prev) : near[0] ?? (prev && prev.amount === null && !next ? prev : undefined);
    if (pick) { pick.amount = x.n; pick.unit = x.unit; }
  });

  // Hindi verbs close the phrase before them. English verbs open the one after them.
  let open: Item[] = [], front: Verb["is"] | undefined;
  for (const x of tokens) {
    if (x.t === "item") { if (front) x.item.action = front; open.push(x.item); }
    if (x.t !== "verb") continue;
    if (x.verb.before) { front = x.verb.is; open = []; continue; }
    const last = open.at(-1)?.clause;
    let mine = open;
    if (front) mine = open.filter((p) => p.clause === last);
    else if (x.verb.is === "remove") mine = open.filter((p) => p.clause === last || p.amount === null);
    mine.forEach((p) => (p.action = x.verb.is));
    open = []; front = undefined;
  }

  const people = tokens.flatMap((x) => (x.t === "people" ? [x.n] : []))[0] ?? null;
  const out: Change[] = [];
  for (const p of items) {
    const action = p.action === "set" && p.amount === null ? "add" : p.action ?? "add";
    const change: Change = { action, productId: p.id, heard: p.heard, amount: action === "remove" ? null : p.amount, unit: action === "remove" ? null : p.unit, people: action !== "remove" && p.amount === null && MORE[p.id].perPersonGrams ? people : null };
    const same = out.find((c) => c.productId === p.id && c.action === action);
    if (!same) out.push(change);
    else if (same.amount === null && change.amount !== null) Object.assign(same, change);
  }
  return out;
}
