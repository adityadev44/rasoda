import assert from "node:assert/strict";
import { test } from "vitest";
import { fromShop, trimmed } from "./public";

const raw = (id: string, title: string) => ({ id, title, tags: ["Size_3 Lb"], variants: [{ id: `v${id}`, price: { amount: 999, currency: "CAD" } }] });

test("a product listed many times over is shown once, and the shop's order stands", () => {
  const got = fromShop([raw("1", "Peeled Garlic"), raw("9", "Peeled Garlic"), raw("2", "Garlic Bag"), { junk: true }]);
  assert.deepEqual(got.map((p) => p.name), ["Peeled Garlic", "Garlic Bag"]);
  assert.equal(got[0].pack, "3 Lb");
  assert.equal(got[0].currency, "CAD");
});

test("a product on a snack shelf says which", () => {
  const [a, b] = fromShop([{ ...raw("1", "Goodday Butter"), collections: [{ handle: "biscuits-cookies" }] }, raw("2", "Butter")]);
  assert.equal(a.shelf, "biscuits");
  assert.equal(b.shelf, undefined);
  assert.equal(fromShop([{ ...raw("3", "Far Far Bhindi"), collections: [{ handle: "papad-fryums" }] }])[0].shelf, "namkeens");
});

test("what is kept reads the same as what the shop sent", () => {
  const sent = [{ ...raw("1", "Goodday Butter"), tags: ["Brand_Britannia"], collections: [{ handle: "biscuits" }], description: { html: "long" } }, { junk: true }];
  assert.deepEqual(fromShop(trimmed(sent)), fromShop(sent));
});
