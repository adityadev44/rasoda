import { expect, test } from "vitest";
import { applyChanges } from "@/core/cart";
import { FIRST_NOTE } from "@/core/first-note";
import { fresh, load, next, save } from "@/core/home";
import { how } from "./how";

const start = fresh("2026-12-27");
const change = { action: "add" as const, productId: "curd", heard: "dahi", amount: null, unit: null, people: null };

test("the saved reading of Rashi's first note gives the first card", () => {
  expect(applyChanges([], FIRST_NOTE.changes, "cook").lines).toEqual(start.lines.map(({ productId, packs, reason }) => ({ productId, packs, reason })));
  expect(FIRST_NOTE.costPaise).toBeGreaterThan(0);
});
test("the sheet says it was read earlier, by which models, and for how much", () => {
  const { note, rows } = how(start), cost = `₹${(FIRST_NOTE.costPaise / 100).toFixed(2)}`;
  expect(note).toBe(`Rashi's note was read earlier. ${FIRST_NOTE.heardBy} heard it and ${FIRST_NOTE.model} understood it, for ${cost}.`);
  expect(rows.slice(0, 2)).toEqual([{ k: "Rashi said", v: FIRST_NOTE.text }, { k: "AI understood", v: "Toor dal, and paneer for 6 people" }]);
  expect(how(load(save(start))!)).toEqual(how(start));
});
test("her own change is kept apart from it", () => {
  const s = next(start, { type: "understood", text: "dahi daal do", changes: [change], how: "ai", heardBy: "saaras:v4", model: "sarvam-105b", costPaise: 3 });
  expect(how(s).note).toMatch(/read earlier\..*Your change was read live\. saaras:v4 heard it\. sarvam-105b understood it\. Measured AI cost of your change: ₹0\.03\.$/);
});
test("the other saved notes still claim no model and no cost", () => {
  expect(how(fresh("2026-12-27", "cashews")).note).toBe("Rashi's note is a saved example. It was read earlier. AI cost for this order: ₹0.");
});
