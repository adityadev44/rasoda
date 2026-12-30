import { describe as group, expect, test } from "vitest";
import { applyChanges } from "./cart";
import type { Change } from "./changes";
import { cookNext, cookStart } from "./cook";
import { atHome } from "./names";
import { WHICH_DISH, fresh, live, next, phrase, type Event } from "./home";
import { asksForDish, noDish, shopping, withDish, type Recipe } from "./recipe";

const item = (productId: string, amount: number, main = false, unit: "g" | "ml" | "piece" = "g") => ({ productId, amount, unit, main });
const PBM: Recipe = { dishes: [{ name: "paneer butter masala", count: 6, of: "people", lacks: "cream", items: [item("paneer", 100, true), item("butter", 10, true), item("tomato", 60, true), item("onion", 50), item("ginger", 3), item("cashew", 8), item("oil", 7, false, "ml"), item("garammasala", 1)] }] };
const add = (productId: string, more = {}): Change => ({ action: "add", productId, heard: productId, amount: null, unit: null, people: null, ...more });
const said = (text: string, changes: Change[]): Event => ({ type: "understood", text, changes, how: "ai", heardBy: "", model: "", costPaise: 0 });

group("a dish", () => {
  test("is noticed in the ways people say it, and not when they only shop", () => {
    for (const t of ["I want to make paneer butter masala for 6 people", "paneer butter masala banana hai, 6 log", "mujhe lauki ki sabzi banani hai aur 4 rotiyan banani hai", "मुझे क्या कहते हैं मुझे लौकी की सब्जी बनानी है और 4 रोटियां बनानी है उसके लिए क्या क्या ऐड करना चाहिए", "aaj kheer bana rahi hoon", "poha ke liye kya kya chahiye", "chole bhature ka saaman daal do", "what ingredients do I need for dal tadka", "बिरयानी पकानी है", "we are making pulao tonight"]) expect([t, asksForDish(t)]).toEqual([t, true]);
    for (const t of ["dal khatam", "banana chahiye", "do banana daal do", "make it two kilos", "make dal 2 kg", "paneer ek kilo bana do", "4 logon ke liye paneer", "Bhaiya ne haan bola hai, do kilo kaju", "केला चाहिए", "Paneer hata do, dahi daal do", "bartan ka sabun khatam"]) expect([t, asksForDish(t)]).toEqual([t, false]);
  });
  test("becomes whole packs, with basics and dear extras only named", () => {
    const got = shopping(PBM);
    expect(got.filter((c) => c.productId && !c.check).map((c) => [c.productId, c.amount])).toEqual([["paneer", 3], ["butter", 1], ["tomato", 1], ["onion", 1], ["ginger", 1]]);
    expect(got.filter((c) => c.check).map((c) => c.productId)).toEqual(["cashew", "oil", "garammasala"]);
    expect(got.every((c) => c.productId)).toBe(true); // Nobody named cream, and the dish works without it.
    expect(got[0].dish).toBe("paneer butter masala, 6 people");
  });
  test("adds up two dishes, and a wild amount is held down", () => {
    const two = shopping({ dishes: [
      { name: "lauki ki sabzi", count: 4, of: "people", lacks: "chicken", items: [item("lauki", 0.25, true, "piece"), item("onion", 150)] },
      { name: "roti", count: 4, of: "pieces", lacks: "water", items: [item("atta", 30, true), item("onion", 150), item("soap", 1, true, "piece"), item("gold", 5, true)] },
    ] });
    expect(two.map((c) => [c.productId, c.amount, c.dish])).toEqual([["lauki", 1, "lauki ki sabzi, 4 people"], ["onion", 1, "lauki ki sabzi, 4 people and 4 roti"], ["attasmall", 1, "4 roti"]]);
    const wild = shopping({ dishes: [{ name: "dal", count: 2, of: "people", lacks: null, items: [item("dal", 90000, true), item("onion", 8, false, "piece"), item("salt", -4)] }] });
    expect(wild.map((c) => [c.productId, c.amount])).toEqual([["dal", 1], ["onion", 1]]);
  });
  test("has meat, fish and eggs only when she names them", () => {
    const dish = (name: string, ...items: ReturnType<typeof item>[]): Recipe => ({ dishes: [{ name, count: 4, of: "people", lacks: null, items }] });
    const ids = (r: Recipe, text: string) => shopping(r, null, [], text).map((c) => [c.productId, c.amount]);
    expect(ids(dish("chicken curry", item("chicken", 180, true), item("onion", 50)), "chicken curry banani hai")).toEqual([["chicken", 2], ["onion", 1]]);
    expect(ids(dish("biryani", item("chicken", 180, true), item("rice", 75, true)), "biryani banani hai")).toEqual([["rice", 1]]);
    expect(ids(dish("biryani", item("chicken", 180, true), item("rice", 75, true)), "चिकन बिरयानी बनानी है")).toEqual([["chicken", 2], ["rice", 1]]);
    expect(ids(dish("cake", item("egg", 1, false, "piece"), item("maida", 50, true)), "cake banana hai")).toEqual([["maida", 1]]);
    expect(ids(dish("omelette", item("egg", 2, true, "piece")), "omelette banana hai")).toEqual([["egg", 2]]);
  });
  test("buys the pack that fits, and none if either size is in the cart", () => {
    const tea: Recipe = { dishes: [{ name: "roti", count: 4, of: "pieces", lacks: null, items: [item("atta", 30, true)] }] };
    expect(withDish([], shopping(tea), [], [{ productId: "atta" }])).toEqual([]);
    expect(withDish([], shopping(tea), [], []).map((c) => c.productId)).toEqual(["attasmall"]);
  });
  test("something the AI names twice in one dish is bought once", () => {
    const twice: Recipe = { dishes: [{ name: "dal tadka", count: 2, of: "people", lacks: null, items: [item("dal", 50, true), item("tomato", 0), item("tomato", 60), item("onion", 1, false, "piece"), item("onion", 1, false, "piece")] }] };
    expect(shopping(twice).map((c) => [c.productId, c.amount])).toEqual([["dal", 1], ["tomato", 1], ["onion", 1]]);
  });
  test("sambar gets no chickpeas or rice, unless she named them", () => {
    const sambar: Recipe = { dishes: [{ name: "sambar", count: 4, of: "people", lacks: null, items: [item("dal", 50, true), item("chole", 60, true), item("rice", 75), item("tomato", 60)] }] };
    const ids = (text: string, r = sambar) => shopping(r, null, [], text).map((c) => c.productId).sort();
    expect(ids("sambar banana hai")).toEqual(["dal", "tomato"]);
    expect(ids("sambar aur chawal banana hai")).toEqual(["dal", "rice", "tomato"]);
    expect(ids("idli sambar banana hai", { dishes: [{ ...sambar.dishes[0], name: "idli sambar" }] })).toEqual(["dal", "rice", "tomato"]);
    expect(ids("chole banane hain", { dishes: [{ ...sambar.dishes[0], name: "chole" }] })).toContain("chole");
  });
  test("cooks for four when no number was said", () => {
    const one: Recipe = { dishes: [{ name: "kheer", count: 1, of: "people", lacks: null, items: [item("milk", 200, true, "ml"), item("almond", 10), item("cardamom", 1)] }] };
    expect(shopping(one)[0].dish).toBe("kheer, 4 people");
    expect(shopping(one, 10).map((c) => [c.productId, c.amount, !!c.check])).toEqual([["milk", 2, false], ["almond", 1, true], ["cardamom", 1, true]]);
    expect(shopping(one, 1)[0].dish).toBe("kheer, 1 person");
  });
  test("is not fooled when the AI gives the amount for everyone", () => {
    const all = { dishes: [{ ...PBM.dishes[0], items: PBM.dishes[0].items.map((i) => ({ ...i, amount: i.amount * 6 })) }] };
    const packs = Object.fromEntries(shopping(all, 6).map((c) => [c.productId, c.amount]));
    expect(packs).toMatchObject({ paneer: 3, butter: 1, tomato: 1, onion: 1, ginger: 1 });
    expect(shopping(all, 6).filter((c) => c.check).map((c) => c.productId)).toEqual(["cashew", "oil", "garammasala"]);
  });
  test("says when the main thing isn't sold, and puts nothing in its place", () => {
    const got = shopping({ dishes: [{ name: "crab curry", count: null, of: null, lacks: "Crab", items: [item("brinjal", 200, true), item("onion", 50), item("oil", 10, false, "ml")] }] });
    expect(got.map((c) => [c.productId ?? c.heard, !!c.check])).toEqual([["onion", false], ["oil", true], ["crab", false]]);
  });
  test("believes the number she said, and what she has at home", () => {
    const kheer: Recipe = { dishes: [{ name: "kheer", count: 1, of: "people", lacks: null, items: [item("milk", 200, true, "ml"), item("rice", 15, true), item("sugar", 25)] }] };
    expect(shopping(kheer, 10, ["rice"]).map((c) => [c.productId, c.amount, c.check, c.dish])).toEqual([["milk", 2, undefined, "kheer, 10 people"], ["sugar", 1, undefined, "kheer, 10 people"]]);
    expect(atHome("aloo paratha banana hai 3 log, aloo ghar pe hai")).toEqual(["potato"]);
    expect(atHome("घर पर प्याज है, और दूध चाहिए")).toEqual(["onion"]);
    expect(atHome("प्याज घर पर है, और दूध चाहिए")).toEqual(["onion"]);
    for (const no of ["aloo ghar pe nahi hai", "आलू घर पर नहीं है", "aloo khatam"]) expect(atHome(no)).toEqual([]);
    expect(withDish([add("potato"), add("milk")], shopping(kheer), ["potato"]).some((c) => c.productId === "potato")).toBe(false);
  });
  test("keeps what else was asked for, once", () => {
    expect(withDish([add("milk"), add("paneer"), add("oil"), { ...add(""), productId: null, heard: "masala" }], shopping(PBM)).filter((c) => c.productId === "milk" || c.productId === "paneer" || c.heard === "masala").map((c) => [c.productId, c.amount])).toEqual([["paneer", 3], ["milk", null]]);
    expect(withDish([add("milk")], [])).toEqual([add("milk")]);
  });
  test("counts what is in the cart already", () => {
    const got = applyChanges([{ productId: "paneer", packs: 1, reason: "" }, { productId: "tomato", packs: 1, reason: "" }, { productId: "oil", packs: 1, reason: "" }], shopping(PBM), "owner");
    expect(got.lines.slice(0, 2).map((l) => l.packs)).toEqual([3, 1]);
    expect([got.changed, got.check]).toEqual([["paneer"], ["cashew", "garammasala"]]);
  });
  test("on Kokilaben's phone: why each thing is there, and what to check", () => {
    const s = next(fresh("2026-12-28"), said("paneer butter masala banana hai, chhe log", shopping(PBM)));
    expect(live(s).find((l) => l.productId === "tomato")).toMatchObject({ packs: 1, reason: "For paneer butter masala, 6 people" });
    expect(s.msg).toBe("Check you have cashews, oil and garam masala. If not, say");
    expect(phrase(s)).toBe("Kaju, tel aur garam masala daal do");
    expect(s.said[0].understood).toBe("paneer butter masala, 6 people: paneer, butter, tomatoes, onions and ginger");
    expect(next(s, { type: "msgSettled" }).check).toEqual([]);
  });
  test("on Rashi's phone: the list, what to look for, and longer to hear it", () => {
    const s = cookNext(cookStart(), { type: "heard", said: { text: "paneer butter masala banana hai", changes: shopping(PBM), source: "ai", model: "", heardBy: "", costPaise: 0 } });
    expect([s.step, s.ids.length, s.missing, s.check, s.left, s.total]).toEqual(["check", 5, [], ["cashew", "oil", "garammasala"], 10, 10]);
  });
});

test("a taste is not a dish", () => {
  for (const t of ["teekha banana hai", "तीखा बनाना है।", "आज कुछ मीठा बनाना है", "kuch teekha banana hai", "khana banana hai", "sabzi banani hai 4 log ke liye", "I want to make something spicy"]) expect([t, noDish(t)]).toEqual([t, true]);
  for (const t of ["sambar banana hai", "lauki ki sabzi banani hai", "teekhi paneer sabzi banani hai", "meetha mein kheer banana hai", "4 roti banana hai", "teekha banana hai aur doodh khatam", "तीखा पोहा बनाना है", "mirch khatam"]) expect([t, noDish(t)]).toEqual([t, false]);
  const said = { text: "तीखा बनाना है।", changes: [], source: "matcher" as const, model: "", heardBy: "", costPaise: 0 };
  expect(cookNext(cookStart(), { type: "heard", said }).step).toBe("dish");
  expect(next(fresh("2026-12-30"), { type: "understood", text: "teekha banana hai", changes: [], how: "matcher", heardBy: "", model: "", costPaise: 0 }).msg).toBe(WHICH_DISH);
});
