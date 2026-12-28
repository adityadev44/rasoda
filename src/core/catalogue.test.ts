import { expect, test } from "vitest";
import { P, qty, rs } from "./catalogue";

const total = (lines: [string, number][]) => lines.reduce((sum, [id, packs]) => sum + P[id].pr * packs, 0);

test("108 products, with the design's own 16 first", () => {
  expect(Object.keys(P)).toHaveLength(108);
  expect(Object.keys(P).slice(0, 3)).toEqual(["dal", "paneer", "curd"]);
  for (const [id, p] of Object.entries(P)) expect([id, p.pr > 0, p.u > 0, /[\u0900-\u097f]/.test(p.h), Object.values(p.art).some((v) => /NaN|undefined/.test(String(v)))]).toEqual([id, true, true, true, false]);
});

test("small packs look like the big ones, and non-veg is last, with its mark", () => {
  for (const id of ["milk", "bread", "atta"]) expect([P[`${id}small`].art, P[`${id}small`].h]).toEqual([P[id].art, P[id].h]);
  expect(Object.keys(P).slice(-5)).toEqual(["egg", "chicken", "mutton", "fish", "prawns"]);
  expect(Object.keys(P).filter((id) => P[id].mark)).toEqual(["egg", "chicken", "mutton", "fish", "prawns"]);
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
