import { describe as group, expect, test } from "vitest";
import { applyChanges } from "./cart";
import type { Change } from "./changes";
import { cookNext, cookStart } from "./cook";
import { fresh, live, next, phrase, type Event } from "./home";
import { asksForDish, shopping, withDish, type Recipe } from "./recipe";

const PBM: Recipe = { dishes: [{ name: "paneer butter masala", count: 6, of: "people", notSold: ["cream"], items: [
  { productId: "paneer", amount: 600, unit: "g", main: true }, { productId: "butter", amount: 60, unit: "g", main: true }, { productId: "tomato", amount: 600, unit: "g", main: true }, { productId: "onion", amount: 300, unit: "g", main: false },
  { productId: "ginger", amount: 20, unit: "g", main: false }, { productId: "cashew", amount: 50, unit: "g", main: false }, { productId: "oil", amount: 40, unit: "ml", main: false }, { productId: "garammasala", amount: 5, unit: "g", main: false },
] }] };
const add = (productId: string, more = {}): Change => ({ action: "add", productId, heard: productId, amount: null, unit: null, people: null, ...more });
const said = (text: string, changes: Change[]): Event => ({ type: "understood", text, changes, how: "ai", heardBy: "", model: "", costPaise: 0 });

group("a dish", () => {
  test("is noticed in the ways people say it, and not when they only shop", () => {
    for (const t of ["I want to make paneer butter masala for 6 people", "paneer butter masala banana hai, 6 log", "mujhe lauki ki sabzi banani hai aur 4 rotiyan banani hai", "मुझे क्या कहते हैं मुझे लौकी की सब्जी बनानी है और 4 रोटियां बनानी है उसके लिए क्या क्या ऐड करना चाहिए", "aaj kheer bana rahi hoon", "poha ke liye kya kya chahiye", "chole bhature ka saaman daal do", "what ingredients do I need for dal tadka", "बिरयानी पकानी है", "we are making pulao tonight"]) expect([t, asksForDish(t)]).toEqual([t, true]);
    for (const t of ["dal khatam", "banana chahiye", "do banana daal do", "make it two kilos", "make dal 2 kg", "paneer ek kilo bana do", "4 logon ke liye paneer", "Bhaiya ne haan bola hai, do kilo kaju", "केला चाहिए", "Paneer hata do, dahi daal do", "bartan ka sabun khatam"]) expect([t, asksForDish(t)]).toEqual([t, false]);
  });
  test("becomes whole packs, with basics and dear extras only named", () => {
    const got = shopping(PBM);
    expect(got.filter((c) => c.productId && !c.check).map((c) => [c.productId, c.amount])).toEqual([["paneer", 3], ["butter", 1], ["tomato", 2], ["onion", 1], ["ginger", 1]]);
    expect(got.filter((c) => c.check).map((c) => c.productId)).toEqual(["cashew", "oil", "garammasala"]);
    expect(got.at(-1)).toMatchObject({ productId: null, heard: "cream" });
    expect(got[0].dish).toBe("paneer butter masala, 6 people");
  });
  test("adds up two dishes, and a wild amount is held down", () => {
    const two = shopping({ dishes: [
      { name: "lauki ki sabzi", count: 4, of: "people", notSold: [], items: [{ productId: "lauki", amount: 1, unit: "piece", main: true }, { productId: "onion", amount: 600, unit: "g", main: false }] },
      { name: "roti", count: 4, of: "pieces", notSold: ["water!"], items: [{ productId: "atta", amount: 120, unit: "g", main: true }, { productId: "onion", amount: 600, unit: "g", main: false }, { productId: "soap", amount: 1, unit: "piece", main: true }, { productId: "gold", amount: 5, unit: "g", main: true }] },
    ] });
    expect(two.filter((c) => c.productId).map((c) => [c.productId, c.amount, c.dish])).toEqual([["lauki", 1, "lauki ki sabzi, 4 people"], ["onion", 2, "lauki ki sabzi, 4 people and 4 roti"], ["atta", 1, "4 roti"]]);
    const wild = shopping({ dishes: [{ name: "dal", count: 2, of: "people", notSold: [], items: [{ productId: "dal", amount: 90000, unit: "g", main: true }, { productId: "onion", amount: 8, unit: "piece", main: false }, { productId: "salt", amount: -4, unit: "g", main: false }] }] });
    expect(wild.map((c) => [c.productId, c.amount])).toEqual([["dal", 1], ["onion", 1]]);
  });
  test("keeps what else was asked for, once", () => {
    expect(withDish([add("milk"), add("paneer"), add("oil"), { ...add(""), productId: null, heard: "masala" }], shopping(PBM)).filter((c) => c.productId === "milk" || c.productId === "paneer" || c.heard === "masala").map((c) => [c.productId, c.amount])).toEqual([["paneer", 3], ["milk", null]]);
    expect(withDish([add("milk")], [])).toEqual([add("milk")]);
  });
  test("counts what is in the cart already", () => {
    const got = applyChanges([{ productId: "paneer", packs: 3, reason: "" }, { productId: "tomato", packs: 1, reason: "" }, { productId: "oil", packs: 1, reason: "" }], shopping(PBM), "owner");
    expect(got.lines.slice(0, 2).map((l) => l.packs)).toEqual([3, 2]);
    expect([got.changed, got.check]).toEqual([["tomato"], ["cashew", "garammasala"]]);
  });
  test("on Kokilaben's phone: why each thing is there, and what to check", () => {
    const s = next(fresh("2026-12-28"), said("paneer butter masala banana hai, chhe log", shopping(PBM)));
    expect(live(s).find((l) => l.productId === "tomato")).toMatchObject({ packs: 2, reason: "For paneer butter masala, 6 people" });
    expect(s.msg).toBe("We don't have cream yet. Check you have cashews, sunflower oil and garam masala. If not, say");
    expect(phrase(s)).toBe("Cashews, Sunflower oil aur Garam masala daal do");
    expect(s.said[0].understood).toBe("paneer butter masala, 6 people: paneer, butter, tomatoes, onions and ginger");
    expect(next(s, { type: "msgSettled" }).check).toEqual([]);
  });
  test("on Rashi's phone: the list, what to look for, and longer to hear it", () => {
    const s = cookNext(cookStart(), { type: "heard", said: { text: "paneer butter masala banana hai", changes: shopping(PBM), source: "ai", model: "", heardBy: "", costPaise: 0 } });
    expect([s.step, s.ids.length, s.missing, s.check, s.left, s.total]).toEqual(["check", 5, ["cream"], ["cashew", "oil", "garammasala"], 10, 10]);
  });
});
