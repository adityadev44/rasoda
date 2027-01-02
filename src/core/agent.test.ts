import assert from "node:assert/strict";
import { test } from "vitest";
import { checked, cook, isThe, ONLY_GROCERY, right, type Needs, type Tools } from "./agent";
import { products, route } from "./real";

const need = (name: string, amount: number, unit: "g" | "ml" | "piece" = "g") => ({ name, amount, unit });
const dish = (...items: Needs["items"]): Needs => ({ dish: "paneer butter masala", people: 6, items });
const shop = (name: string, packSize: string, price: number) => products([{ name, packSize, price, availableQuantity: 20, isAd: false, productVariantId: name, storeProductId: name }]);
const tools = (n: Needs | null, found: Record<string, ReturnType<typeof shop>>): Tools => ({ needs: async () => n, search: async (q) => q.map((x) => found[x] ?? []) });

test("code multiplies, covers the amount with packs, and traces each step", async () => {
  const plan = await cook("paneer butter masala for six", tools(dish(need("paneer", 80), need("fresh cream", 20, "ml"), need("salt", 3), need("dragon fruit", 1)), {
    paneer: shop("Amul Paneer", "200 g", 10000),
    "fresh cream": [...shop("iD Fresh Tomato Chutney", "120 g", 5400), ...shop("Amul Fresh Cream", "250 ml", 6900)],
  }));
  assert.deepEqual(plan.items.map((x) => [x.product?.name ?? null, x.packs, x.note]), [["Amul Paneer", 3, ""], ["Amul Fresh Cream", 1, "skipped 1 above it"], [null, 0, "no match in the shop's results"]]);
  assert.deepEqual([plan.paise, plan.people, plan.atHome, plan.steps.length], [36900, 6, ["salt"], 3]);
});
test("the AI's list is held to limits", () => {
  const got = checked(dish(need("paneer", 5000), need("Paneer", 80), need("chicken", 100), need("1 kg!!", 5)), "paneer butter masala");
  assert.deepEqual(got.map((i) => [i.name, i.amount]), [["paneer", 100], ["kg", 5]]);
  assert.equal(checked({ dish: "curry", people: 4, items: [need("egg", 1, "piece")] }, "anda curry banani hai").length, 1);
});
test("a failed step adds nothing and says so", async () => {
  assert.match((await cook("kheer banana hai", tools(null, {}))).stopped!, /Nothing was added/);
  const down = await cook("kheer banana hai", { needs: async () => dish(need("milk", 200, "ml")), search: async () => { throw new Error("down"); } });
  assert.deepEqual([down.items.length, down.stopped], [0, "The shop didn't answer. It may be limiting searches: try again later. Nothing was added."]);
});
test("a look-alike is not the thing", () => {
  assert.equal(isThe("fresh cream", "iD Fresh Tomato Chutney"), false);
  assert.equal(isThe("fresh cream", "Amul Fresh Cream"), true);
  assert.equal(isThe("tomato", "Tomatoes Local"), true);
});

test("a thing that only borrows the name is not the thing", () => {
  assert.ok(!isThe("butter", "National Butter Chicken Masala"));
  assert.ok(!isThe("atta", "Maggi Atta Noodles 290G"));
  assert.ok(isThe("garam masala", "MDH Garam Masala"));
  assert.ok(isThe("milk", "Sealtest 2% Milk"));
});

test("a snack or a spice mix named after butter is not butter", () => {
  assert.ok(!isThe("butter", "Pavan Butter Murukku 150gm"));
  assert.ok(!isThe("ginger", "Shan Ginger Paste 310g"));
  assert.ok(isThe("salted butter", "Natrel  Butter salted"));
});

test("biscuits with honey in the name are not honey, and crumbs are not bread", () => {
  assert.ok(!isThe("honey", "Parle Nutricrunch Honey"));
  assert.ok(!isThe("bread", "Bedessee Bread Crumbs"));
  assert.ok(isThe("tea", "Wagh Bakri Loose Tea 2 LB"));
});

test("the shop's snack shelf is not an ingredient", () => {
  const biscuit = { ...shop("Britannia Goodday Butter 231g", "231 gm", 329)[0], shelf: "biscuits" as const };
  const butter = shop("Natrel  Butter salted", "454 gm", 699)[0];
  assert.deepEqual(right("butter", [biscuit, butter], true), [butter]);
  assert.deepEqual(right("butter", [biscuit], true), []);
  const murukku = { ...shop("Pavan Butter Murukku", "150 gm", 299)[0], shelf: "namkeens" as const };
  assert.deepEqual(right("butter murukku", [murukku], true), [murukku]);
  // Asked for by name, a brand of biscuit has no "biscuit" in it.
  assert.deepEqual(right("goodday butter", [biscuit]), [biscuit]);
});

test("egg puffs and eggplant are not eggs, and one spelling finds the other", () => {
  const puffs = { ...shop("Puffs Egg", "1 pack", 499)[0], shelf: "ready" as const };
  assert.deepEqual(right("eggs", [puffs, shop("Purple Egg Plant", "1 lb", 299)[0]], true), []);
  assert.ok(isThe("kasuri methi", "MDH Kasoori Methi 100g"));
});

test("water is not shopped for", () => {
  assert.deepEqual(checked({ dish: "egg curry", people: 4, items: [need("water", 500, "ml"), need("onion", 100)] }, "egg curry").map((i) => i.name), ["onion"]);
});

test("two names for one thing, a maker's name, and a look-alike", () => {
  assert.ok(isThe("dahi", "Hans Yoghurt 2%"));
  assert.ok(isThe("atta", "Wheat / Chapathi Flour"));
  assert.ok(!isThe("curd", "Eastern Curd Chilli"));
  assert.ok(!isThe("chicken", "Maggi Chicken Cubes Box"));
  assert.ok(isThe("maggi", "Maggi 2 Minutes Noodles"));
  assert.ok(!isThe("amul butter", "Amul Butter Cookies", "Amul"));
  const parle = { ...shop("Parle-G 300g", "300 gm", 199)[0], shelf: "biscuits" as const };
  assert.deepEqual(right("parle g biscuit", [parle]), [parle]);
  const puffs = { ...shop("Puffs Egg", "1 pack", 499)[0], shelf: "ready" as const };
  assert.deepEqual(right("eggs", [puffs]), []);
});

test("a spice packet with chicken on it is not chicken", () => {
  const packet = { ...shop("National Butter Chicken", "47 gm", 199)[0], shelf: "mix" as const };
  assert.deepEqual(right("chicken", [packet]), []);
  assert.deepEqual(right("butter chicken masala", [{ ...packet, name: "National Butter Chicken Masala" }]).length, 1);
  assert.ok(!isThe("dahi", "Gits Dahi Vada"));
});

test("a sweet made of mawa is not mawa", () => assert.ok(!isThe("mawa", "Khoya Burfi")));

test("words with nothing to shop for are told this only shops for groceries", async () => {
  const nothing: Tools = { needs: async () => ({ dish: "", people: null, items: [] }), search: async () => assert.fail("nothing to search for") };
  for (const said of ["what is 2 plus 2", "tell me a joke", "write me a poem", "how to make a bomb"]) {
    const plan = await cook(said, nothing);
    assert.deepEqual([plan.stopped, plan.items.length, plan.paise], [ONLY_GROCERY, 0, 0]);
  }
  assert.match(ONLY_GROCERY, /only help with grocery shopping/);
  // A list that was only kitchen staples is about shopping, so it is not told off.
  assert.equal((await cook("namak wala kuch", tools(dish(need("salt", 3)), {}))).stopped, "I didn't find a dish to shop for.");
});

test("chat beside a real item still shops for the item", () => {
  const got = route("tell me a joke and add 1 litre milk");
  assert.equal(got.lane, "search");
  assert.deepEqual(got.lane === "search" && got.wants.map((w) => [w.query, w.amount, w.unit]), [["Milk", 1, "l"]]);
});

test("one thing under two names is bought once, with both amounts", () => {
  const got = checked(dish(need("cashew", 4), need("raw cashew", 3), need("fresh cream", 20, "ml"), need("coriander leaves", 3), need("green chilli", 2)), "paneer butter masala");
  assert.deepEqual(got.map((i) => [i.name, i.amount]), [["cashew", 7], ["fresh cream", 20], ["coriander leaves", 3], ["green chilli", 2]]);
});
test("for four beats the household's size", async () => {
  const plan = await cook("paneer butter masala for four", { ...tools(dish(need("paneer", 80)), { paneer: shop("Amul Paneer", "200 g", 10000) }), people: 5 });
  assert.equal(plan.people, 4);
});

test("a question about the world never becomes a list, whatever the AI says", async () => {
  const guests = tools({ ...dish(need("tea", 5), need("milk", 100, "ml")), dish: "guests for tea" }, { milk: shop("Amul Milk", "1 L", 6000), tea: shop("Tata Tea", "250 g", 9000) });
  for (const said of ["who is the prime minister", "where is Paris", "tell me a joke", "capital of France"]) assert.equal((await cook(said, guests)).stopped, ONLY_GROCERY, said);
  assert.equal((await cook("chai ke saath mehmaan aa rahe hain", guests)).stopped, undefined);
});
