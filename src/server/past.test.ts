import assert from "node:assert/strict";
import { test } from "vitest";
import { parsePast } from "./past";

test("reads names and counts from Zepto's plain text", () => {
  assert.deepEqual(parsePast("Found 2 items from past orders:\n\n1. Amul Taaza - Toned Milk (ordered in 4 orders)\n2. Onion (ordered 1 time)\n"), [{ name: "Amul Taaza - Toned Milk", times: 4 }, { name: "Onion", times: 1 }]);
});
