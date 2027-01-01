import assert from "node:assert/strict";
import { test } from "vitest";
import { compare, subjects } from "./compare";
import { products } from "./real";

const p = (name: string, packSize: string, price: number, stock = 5) => ({ name, packSize, price, availableQuantity: stock, isAd: false, productVariantId: name + packSize, storeProductId: name });
test("the thing is read out of the question", () => {
  assert.deepEqual(subjects("which atta should I buy"), ["atta"]);
  assert.deepEqual(subjects("sabse sasta toor dal kaunsa hai"), ["toor dal"]);
  assert.deepEqual(subjects("Aashirvaad atta vs Fortune atta"), ["aashirvaad atta", "fortune atta"]);
  assert.deepEqual(subjects("amul vs mother dairy paneer"), ["amul paneer", "mother dairy paneer"]);
  assert.deepEqual(subjects("paneer vs tofu"), ["paneer", "tofu"]);
  assert.deepEqual(subjects("कौन सा आटा लूँ"), ["atta"]);
  assert.deepEqual(subjects("अमूल या मदर डेयरी पनीर"), ["amul paneer", "mother dairy paneer"]);
  assert.deepEqual(subjects("which is better?"), []);
});
test("platform order is kept, and the sums are right", () => {
  const rows = compare(["atta"], [products([p("A Atta", "1 kg", 6000), p("Out Atta", "1 kg", 1, 0), p("B Atta", "5 kg", 25000), p("Maggi Noodles", "70 g", 100)])]);
  assert.deepEqual(rows.map((r) => [r.product.name, r.note]), [["A Atta", "the shop's first · lowest price · ₹60 per kg"], ["B Atta", "cheapest per kg · ₹50 per kg"]]);
});
