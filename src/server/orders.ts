/* One order, priced here. The browser's prices are never read. */
import { z } from "zod";
import { P } from "../core/catalogue";
import { total } from "../core/cart";
import { known, most } from "../core/products";
import { redis } from "./redis";

export const OrderRequest = z.object({
  id: z.string().regex(/^[\w-]{8,64}$/),
  home: z.string().regex(/^[a-z0-9-]{6,20}$/),
  lines: z.array(z.object({ productId: z.string().refine(known), packs: z.number().int().min(1).max(100_000) })).min(1).max(30)
    .refine((lines) => new Set(lines.map((l) => l.productId)).size === lines.length),
  expectedTotal: z.number(),
});
export type Priced = { productId: string; packs: number; price: number };
export type Order = { id: string; lines: Priced[]; total: number; placedAt: string; etaMinutes: 8 };
type Store = { get(key: string): Promise<string | null>; add(key: string, value: string): Promise<boolean> };

const memory = new Map<string, string>();
/** Keeps an order for a day, so asking twice gives the same one. In memory if Redis can't. */
const store: Store = {
  async get(key) { return memory.get(key) ?? (await redis((r) => r.get(key)))?.value ?? null; },
  async add(key, value) {
    const got = await redis((r) => r.set(key, value, "EX", 86_400, "NX"));
    if (got) return got.value === "OK";
    if (memory.has(key)) return false;
    if (memory.size > 2000) memory.clear();
    memory.set(key, value);
    return true;
  },
};

export async function placeOrder(req: z.infer<typeof OrderRequest>, keep: Store = store): Promise<{ order: Order } | { lines: Priced[]; total: number }> {
  const key = `order:${req.home}:${req.id}`;
  const before = await keep.get(key);
  if (before) return { order: JSON.parse(before) };

  const lines = req.lines.map((l) => ({ productId: l.productId, packs: Math.min(l.packs, most(l.productId)), price: P[l.productId].pr as number })).filter((l) => l.packs > 0);
  const sum = total(lines);
  const same = lines.length === req.lines.length && lines.every((l, i) => l.packs === req.lines[i].packs);
  if (!same || sum !== req.expectedTotal) return { lines, total: sum };

  const order: Order = { id: req.id, lines, total: sum, placedAt: new Date().toISOString(), etaMinutes: 8 };
  if (await keep.add(key, JSON.stringify(order))) return { order };
  return { order: JSON.parse((await keep.get(key)) ?? JSON.stringify(order)) };
}
