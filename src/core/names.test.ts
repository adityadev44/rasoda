import { expect, test } from "vitest";
import { P } from "./catalogue";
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
test.each([["dal", "ande", "Ande bhi daal do"], ["dal", "daal", "Ande bhi daal do"], ["onion", "ande", "Ande khatam"], ["onion", "anda", "anda khatam"], ["dal", "chana dal", "chana dal khatam"], ["chilli", "lal mirch", "lal mirch khatam"], ["butter", "butter milk", "butter milk"], ["cashew", "kaddu", "kaddu khatam"], ["banana", "karela", "karela"], ["oil", "tea", "tea khatam"], ["oil", "coconut oil", "coconut oil"], ["coconut", "coconut oil", "coconut oil"], ["tea", "chini", "chini khatam"], ["dal", "dalia", "dalia khatam"], ["dish", "eggs", "Add a dozen eggs please"], ["onion", "onion", "Ande khatam ho gaye"], ["curd", "", "dahi"]])("not %s from %s", (id, heard, text) => expect(named(id, heard, text)).toBe(false));

test("eggs and milk adds only milk", () => {
  const text = "Ande bhi daal do, aur do litre doodh";
  for (const wrong of ["dal", "onion", "bread", null]) for (const heard of ["Ande", "Ande bhi daal do"]) {
    const got = applyChanges([], checkNames([pick(wrong, heard), pick("milk", "doodh", { amount: 2, unit: "l" })], text), "owner");
    expect([got.lines.map((l) => [l.productId, l.packs]), got.missing]).toEqual([[["milk", 2]], ["ande"]]);
  }
});
test.each([["Ande", "ande"], ["a dozen eggs please", "eggs"], ["Ande khatam ho gaye", "ande"], ["12 eggs", "eggs"], ["chana dal", "chana dal"], ["दर्जन अंडे", "अंडे"], ["daal do", "daal"], ["", ""], ["do kilo", ""]])("their word in %s", (heard, word) => expect(unsold(heard)).toBe(word));

test("a product's exact name is that product, even if the AI says it isn't sold", () => {
  expect(checkNames([pick(null, "दाल")], "दाल ख़त्म।")[0].productId).toBe("dal");
  for (const [heard, text] of [["lobia dal", "lobia dal khatam"], ["daal", "Ande bhi daal do"], ["hing", "hing khatam"]]) expect(checkNames([pick(null, heard)], text)[0].productId).toBe(null);
});
test.each([["We need cheese", "cheese"], ["Add a dozen eggs please", "eggs"], ["Ande khatam ho gaye", "ande"], ["do kilo aam", "aam"], ["hing chahiye", "hing"], ["अंडे ख़त्म हो गए", "अंडे"], ["Ande bhi daal do, aur do litre doodh", "ande"], ["ande aur doodh chahiye", ""], ["hing khatam aur doodh chahiye", "hing"]])("left out by the AI, still reported: %s", (text, word) => {
  expect(read(text).filter((c) => !c.productId).map((c) => c.heard)).toEqual(word ? [word] : []);
  expect(checkNames([], text)).toEqual(read(text));
});
test("what is already there isn't said twice", () => expect(checkNames([pick(null, "eggs", { amount: 12 })], "Add a dozen eggs please")).toHaveLength(1));
test.each(["accha theek hai", "thank you", "Namaste didi, kaise ho", "bijli ka bill bhar do", "order kar do", "send it", "ande hata do", "cancel karo", "Mehmaan aa rahe hain", ""])("nothing asked for in: %s", (text) => expect(read(text)).toEqual([]));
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
  expect(checkNames([pick("paneer", "paneer")], "kuch bhej do", CART)[0].productId).toBe(null);
  expect(checkNames([pick("milk", "milk", { action: "remove" })], "Sab hata do", CART)[0].productId).toBe(null);
  expect(checkNames([pick("paneer", "ande", { action: "remove" })], "ande hata do", CART)[0].productId).toBe(null);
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
  for (const [heard, english, raw] of [["ande", "eggs", "paneer"], ["ande", "paneer", "paneer"], ["முட்டை", "eggs", "paneer"], ["chana dal", "eggs", "dal"], ["பால்", "milk", "paneer"]] as const)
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
