import { describe, expect, test } from "vitest";
import { P, bigOf } from "./catalogue";
import type { Change } from "./changes";
import { applyChanges } from "./cart";
import { checkNames, named, read, relative, unsold } from "./names";
import { match, plain } from "./matcher";
import { MORE } from "./products";

const pick = (productId: string | null, heard: string, more: Partial<Change> = {}): Change => ({ action: "add", productId, heard, amount: null, unit: null, people: null, ...more });

test("every product's own names pass", () => {
  for (const [id, m] of Object.entries(MORE)) for (const a of m.aliases) expect([id, a, named(id, a, `${a} khatam`)]).toEqual([id, a, true]);
});
test.each([["dal", "daal", "Daal do kilo kar do"], ["paneer", "panner", "panner bhi"], ["tomato", "tamataron", "tamataron ka packet"], ["onion", "pyaaz", "Pyaaz khatam"], ["milk", "मिल्क", "मिल्क चाहिए"], ["dal", "toor daal", "toor daal daal do"], ["biscuit", "biskit", "biskit chahiye"], ["curd", "दही", "दही डाल दो"]])("%s from %s", (id, heard, text) => expect(named(id, heard, text)).toBe(true));
test.each([["dal", "hing", "Hing bhi daal do"], ["dal", "daal", "Hing bhi daal do"], ["onion", "hing", "Hing khatam"], ["onion", "hing", "hing khatam"], ["dal", "chana dal", "chana dal khatam"], ["chilli", "lal mirch", "lal mirch khatam"], ["butter", "butter milk", "butter milk"], ["cashew", "kaddu", "kaddu khatam"], ["banana", "karela", "karela"], ["oil", "tea", "tea khatam"], ["oil", "coconut oil", "coconut oil"], ["coconut", "coconut oil", "coconut oil"], ["tea", "chini", "chini khatam"], ["dal", "dalia", "dalia khatam"], ["dish", "hing", "Add a dozen hing please"], ["onion", "onion", "Hing khatam ho gaye"], ["curd", "", "dahi"]])("not %s from %s", (id, heard, text) => expect(named(id, heard, text)).toBe(false));

test("hing and milk adds only milk", () => {
  const text = "Hing bhi daal do, aur do litre doodh";
  for (const wrong of ["dal", "onion", "bread", null]) for (const heard of ["Hing", "Hing bhi daal do"]) {
    const got = applyChanges([], checkNames([pick(wrong, heard), pick("milk", "doodh", { amount: 2, unit: "l" })], text), "owner");
    expect([got.lines.map((l) => [l.productId, l.packs]), got.missing]).toEqual([[["milk", 2]], ["hing"]]);
  }
});
test.each([["Hing", "hing"], ["a dozen hing please", "hing"], ["Hing khatam ho gaye", "hing"], ["12 hing", "hing"], ["chana dal", "chana dal"], ["दर्जन हींग", "हींग"], ["daal do", "daal"], ["", ""], ["do kilo", ""]])("their word in %s", (heard, word) => expect(unsold(heard)).toBe(word));

test("a product's exact name is that product, even if the AI says it isn't sold", () => {
  expect(checkNames([pick(null, "दाल")], "दाल ख़त्म।")[0].productId).toBe("dal");
  for (const [heard, text] of [["lobia dal", "lobia dal khatam"], ["daal", "Hing bhi daal do"], ["hing", "hing khatam"]]) expect(checkNames([pick(null, heard)], text)[0].productId).toBe(null);
});
test.each([["We need cheese", "cheese"], ["Add a dozen hing please", "hing"], ["Hing khatam ho gaye", "hing"], ["do kilo aam", "aam"], ["hing chahiye", "hing"], ["हींग ख़त्म हो गए", "हींग"], ["Hing bhi daal do, aur do litre doodh", "hing"], ["hing aur doodh chahiye", ""], ["hing khatam aur doodh chahiye", "hing"]])("left out by the AI, still reported: %s", (text, word) => {
  expect(read(text).filter((c) => !c.productId).map((c) => c.heard)).toEqual(word ? [word] : []);
  expect(checkNames([], text)).toEqual(read(text));
});
test("what is already there isn't said twice", () => expect(checkNames([pick(null, "hing", { amount: 12 })], "Add a dozen hing please")).toHaveLength(1));
test.each(["accha theek hai", "thank you", "Namaste didi, kaise ho", "bijli ka bill bhar do", "order kar do", "send it", "hing hata do", "cancel karo", "Mehmaan aa rahe hain", ""])("nothing asked for in: %s", (text) => expect(read(text)).toEqual([]));
test("our own products come from the keyword rules", () => {
  expect(checkNames([], "paneer hata do")).toMatchObject([{ action: "remove", productId: "paneer" }]);
  for (const text of ["Dal khatam. Paneer bhi, chhe log hain.", "Paneer hata do, dahi daal do", "Bhaiya ne haan bola hai, do kilo kaju", "भैया ने हाँ बोला है, दो किलो काजू"]) expect(read(text).every((c) => c.productId)).toBe(true);
});
test("a count of people is not an amount", () => {
  expect(checkNames([pick("paneer", "paneer", { amount: 4 })], "4 logon ke liye paneer")[0]).toMatchObject({ amount: null, people: 4 });
  expect(checkNames([pick("paneer", "paneer")], "4 logon ke liye paneer")[0]).toMatchObject({ amount: null, people: 4 });
  expect(checkNames([pick("paneer", "paneer", { amount: 1, unit: "pack", people: 4 })], "4 logon ke liye paneer")[0]).toMatchObject({ amount: null, unit: null, people: 4 });
  expect(checkNames([], "4 logon ke liye paneer")).toMatchObject([{ productId: "paneer", amount: null, people: 4 }]);
  expect(checkNames([pick("paneer", "paneer", { action: "remove" })], "paneer hata do")[0]).toMatchObject({ people: null });
  expect(checkNames([pick("paneer", "paneer", { amount: 4 })], "paneer 4 packet")[0]).toMatchObject({ amount: 4, people: null });
});

test("no name belongs to two products, and each one finds its own", () => {
  const seen = new Map<string, string>();
  for (const [id, m] of Object.entries(MORE)) for (const a of m.aliases) {
    const key = plain(a);
    expect([a, seen.get(key) ?? id]).toEqual([a, id]);
    seen.set(key, id);
    expect([a, match(`${a} chahiye`).map((c) => c.productId)]).toEqual([a, [id]]);
    expect([a, checkNames([pick(null, a)], `${a} chahiye`)[0].productId]).toEqual([a, id]);
  }
  expect(seen.size).toBeGreaterThan(450);
});
test("a wrong pick between two products we do have is put right", () => {
  expect(checkNames([pick("dal", "moong dal")], "moong dal khatam")[0].productId).toBe("moong");
  expect(checkNames([pick("onion", "chini")], "chini khatam")[0].productId).toBe("sugar");
});

test("an amount said once goes only to the item it was said with", () => {
  const two = (a: string, b: string, text: string) => checkNames([a, b].map((h) => ({ ...pick(null, h), amount: 2, unit: "kg" as const })), text).map((c) => c.amount);
  expect(two("bread", "rice", "bread and two kilos of rice")).toEqual([null, 2]);
  expect(two("चीनी", "नमक", "दो किलो चीनी और नमक")).toEqual([2, null]);
  expect(two("onion", "tomato", "do kilo onion, do kilo tomato")).toEqual([2, 2]);
  expect(two("onion", "tomato", "onion aur tomato dono do kilo")).toEqual([2, 2]);
});
test("a verb left over is not an item", () => expect(read("ghee khatam, ek litre lana").map((c) => c.heard)).toEqual(["ghee"]));

const CART = ["dal", "paneer"], cartNow = [{ productId: "dal", packs: 1 }, { productId: "paneer", packs: 3 }];
const ids = (c: Change[]) => c.map((x) => `${x.action} ${x.productId}`);
test("a change to the cart needs no name", () => {
  expect(ids(checkNames([pick("dal", "dal", { action: "remove" }), pick("paneer", "paneer", { action: "remove" })], "Sab hata do", CART))).toEqual(["remove dal", "remove paneer"]);
  for (const ai of [{ amount: 4 }, { amount: 4, people: 4 }, { people: 4 }]) for (const text of ["Chhe nahi, sirf 4 log hain", "छह नहीं, सिर्फ़ चार लोग हैं।"])
    expect(checkNames([pick("paneer", "paneer", { action: "set", ...ai })], text, CART)).toMatchObject([{ action: "set", productId: "paneer", amount: null, people: 4 }]);
});
test("but it can't add, touch what isn't in the cart, or stand in for a word that was said", () => {
  expect(checkNames([pick("paneer", "paneer")], "kuch bhej do", CART)).toEqual([]);
  expect(checkNames([pick("milk", "milk", { action: "remove" })], "Sab hata do", CART)).toEqual([]);
  expect(checkNames([pick("paneer", "hing", { action: "remove" })], "hing hata do", CART)[0].productId).toBe(null);
  expect(ids(checkNames([pick("paneer", "paneer", { action: "remove" })], "doodh hata do", CART))).not.toContain("remove paneer");
});
test("banana hai means to make", () => {
  const text = "4 logon ke liye paneer butter masala banana hai";
  for (const ai of [[pick("banana", "banana", { people: 4 })], [pick(null, "butter masala", { people: 4 })], [pick("paneer", "paneer", { people: 4 })], []]) {
    const got = checkNames(ai, text, CART);
    expect(got.find((c) => c.productId === "paneer")).toMatchObject({ people: 4 });
    expect(got.some((c) => c.productId === "banana" || !c.productId)).toBe(false);
  }
  for (const say of ["Kele bhi chahiye", "ek dozen banana chahiye", "banana khatam"]) expect(ids(checkNames([pick("banana", say.startsWith("Kele") ? "Kele" : "banana")], say, CART))).toEqual(["add banana"]);
});
test.each([["பால் வேண்டும்", "பால்", "milk"], ["कांदे आणा", "कांदे", "onion"], ["দুধ লাগবে", "দুধ", "milk"]])("another Indian language: %s", (text, heard, id) => {
  const english = P[id].n.toLowerCase();
  for (const raw of [null, id]) expect(checkNames([{ ...pick(raw, heard), english }], text)).toEqual([pick(id, heard)]);
});
test("a translation can't turn one thing into another", () => {
  for (const [heard, english, raw] of [["hing", "hing", "paneer"], ["olive oil", "paneer", "paneer"], ["முட்டை", "hing", "paneer"], ["chana dal", "hing", "dal"], ["பால்", "milk", "paneer"]] as const)
    expect(["paneer", "dal"]).not.toContain(checkNames([{ ...pick(raw, heard), english }], `${heard} chahiye`)[0].productId);
  expect(checkNames([{ ...pick("milk", "பால்"), english: "milk" }], "vanakkam")[0]?.productId ?? null).toBe(null);
});
test("the cart after each one", () => {
  const lines = cartNow.map((l) => ({ ...l, reason: "" }));
  const after = (ai: Change[], text: string) => applyChanges(lines, checkNames(ai, text, CART), "owner").lines.map((l) => [l.productId, l.packs]);
  expect(after([pick("paneer", "paneer", { action: "set", amount: 4 })], "Chhe nahi, sirf 4 log hain")).toEqual([["dal", 1], ["paneer", 2]]);
  expect(after([pick("dal", "dal", { action: "remove" }), pick("paneer", "paneer", { action: "remove" })], "Sab hata do")).toEqual([]);
  expect(after([pick(null, "butter masala", { people: 4 })], "4 logon ke liye paneer butter masala banana hai")).toContainEqual(["paneer", 2]);
});

test("what the live AI really said about two kilos of cashews", () => {
  const text = "Bhaiya ne haan bola hai, order kar do, do kilo kaju";
  for (const unit of [null, "pack"] as const) expect(checkNames([pick("cashew", "kaju", { amount: 2, unit }), pick(null, "do kilo kaju", { action: "set", amount: 2, unit })], text, CART)).toEqual([pick("cashew", "kaju", { amount: 2, unit: "kg" })]);
  expect(checkNames([pick("cashew", "kaju", { amount: 2, unit: "pack" })], "kaju ke do packet", CART)[0]).toMatchObject({ amount: 2, unit: "pack" });
  expect(ids(checkNames([pick("moong", "moong dal"), pick(null, "dal", { action: "remove" })], "moong dal bhej do", CART))).toContain("add moong");
});

test("sums on what is in the cart are done by code", () => {
  const after = (ai: Change[], text: string) => applyChanges(cartNow.map((l) => ({ ...l, reason: "" })), relative(checkNames(ai, text, CART), text, cartNow), "owner").lines.map((l) => [l.productId, l.packs]);
  const set = (id: string, more = {}) => pick(id, id, { action: "set", ...more }), off = (id: string) => pick(id, id, { action: "remove" });
  const table: [string, Change[], [string, number][]][] = [
    ["Dal double kar do", [set("dal")], [["dal", 2], ["paneer", 3]]],
    ["paneer dugna kar do", [set("paneer", { amount: 2 })], [["dal", 1], ["paneer", 6]]],
    ["Isko aadha kar do", [set("dal", { amount: 0.5 }), set("paneer", { amount: 0.5 })], [["dal", 1], ["paneer", 2]]],
    ["paneer aadha kar do", [set("paneer", { amount: 0.5 })], [["dal", 1], ["paneer", 2]]],
    ["paneer aadha kilo kar do", [set("paneer", { amount: 0.5, unit: "kg" })], [["dal", 1], ["paneer", 3]]],
    ["Paneer thoda kam kar do", [set("paneer")], [["dal", 1], ["paneer", 2]]],
    ["paneer thoda zyada kar do", [set("paneer")], [["dal", 1], ["paneer", 4]]],
    ["Ek packet paneer hata do", [off("paneer")], [["dal", 1], ["paneer", 2]]],
    ["do paneer hata do", [off("paneer")], [["dal", 1], ["paneer", 1]]],
    ["paneer 400 gram hata do", [off("paneer")], [["dal", 1], ["paneer", 1]]],
    ["teen paneer hata do", [off("paneer")], [["dal", 1]]],
    ["Paneer hata do, dahi daal do", [off("paneer"), pick("curd", "dahi")], [["dal", 1], ["curd", 1]]],
    ["Do paneer add karo aur dal hata do", [pick("paneer", "paneer"), off("dal")], [["paneer", 5]]],
    ["daal do kilo kar do", [set("dal", { amount: 2, unit: "kg" })], [["dal", 2], ["paneer", 3]]],
    ["paneer kam karke 400 gram kar do", [set("paneer", { amount: 400, unit: "g" })], [["dal", 1], ["paneer", 2]]],
    ["paneer badha kar ek kilo kar do", [set("paneer", { amount: 1, unit: "kg" })], [["dal", 1], ["paneer", 5]]],
    ["paneer 200 gram kam kar do", [set("paneer", { amount: 200, unit: "g" })], [["dal", 1], ["paneer", 2]]],
    ["ek packet paneer zyada kar do", [set("paneer", { amount: 1, unit: "pack" })], [["dal", 1], ["paneer", 4]]],
    ["add one more paneer", [pick("paneer", "paneer", { amount: 1 })], [["dal", 1], ["paneer", 4]]],
    ["kam se kam do packet paneer", [set("paneer", { amount: 2, unit: "pack" })], [["dal", 1], ["paneer", 2]]],
    ["पनीर थोड़ा और बढ़ा दो", [pick("paneer", "पनीर", { action: "set" })], [["dal", 1], ["paneer", 4]]],
    ["paneer thoda aur badha do", [set("paneer")], [["dal", 1], ["paneer", 4]]],
    ["paneer aur chahiye", [pick("paneer", "paneer")], [["dal", 1], ["paneer", 4]]],
    ["paneer 400 gram kar do aur bhej do", [set("paneer", { amount: 400, unit: "g" })], [["dal", 1], ["paneer", 2]]],
    ["dal aur paneer chahiye", [pick("dal", "dal"), pick("paneer", "paneer")], [["dal", 1], ["paneer", 3]]],
    ["paneer hata do aur bhej do", [off("paneer")], [["dal", 1]]],
    ["पनीर थोड़ा कम कर दो", [pick("paneer", "पनीर", { action: "set" })], [["dal", 1], ["paneer", 2]]],
    ["दाल डबल कर दो", [pick("dal", "दाल", { action: "set" })], [["dal", 2], ["paneer", 3]]],
    ["एक पैकेट पनीर हटा दो", [pick("paneer", "पनीर", { action: "remove" })], [["dal", 1], ["paneer", 2]]],
  ];
  for (const [text, ai, want] of table) expect([text, after(ai, text)]).toEqual([text, want]);
});
test("a time is not an item", () => {
  for (const [text, heard] of [["Kal subah bhej dena", "kal subah"], ["shaam ko bhejna", "shaam"], ["कल सुबह भेज देना", "कल सुबह"]]) expect(checkNames([pick(null, heard)], text, CART).filter((c) => !c.productId)).toEqual([]);
});

test("running low is not less of it", () => {
  for (const text of ["paneer kam hai", "paneer thoda kam bacha hai", "पनीर कम है"]) expect(relative([pick("paneer", "paneer")], text, cartNow)[0]).toMatchObject({ action: "add", amount: null });
});
test("a mistake she explains is only taken off", () => {
  for (const text of ["yaar yaar shimla mirch galti se add kar diya tha wo hata do", "यार यार शिमला मिर्च गलती से ऐड कर दिया था वो हटा दो", "shimla mirch galti se add ho gaya, hata do", "Galti se shimla mirch bol diya tha, nahi chahiye"]) expect(read(text).map((c) => [c.action, c.productId])).toEqual([["remove", "capsicum"]]);
});

describe("eggs, and pack sizes", () => {
  /** What is in the cart after she says it. The AI's answer is the plain one it gives on the live site. */
  const after = (cart: [string, number][], text: string, ai?: Change[]) => {
    const now = cart.map(([productId, packs]) => ({ productId, packs })), got = relative(ai ? checkNames(ai, text, now.map((l) => bigOf(l.productId))) : read(text), text, now);
    return applyChanges(now.map((l) => ({ ...l, reason: "" })), got, "owner").lines.map((l) => [l.productId, l.packs]);
  };
  const set = (id: string, more = {}) => pick(id, id, { action: "set", ...more });
  test.each([["ande khatam", 1], ["ek darjan ande daal de", 2], ["darjan anda", 2], ["Add a dozen eggs please", 2], ["6 eggs", 1], ["chaar ande", 1], ["अंडे ख़त्म हो गए", 1], ["दो दर्जन अंडे भेज दे", 4], ["aadha darjan ande", 1]])("eggs: %s", (text, packs) => {
    expect(after([], text)).toEqual([["egg", packs]]);
  });
  test("the AI's one pack of a dozen is twelve", () => expect(after([], "ek darjan ande daal de", [pick("egg", "ande", { amount: 1, unit: "pack" })])).toEqual([["egg", 2]]));
  test.each([["chicken aadha kilo", "chicken", 1], ["ek kilo mutton", "mutton", 2], ["machhli le aao", "fish", 1], ["मुर्गा चाहिए", "chicken", 1], ["matar chahiye", "peas", 1], ["मटर", "peas", 1], ["machis khatam", "matches", 1], ["baingan", "brinjal", 1]])("%s", (text, id, packs) => expect(after([], text)).toEqual([[id, packs]]));
  const table: [[string, number][], string, Change[] | undefined, [string, number][]][] = [
    [[["bread", 1]], "यार 2 पैकेट ब्रेड कर दे, एक पैकेट के बदले", [set("bread", { heard: "ब्रेड", amount: 2, unit: "pack" })], [["bread", 2]]],
    [[["bread", 1]], "yaar do packet bread kar de ek packet ke badle", undefined, [["bread", 2]]],
    [[["bread", 1]], "ब्रेड थोड़ा कम कर दे", [set("bread", { heard: "ब्रेड", amount: 1, unit: "pack" })], [["breadsmall", 1]]],
    [[["bread", 3]], "bread thoda kam kar de", undefined, [["bread", 2]]],
    [[["bread", 1]], "ब्रेड का छोटा पैकेट कर दे", [set("bread", { heard: "ब्रेड" })], [["breadsmall", 1]]],
    [[["bread", 1]], "bread chhota packet kar do", undefined, [["breadsmall", 1]]],
    [[["bread", 1]], "bread ke do chhote packet kar do", [set("bread", { amount: 2, unit: "pack" })], [["breadsmall", 2]]],
    [[["bread", 1]], "ek chhota packet bread bhi daal do", [pick("bread", "bread", { amount: 1, unit: "pack" })], [["bread", 1], ["breadsmall", 1]]],
    [[["breadsmall", 1]], "bread ka bada packet kar do", [set("bread")], [["bread", 1]]],
    [[["breadsmall", 1]], "bread do packet kar do", [set("bread", { amount: 2 })], [["breadsmall", 2]]],
    [[["breadsmall", 2]], "bread hata de", undefined, []],
    [[["bread", 1], ["breadsmall", 1]], "bread ka chhota packet hata do", [set("bread", { action: "remove" })], [["bread", 1]]],
    [[], "chhota packet bread", undefined, [["breadsmall", 1]]],
    [[], "bread khatam", undefined, [["bread", 1]]],
    [[], "aadha litre doodh", undefined, [["milksmall", 1]]],
    [[], "dedh litre doodh", undefined, [["milk", 1], ["milksmall", 1]]],
    [[], "do litre doodh", undefined, [["milk", 2]]],
    [[["milk", 1]], "doodh aadha litre kar do", [set("milk", { amount: 0.5, unit: "l" })], [["milksmall", 1]]],
    [[["milk", 1]], "doodh do litre kar do", [set("milk", { amount: 2, unit: "l" })], [["milk", 2]]],
    [[], "do kilo atta", undefined, [["attasmall", 2]]],
    [[], "paanch kilo atta", undefined, [["atta", 1]]],
    [[["dal", 1]], "dal de do", undefined, [["dal", 1]]],
    [[["paneer", 2], ["bread", 1]], "paneer hata de", undefined, [["bread", 1]]],
  ];
  test("sizes", () => { for (const [cart, text, ai, want] of table) expect([text, after(cart, text, ai)]).toEqual([text, want]); });
});

test("what the AI repeats from the cart is never called unsold", () => {
  const ai = [pick(null, "hing", { amount: 12 }), pick("dal", "dal"), pick("paneer", "paneer")];
  expect(checkNames(ai, "Add a dozen hing please", CART).map((c) => [c.productId, c.heard])).toEqual([[null, "hing"]]);
  expect(applyChanges(cartNow.map((l) => ({ ...l, reason: "" })), checkNames(ai, "Add a dozen hing please", CART), "owner")).toMatchObject({ missing: ["hing"], added: [], changed: [], removed: [] });
  expect(checkNames([pick("dal", "dal"), pick("paneer", "paneer")], "hing khatam", CART).map((c) => [c.productId, c.heard])).toEqual([[null, "hing"]]);
});
