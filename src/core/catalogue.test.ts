import { expect, test } from "vitest";
import { P, qty, rs } from "./catalogue";

const total = (lines: [string, number][]) => lines.reduce((sum, [id, packs]) => sum + P[id].pr * packs, 0);

test("100 products, with the design's own 16 first", () => {
  expect(Object.keys(P)).toHaveLength(100);
  expect(Object.keys(P).slice(0, 3)).toEqual(["dal", "paneer", "curd"]);
  for (const [id, p] of Object.entries(P)) expect([id, p.pr > 0, p.u > 0, /[\u0900-\u097f]/.test(p.h), Object.values(p.art).some((v) => /NaN|undefined/.test(String(v)))]).toEqual([id, true, true, true, false]);
});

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
