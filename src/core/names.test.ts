import { expect, test } from "vitest";
import type { Change } from "./changes";
import { applyChanges } from "./cart";
import { checkNames, named, unsold } from "./names";
import { MORE } from "./products";

const pick = (productId: string | null, heard: string, more: Partial<Change> = {}): Change => ({ action: "add", productId, heard, amount: null, unit: null, people: null, ...more });

test("every product's own names pass", () => {
  for (const [id, m] of Object.entries(MORE)) for (const a of m.aliases) expect([id, a, named(id, a, `${a} khatam`)]).toEqual([id, a, true]);
});
test.each([["dal", "daal", "Daal do kilo kar do"], ["paneer", "panner", "panner bhi"], ["tomato", "tamataron", "tamataron ka packet"], ["onion", "pyaaz", "Pyaaz khatam"], ["milk", "मिल्क", "मिल्क चाहिए"], ["dal", "toor daal", "toor daal daal do"], ["biscuit", "biskit", "biskit chahiye"], ["curd", "दही", "दही डाल दो"]])("%s from %s", (id, heard, text) => expect(named(id, heard, text)).toBe(true));
test.each([["dal", "ande", "Ande bhi daal do"], ["dal", "daal", "Ande bhi daal do"], ["onion", "ande", "Ande khatam"], ["onion", "anda", "anda khatam"], ["dal", "chana dal", "chana dal khatam"], ["oil", "tea", "tea khatam"], ["oil", "coconut oil", "coconut oil"], ["tea", "chini", "chini khatam"], ["dal", "dalia", "dalia khatam"], ["dish", "eggs", "Add a dozen eggs please"], ["onion", "onion", "Ande khatam ho gaye"], ["curd", "", "dahi"]])("not %s from %s", (id, heard, text) => expect(named(id, heard, text)).toBe(false));

test("eggs and milk adds only milk", () => {
  const text = "Ande bhi daal do, aur do litre doodh";
  for (const wrong of ["dal", "onion", "bread", null]) for (const heard of ["Ande", "Ande bhi daal do"]) {
    const got = applyChanges([], checkNames([pick(wrong, heard), pick("milk", "doodh", { amount: 2, unit: "l" })], text), "owner");
    expect([got.lines.map((l) => [l.productId, l.packs]), got.missing]).toEqual([[["milk", 2]], ["ande"]]);
  }
});
test.each([["Ande", "ande"], ["a dozen eggs please", "eggs"], ["Ande khatam ho gaye", "ande"], ["12 eggs", "eggs"], ["chana dal", "chana dal"], ["दर्जन अंडे", "अंडे"], ["daal do", "daal"], ["", ""], ["do kilo", ""]])("their word in %s", (heard, word) => expect(unsold(heard)).toBe(word));
