import { expect, test } from "vitest";
import { P, qty, rs } from "./catalogue";

const total = (lines: [string, number][]) => lines.reduce((sum, [id, packs]) => sum + P[id].pr * packs, 0);

test("16 products", () => expect(Object.keys(P)).toHaveLength(16));

test("the three totals the demo depends on", () => {
  expect(total([["dal", 1], ["paneer", 3]])).toBe(455);
  expect(total([["dal", 1], ["curd", 1]])).toBe(215);
  expect(total([["cashew", 4]])).toBe(1900);
});

test("quantities and rupees read naturally", () => {
  expect(qty("paneer", 3)).toBe("600 g");
  expect(qty("cashew", 4)).toBe("2 kg");
  expect(rs(1900)).toBe("₹1,900");
});
