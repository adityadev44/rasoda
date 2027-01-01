import assert from "node:assert/strict";
import { test } from "vitest";
import { fromShop } from "./public";

const raw = (id: string, title: string) => ({ id, title, tags: ["Size_3 Lb"], variants: [{ id: `v${id}`, price: { amount: 999, currency: "CAD" } }] });

test("a product listed many times over is shown once, and the shop's order stands", () => {
  const got = fromShop([raw("1", "Peeled Garlic"), raw("9", "Peeled Garlic"), raw("2", "Garlic Bag"), { junk: true }]);
  assert.deepEqual(got.map((p) => p.name), ["Peeled Garlic", "Garlic Bag"]);
  assert.equal(got[0].pack, "3 Lb");
  assert.equal(got[0].currency, "CAD");
});
