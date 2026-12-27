/* One order, priced here. The browser's prices are never read. The database keeps it and counts the stock. */
import { z } from "zod";
import { P } from "../core/catalogue";
import { total } from "../core/cart";
import { known, most } from "../core/products";
import { indiaDay } from "../core/dates";
import { MORE } from "../core/products";
import { db } from "./db";
import { isHome } from "./homes";
import { redis } from "./redis";

export const OrderRequest = z.object({
  id: z.string().regex(/^[\w-]{8,64}$/),
  home: z.string().refine(isHome),
  lines: z.array(z.object({ productId: z.string().refine(known), packs: z.number().int().min(1).max(100_000) })).min(1).max(30)
    .refine((lines) => new Set(lines.map((l) => l.productId)).size === lines.length),
  expectedTotal: z.number(),
});
export const CancelRequest = OrderRequest.pick({ id: true, home: true });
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

export async function placeOrder(req: z.infer<typeof OrderRequest>, keep: Store = store): Promise<{ order: Order } | { lines: Priced[]; total: number; left?: Record<string, number> }> {
  const key = `order:${req.home}:${req.id}`;
  const lines = req.lines.map((l) => ({ productId: l.productId, packs: Math.min(l.packs, most(l.productId)), price: P[l.productId].pr as number })).filter((l) => l.packs > 0);
  const sum = total(lines);
  const same = lines.length === req.lines.length && lines.every((l, i) => l.packs === req.lines[i].packs);
  if (!same || sum !== req.expectedTotal) {
    // The same order may have gone through before a price changed.
    const old = keep === store ? await db<Row>(`${ORDERS} and o.id = $2`, [req.home, req.id]) : null;
    if (old?.[0]) return { order: fromRow(old[0]) };
    const before = await keep.get(key);
    return before ? { order: JSON.parse(before) } : { lines, total: sum };
  }

  if (keep === store) {
    const items = lines.map((l) => ({ id: l.productId, packs: l.packs, price: l.price, stock: MORE[l.productId].stock }));
    const got = (await db<{ r: { order?: { total: number; placedAt: string; lines: Priced[] }; short?: Record<string, number> } }>("select place_order($1, $2, $3, $4, $5) r", [req.home, req.id, indiaDay(), JSON.stringify(items), sum]))?.[0].r;
    if (got?.order) return { order: { id: req.id, etaMinutes: 8, ...got.order, placedAt: new Date(got.order.placedAt).toISOString() } };
    if (got?.short) {
      const some = lines.map((l) => ({ ...l, packs: Math.min(l.packs, got.short![l.productId] ?? l.packs) })).filter((l) => l.packs > 0);
      return { lines: some, total: total(some), left: got.short };
    }
    // The database is away. The order still goes, kept in Redis for a day, but it won't be in her past orders.
  }

  const order: Order = { id: req.id, lines, total: sum, placedAt: new Date().toISOString(), etaMinutes: 8 };
  const before = await keep.add(key, JSON.stringify(order));
  return { order: before ? JSON.parse(before) : order };
}

export type Past = { id: string; total: number; placedAt: string; cancelled: boolean; lines: { productId: string; packs: number; price: number }[] };
type Row = { id: string; total: number; placed_at: Date; cancelled: boolean; lines: Priced[] };
const ORDERS = `select o.id, o.total, o.placed_at, o.cancelled_at is not null cancelled,
  (select jsonb_agg(jsonb_build_object('productId', i.product, 'packs', i.packs, 'price', i.price) order by i.position) from order_items i where i.home = o.home and i.order_id = o.id) lines
  from orders o where o.home = $1`;
const fromRow = (r: Row): Order => ({ id: r.id, lines: r.lines, total: r.total, placedAt: r.placed_at.toISOString(), etaMinutes: 8 });

/** The newest 30, or null if the database is away. */
export async function pastOrders(home: string): Promise<Past[] | null> {
  const rows = await db<Row>(`${ORDERS} order by o.placed_at desc limit 30`, [home]);
  return rows && rows.map((r) => ({ id: r.id, total: r.total, placedAt: r.placed_at.toISOString(), cancelled: r.cancelled, lines: r.lines.filter((l) => known(l.productId)) }));
}
export const cancelOrder = async ({ home, id }: z.infer<typeof CancelRequest>) => !!(await db("select cancel_order($1, $2)", [home, id]));
