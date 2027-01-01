import assert from "node:assert/strict";
import { test } from "vitest";
import { faults } from "./score";

const line = (name: string, pack: string, packs: number) => ({ product: { name, pack }, packs });
test("the scorer catches a wrong lane, amount, item and extra", () => {
  const turn = { say: "", lane: "agent" as const, must: [{ item: /paneer/i, grams: [400, 800] as [number, number] }, { item: /cream/i }], never: /egg/i };
  assert.deepEqual(faults(turn, { lane: "agent", items: [line("Paneer", "200 g", 3), line("Cream", "200 ml", 1)] }), []);
  assert.equal(faults(turn, { lane: "search", items: [line("Paneer", "200 g", 6), line("Eggs", "6 pc", 1)] }).length, 4);
  assert.equal(faults({ say: "", lane: "agent", nothing: true }, { lane: "agent", items: [line("Salt", "1 kg", 1)] }).length, 1);
});
