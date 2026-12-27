import { expect, test } from "vitest";
import { decide, type AlwaysRule } from "./trust";

const rule: AlwaysRule = { productId: "dal", maxPacks: 1, maxPrice: 170, minDaysBetween: 7 };
const dal = (packs = 1) => ({ productId: "dal", packs, reason: "" });
const last = { dal: "2026-12-27" };

test("sends dal after 7 days with a rule", () => expect(decide([dal()], [rule], last, "2027-01-03")).toBe("send"));
test("asks with no rule", () => expect(decide([dal()], [], last, "2027-01-03")).toBe("ask"));
test("asks for too many packs", () => expect(decide([dal(2)], [rule], last, "2027-01-03")).toBe("ask"));
test("asks sooner than 7 days", () => expect(decide([dal()], [rule], last, "2027-01-02")).toBe("ask"));
test("asks when the price rose more than 10%", () => {
  expect(decide([dal()], [{ ...rule, maxPrice: 154 }], last, "2027-01-03")).toBe("ask"); // 169.4 allowed
  expect(decide([dal()], [{ ...rule, maxPrice: 155 }], last, "2027-01-03")).toBe("send"); // 170.5 allowed
});
test("asks for a mixed order", () => expect(decide([dal(), { productId: "paneer", packs: 1, reason: "" }], [rule], last, "2027-01-03")).toBe("ask"));
test("asks for an empty order or an unknown item", () => {
  expect(decide([], [rule], last, "2027-01-03")).toBe("ask");
  expect(decide([{ productId: "hing", packs: 1, reason: "" }], [{ ...rule, productId: "hing" }], {}, "2027-01-03")).toBe("ask");
});
