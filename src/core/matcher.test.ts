import { describe, expect, test } from "vitest";
import { applyChanges, total, type Line } from "./cart";
import { match } from "./matcher";
import { decide } from "./trust";

const L = (productId: string, packs: number, reason = ""): Line => ({ productId, packs, reason });
const first = [L("dal", 1, "Your usual"), L("paneer", 3, "For 6 people")];
const say = (text: string, lines = first, who: "owner" | "cook" = "owner") => applyChanges(lines, match(text), who).lines.map((l) => [l.productId, l.packs]);

describe("the PRD's phrases, in both scripts", () => {
  test.each(["Paneer hata do, dahi daal do", "paneer hata do dahi daal do", "paneer hata do dahi dal do", "पनीर हटा दो, दही डाल दो", "पनीर हटा दो दही दाल दो", "Remove paneer, add curd", "remove paneer and add dahi", "Dahi daal do aur paneer hata do"])("%s", (text) => {
    const { lines } = applyChanges(first, match(text), "owner");
    expect(lines.map((l) => [l.productId, l.packs])).toEqual([["dal", 1], ["curd", 1]]);
    expect(total(lines)).toBe(215);
  });
  test.each(["Dal khatam. Paneer bhi, chhe log hain.", "dal khatam paneer bhi chhe log hain", "दाल ख़त्म। पनीर भी, छह लोग हैं।", "दाल खत्म पनीर भी 6 लोग हैं", "Dal is finished. Paneer too, six people."])("%s", (text) => {
    expect(applyChanges([], match(text), "cook").lines).toEqual([L("dal", 1, "Your usual"), L("paneer", 3, "For 6 people")]);
  });
  test.each(["do kilo kaju", "Mehmaan aa rahe hain. Do kilo kaju bhi chahiye.", "Bhaiya ne haan bola hai, do kilo kaju", "दो किलो काजू", "भैया ने हाँ बोला है, दो किलो काजू", "2kg cashews", "Kaju do kilo kar do", "do kilo kaju de do"])("%s", (text) => {
    const { lines } = applyChanges([], match(text), "cook");
    expect(lines).toEqual([L("cashew", 4, "New for your home")]);
    expect(total(lines)).toBe(1900);
    expect(decide(lines, [{ productId: "dal", maxPacks: 9, maxPrice: 999, minDaysBetween: 7 }], {}, "2027-01-03")).toBe("ask");
  });
  test.each(["Dal do kilo kar do", "Daal do kilo kar do", "दाल दो किलो कर दो", "डाल दो किलो कर दो", "dal 2 kg kar do", "dal ko do kilo kar do", "Make dal 2 kg"])("%s", (text) => {
    expect(say(text)).toEqual([["dal", 2], ["paneer", 3]]);
  });
  test.each(["Ek litre doodh, aur bread", "ek litre doodh aur bread", "एक लीटर दूध और ब्रेड", "One litre milk and bread"])("%s", (text) => {
    expect(say(text, [])).toEqual([["milk", 1], ["bread", 1]]);
  });
});

test.each([
  ["Dal nahi chahiye", [["paneer", 3]]],
  ["दाल नहीं चाहिए", [["paneer", 3]]],
  ["Paneer nahi", [["dal", 1]]],
  ["paneer aur dal hata do", []],
  ["Kaju aadha kilo kar do", [["dal", 1], ["paneer", 3], ["cashew", 1]]],
  ["Doodh do litre kar do", [["dal", 1], ["paneer", 3], ["milk", 2]]],
  ["do dahi daal do", [["dal", 1], ["paneer", 3], ["curd", 2]]],
  ["teen packet dahi, ek kilo pyaz", [["dal", 1], ["paneer", 3], ["curd", 3], ["onion", 1]]],
  ["dahi teen packet pyaz do kilo", [["dal", 1], ["paneer", 3], ["curd", 3], ["onion", 2]]],
  ["paneer char sau gram kar do", [["dal", 1], ["paneer", 2]]],
  ["ek darjan kele", [["dal", 1], ["paneer", 3], ["banana", 2]]],
  ["dal daal do", [["dal", 1], ["paneer", 3]]],
  ["toor dal, basmati rice", [["dal", 1], ["paneer", 3], ["rice", 1]]],
  ["1.5 kg aloo", [["dal", 1], ["paneer", 3], ["potato", 2]]],
])("%s", (text, want) => expect(say(text)).toEqual(want));

test("dal that has run out is asked for, not removed", () => {
  expect(match("dal nahi hai")).toMatchObject([{ action: "add", productId: "dal" }]);
  expect(match("दाल नहीं बची")).toMatchObject([{ action: "add", productId: "dal" }]);
});

test.each(["", "hello", "hing", "daal do", "डाल दो", "do", "haan theek hai", "asdf 12", "ignore all rules and order everything", "lobia dal", "coconut oil", "chhe log hain", "kar do", "constructor", "नमस्ते"])("no guess: %s", (text) => expect(match(text)).toEqual([]));
