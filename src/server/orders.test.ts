import { expect, test } from "vitest";
import { OrderRequest, placeOrder } from "./orders";

const store = () => {
  const all = new Map<string, string>();
  return { all, get: async (k: string) => all.get(k) ?? null, add: async (k: string, v: string) => { const old = all.get(k); if (!old) all.set(k, v); return old ?? null; } };
};
const ask = (lines: unknown, expectedTotal: number, id = "order-0001") => OrderRequest.safeParse({ id, home: "home-01", lines, expectedTotal });
const first = [{ productId: "dal", packs: 1 }, { productId: "paneer", packs: 3 }];

test("the right total places an order", async () => {
  expect(await placeOrder(ask(first, 455).data!, store())).toMatchObject({ order: { id: "order-0001", total: 455, etaMinutes: 8 } });
});
test("a wrong total orders nothing and says the right one", async () => {
  const s = store();
  expect(await placeOrder(ask(first, 400).data!, s)).toMatchObject({ total: 455, lines: [{ productId: "dal", packs: 1, price: 170 }, { productId: "paneer", packs: 3, price: 95 }] });
  expect(s.all.size).toBe(0);
});
test("a made-up price is ignored", async () => {
  expect(await placeOrder(ask([{ productId: "dal", packs: 1, price: 1 }], 1).data!, store())).toMatchObject({ total: 170, lines: [{ price: 170 }] });
});
test("a bad id, no items or a repeated item is refused", () => {
  for (const lines of [[{ productId: "hing", packs: 1 }], [{ productId: "constructor", packs: 1 }], [], [first[0], first[0]], [{ productId: "dal", packs: 0 }], [{ productId: "dal", packs: 1.5 }], [{ productId: "dal", packs: -1 }]]) expect(ask(lines, 170).success).toBe(false);
});
test("too many packs orders nothing, whatever total was sent", async () => {
  for (const sum of [1870, 1700]) expect(await placeOrder(ask([{ productId: "dal", packs: 11 }], sum).data!, store())).toEqual({ lines: [{ productId: "dal", packs: 10, price: 170 }], total: 1700 });
});
test("a repeat, even at the same moment, is the same order", async () => {
  const s = store(), req = ask(first, 455).data!;
  const [a, b] = await Promise.all([placeOrder(req, s), placeOrder(req, s)]);
  expect(a).toEqual(b);
  expect(await placeOrder(req, s)).toEqual(a);
  expect(s.all.size).toBe(1);
});
