import assert from "node:assert/strict";
import { test } from "vitest";
import { drawing, merge, reply, type FromCook, type Line } from "./shared";

const line = (id: string, packs = 1): Line => ({ id, name: id, dish: "", note: "", packs, product: null });
test("a change replaces the same thing and takes off what was asked", () => {
  assert.deepEqual(merge([line("toor dal"), line("paneer"), line("milk")], [line("dal", 2)], ["paneer"]).map((l) => [l.id, l.packs]), [["milk", 1], ["dal", 2]]);
});

test("she is told only what really reached the cart", () => {
  const p = (variantId: string) => ({ variantId }) as Line["product"];
  const items = [{ ...line("toor dal"), product: p("a") }, { ...line("milk"), product: p("b") }, { ...line("paneer"), product: p("c") }];
  const note = { no: 1, said: "", got: { items } } as unknown as FromCook;
  // Paneer was taken off, and Zepto refused the milk.
  assert.deepEqual(reply(note, items.slice(0, 2), ["a"]), { no: 1, added: ["toor dal"], left: ["milk", "paneer"] });
});
test("she never reads an English name", () => {
  assert.equal(drawing("dragon fruit", "ड्रैगन फ्रूट").hindi, "ड्रैगन फ्रूट");
  assert.equal(drawing("dragon fruit").hindi, "एक और चीज़");
});
