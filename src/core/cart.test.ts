import { expect, test } from "vitest";
import { Interpretation, type Change } from "./changes";
import { applyChanges, packsFor, total, type Line } from "./cart";
import { match } from "./matcher";

const change = (action: Change["action"], productId: string | null, more: Partial<Change> = {}): Change => ({ action, productId, heard: "x", amount: null, unit: null, people: null, ...more });
const L = (productId: string, packs: number, reason = ""): Line => ({ productId, packs, reason });
const cart = [L("dal", 1, "Your usual"), L("paneer", 3, "For 6 people")];

test("amounts become packs, rounded up", () => {
  expect(packsFor("cashew", 2, "kg")).toBe(4);
  expect(packsFor("dal", 2, "kg")).toBe(2);
  expect(packsFor("paneer", 250, "g")).toBe(2);
  expect(packsFor("milk", 500, "ml")).toBe(1);
  expect(packsFor("banana", 12, "piece")).toBe(2);
  expect(packsFor("curd", 1.2, "kg")).toBe(3);
  expect(packsFor("dal", 3, null)).toBe(3);
  expect(packsFor("banana", 1, "kg")).toBe(null);
});

test("people become paneer: 6 x 100 g", () => {
  expect(applyChanges([], [change("add", "paneer", { people: 6 })], "cook").lines).toEqual([L("paneer", 3, "For 6 people")]);
  expect(applyChanges([], [change("add", "dal", { people: 6 })], "cook").lines).toEqual([L("dal", 1, "Your usual")]);
});

test("remove and add", () => {
  const r = applyChanges(cart, [change("remove", "paneer"), change("add", "curd")], "owner");
  expect(r.lines).toEqual([L("dal", 1, "Your usual"), L("curd", 1, "You asked for this")]);
  expect([r.removed, r.added, total(r.lines)]).toEqual([["paneer"], ["curd"], 215]);
  expect(cart).toHaveLength(2);
});

test("adding an item already there raises it only if an amount was said", () => {
  expect(applyChanges(cart, [change("add", "dal")], "owner").lines[0]).toEqual(L("dal", 1, "Your usual"));
  expect(applyChanges(cart, [change("add", "dal", { amount: 1, unit: "kg" })], "owner").lines[0]).toEqual(L("dal", 2, "You asked for 1 kg"));
  expect(applyChanges(cart, [change("set", "dal", { amount: 2, unit: "kg" })], "owner").lines[0]).toEqual(L("dal", 2, "You asked for 2 kg"));
});

test("the same item twice is one line", () => {
  expect(applyChanges([], [change("add", "dal"), change("add", "dal", { amount: 2, unit: "kg" })], "cook").lines).toEqual([L("dal", 2, "Rashi asked for 2 kg")]);
});

test("ten packs at most", () => {
  expect(applyChanges([], [change("add", "rice", { amount: 500, unit: "kg" })], "owner").lines[0].packs).toBe(10);
  expect(applyChanges([L("dal", 9)], [change("add", "dal", { amount: 5 })], "owner").lines[0].packs).toBe(10);
});

test("reason lines", () => {
  const reason = (c: Change, who: "cook" | "owner") => applyChanges([], [c], who).lines[0].reason;
  expect(reason(change("add", "dal"), "cook")).toBe("Your usual");
  expect(reason(change("add", "dal", { amount: 2, unit: "kg" }), "cook")).toBe("Rashi asked for 2 kg");
  expect(reason(change("add", "cashew", { amount: 2, unit: "kg" }), "cook")).toBe("New for your home");
  expect(reason(change("add", "milk"), "owner")).toBe("You asked for this");
  expect(reason(change("add", "milk", { amount: 500, unit: "ml" }), "owner")).toBe("You asked for 500 ml");
  expect(reason(change("add", "milk", { amount: 2 }), "owner")).toBe("You asked for 2 L");
});

test("made-up ids and odd values never crash or add an item", () => {
  const parsed = Interpretation.parse({ changes: [{ action: "add", productId: "hing", heard: "hing", amount: -4, unit: "bucket" }, { action: "add", productId: "__proto__", heard: "x" }, { action: "add", productId: "dal", heard: "dal", amount: null, unit: null, people: 0 }] });
  const r = applyChanges([], parsed.changes, "owner");
  expect(r.lines.map((l) => l.productId)).toEqual(["dal"]);
  expect(r.missing).toEqual(["hing", "x"]);
  expect(Interpretation.safeParse({ changes: [{ action: "approve" }] }).success).toBe(false);
});

test("a number of people sets the amount and never adds to it", () => {
  const four = (packs: number, more: Partial<Change> = {}) => applyChanges([L("paneer", packs)], [change("add", "paneer", { people: 4, ...more })], "owner").lines[0];
  expect(four(1)).toEqual(L("paneer", 2, "For 4 people"));
  expect(four(5)).toEqual(L("paneer", 2, "For 4 people"));
  expect(four(2).packs).toBe(2);
  expect(four(1, { amount: 4 })).toEqual(L("paneer", 2, "For 4 people"));
  expect(applyChanges([], [change("add", "curd", { people: 4, amount: 4 })], "owner").lines[0].packs).toBe(1);
  for (const text of ["4 logon ke liye paneer", "chaar logon ke liye paneer", "4 लोगों के लिए पनीर", "paneer for 4 people"]) expect(applyChanges([L("paneer", 1)], match(text), "owner").lines[0].packs).toBe(2);
});
