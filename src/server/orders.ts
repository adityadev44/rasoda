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
/** Keeps a value for a day. `add` gives back what was already there, or null if this one was first. */
type Store = { get(key: string): Promise<string | null>; add(key: string, value: string): Promise<string | null> };

const memory = new Map<string, string>();
/** In Redis, or in memory without it. One trip each, so a tap feels instant. */
const store: Store = {
  async get(key) { return memory.get(key) ?? (await redis((r) => r.get(key)))?.value ?? null; },
  async add(key, value) {
    const here = memory.get(key);
    if (here) return here;
    // A tap shouldn't wait long for bookkeeping. If Redis is slow the order still goes, and the write still finishes.
    const got = await Promise.race([redis((r) => r.set(key, value, "EX", 86_400, "NX", "GET")), new Promise<null>((r) => setTimeout(r, 800, null))]);
    if (got) return got.value;
    if (memory.size > 2000) memory.clear();
    memory.set(key, value);
    return null;
  },
};

export async function placeOrder(req: z.infer<typeof OrderRequest>, keep: Store = store): Promise<{ order: Order } | { lines: Priced[]; total: number }> {
  const key = `order:${req.home}:${req.id}`;
  const lines = req.lines.map((l) => ({ productId: l.productId, packs: Math.min(l.packs, most(l.productId)), price: P[l.productId].pr as number })).filter((l) => l.packs > 0);
  const sum = total(lines);
  const same = lines.length === req.lines.length && lines.every((l, i) => l.packs === req.lines[i].packs);
  if (!same || sum !== req.expectedTotal) {
    // The same order may have gone through before a price changed.
    const before = await keep.get(key);
    return before ? { order: JSON.parse(before) } : { lines, total: sum };
  }

  const order: Order = { id: req.id, lines, total: sum, placedAt: new Date().toISOString(), etaMinutes: 8 };
  const before = await keep.add(key, JSON.stringify(order));
  return { order: before ? JSON.parse(before) : order };
}
