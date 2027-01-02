import assert from "node:assert/strict";
import { test } from "vitest";
import { choose, products, route, size } from "./real";

const raw = (name: string, packSize: string, price = 10000, more = {}) => ({ name, packSize, price, availableQuantity: 20, isAd: false, productVariantId: name, storeProductId: name, ...more });
test("plain items take the fast lane; dishes and changes don't", () => {
  const got = route("do kilo toor dal aur paneer");
  assert.equal(got.lane, "search");
  assert.deepEqual(got.lane === "search" && got.wants.map((w) => [w.query, w.amount, w.unit]), [["Toor dal", 2, "kg"], ["Paneer", null, null]]);
  for (const t of ["paneer butter masala banana hai", "paneer butter masala for six", "kheer for 4 people", "paneer hata do"]) assert.equal(route(t).lane, "agent", t);
});
test("questions go to compare", () => { for (const t of ["kaunsa atta lena chahiye", "amul vs mother dairy paneer"]) assert.equal(route(t).lane, "compare", t); });
test("the platform's order is kept, and any skip is said", () => {
  const found = products([raw("A", "500 g"), raw("B", "1 kg"), raw("C", "2 kg"), { name: "broken" }]);
  assert.equal(found.length, 3);
  assert.deepEqual([choose({ query: "dal", amount: null, unit: null }, found).product?.name, choose({ query: "dal", amount: null, unit: null }, found).skipped], ["A", 0]);
  const two = choose({ query: "dal", amount: 2, unit: "kg" }, found);
  assert.deepEqual([two.product?.name, two.packs, two.note], ["C", 1, "skipped 2 above it"]);
  const cream = products([raw("L", "1 ltr"), raw("S", "200 ml")]);
  assert.equal(choose({ query: "cream", amount: 180, unit: "ml" }, cream).product?.name, "S");
  assert.equal(choose({ query: "dal", amount: 3, unit: "kg" }, found).packs, 6);
  assert.equal(choose({ query: "dal", amount: 1, unit: null }, products([raw("A", "1 kg", 1, { availableQuantity: 0 })])).note, "not in stock");
  assert.deepEqual(size("900 g - 1 kg"), { n: 900, kind: "g" });
  assert.deepEqual(size("2 x 100 g"), { n: 200, kind: "g" });
  assert.deepEqual(size("1 pc (400 g - 600 g)", "g"), { n: 400, kind: "g" });
});

test("two things joined by 'and' are both searched for, known or not", () => {
  const got = route("maggi aur coffee");
  assert.equal(got.lane === "search" && got.wants.length, 2);
  const polite = route("doodh, please");
  assert.equal(polite.lane === "search" && polite.wants.length, 1);
});

test("the words said with a thing are kept, and packs are counted", () => {
  const wants = (t: string) => { const r = route(t); return r.lane === "search" ? r.wants.map((w) => [w.query, w.extra, w.amount, w.unit]) : r.lane; };
  assert.deepEqual(wants("organic toor dal"), [["Toor dal", "organic", null, null]]);
  assert.deepEqual(wants("amul butter aur 2 packets maggi"), [["Butter", "amul", null, null], ["maggi", undefined, 2, "pack"]]);
  assert.deepEqual(wants("mujhe do kilo toor dal chahiye"), [["Toor dal", undefined, 2, "kg"]]);
});
test("a weight too big for ten small packs takes a bigger one", () => {
  const found = products([raw("small", "2 Lb"), raw("mid", "4 Lb")]);
  const got = choose({ query: "atta", amount: 10, unit: "kg" }, found);
  assert.deepEqual([got.product?.name, got.packs], ["mid", 6]);
});

test("a pack sold by weight with no size stated is not passed over", () => {
  assert.equal(choose({ query: "tomato", amount: 480, unit: "g" }, products([raw("Roma", "Per LB"), raw("Chutney", "283 g")])).product?.name, "Roma");
});

test("one item with a price limit is a choice between packs", () => {
  for (const said of ["paneer under ₹200", "show me paneer under 200", "200 rupaye se kam paneer"]) assert.equal(route(said).lane, "compare", said);
  assert.equal(route("milk and bread under 500").lane, "search");
});

test("when every pack is too big, the smallest", () => {
  assert.equal(choose({ query: "onion", amount: 240, unit: "g" }, products([raw("Five", "5 Lb"), raw("Two", "2 Lb")])).product?.name, "Two");
});
