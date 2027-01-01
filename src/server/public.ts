/* A real shop's own catalogue and search, through the agent endpoint Shopify shops publish. No sign-in.
   Read only: nothing is put in that shop's cart. Its result order is kept. */
import { createHash } from "node:crypto";
import { z } from "zod";
import type { Product } from "../core/real";
import { redis } from "./redis";

export const PUBLIC_SHOP = "www.indiangrocerystore.ca";
const PROFILE = "https://shopify.dev/ucp/agent-profiles/2026-04-08/valid-with-capabilities.json";
const Money = z.object({ amount: z.number(), currency: z.string() });
const Image = z.array(z.object({ url: z.string() })).catch([]);
const Raw = z.object({
  id: z.string(), title: z.string(), tags: z.array(z.string()).catch([]), media: Image,
  collections: z.array(z.object({ handle: z.string() })).catch([]),
  variants: z.array(z.object({ id: z.string(), price: Money, availability: z.object({ available: z.boolean() }).catch({ available: true }), media: Image })).min(1),
});

export function fromShop(raw: unknown): Product[] {
  return once((Array.isArray(raw) ? raw : []).flatMap((r) => {
    const p = Raw.safeParse(r);
    if (!p.success) return [];
    const d = p.data, v = d.variants.find((x) => x.availability.available) ?? d.variants[0];
    const pack = d.tags.find((t) => t.startsWith("Size_"))?.slice(5) ?? d.title.match(/\d+(?:\.\d+)?\s*(?:kg|gms?|g|lbs?|ml|ltr|l)\b/i)?.[0] ?? "1 pack";
    const on = d.collections.map((c) => c.handle), shelf = on.some((h) => h.startsWith("biscuits")) ? ("biscuits" as const) : on.includes("chips-namkeens") || on.includes("papad-fryums") ? ("namkeens" as const) : on.includes("ready-meals") || on.includes("ready-to-eat") ? ("ready" as const) : on.includes("ready-masala-packets") || on.includes("ready-to-cook-mixes") ? ("mix" as const) : undefined;
    const brand = d.tags.find((t) => t.startsWith("Brand_"))?.slice(6);
    return [{ ...(shelf && { shelf }), ...(brand && { brand }), name: d.title, paise: v.price.amount, currency: v.price.currency, pack, image: d.media[0]?.url ?? v.media[0]?.url ?? null, stock: v.availability.available ? 20 : 0, ad: false, variantId: v.id, storeProductId: d.id }];
  }));
}
/** The shop lists some products many times over, under different ids: the first is kept, so the order stands. */
function once(all: Product[]) {
  const seen = new Set<string>();
  return all.filter((p) => { const k = `${p.name}|${p.paise}`; return !seen.has(k) && !!seen.add(k); });
}

/** What the shop sent, kept to the parts that are read. */
export const trimmed = (raw: unknown): unknown[] => (Array.isArray(raw) ? raw : []).flatMap((r) => { const p = Raw.safeParse(r); return p.success ? [{ ...p.data, media: p.data.media.slice(0, 1), variants: p.data.variants.map((v) => ({ ...v, media: v.media.slice(0, 1) })) }] : []; });

export async function searchShop(query: string): Promise<unknown[]> {
  const res = await fetch(`https://${PUBLIC_SHOP}/api/ucp/mcp`, {
    method: "POST", signal: AbortSignal.timeout(8000), headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "search_catalog", arguments: { meta: { "ucp-agent": { profile: PROFILE } }, catalog: { query, pagination: { limit: 10 } } } } }),
  });
  if (res.status === 429) {
    blockedUntil = Date.now() + Number(res.headers.get("retry-after") || 60) * 1000;
    throw new Error("rate limited");
  }
  if (!res.ok) throw new Error(`status ${res.status}`);
  const body = JSON.parse((await res.text()).replace(/^data: /gm, "").trim()) as { result?: { structuredContent?: { products?: unknown } } };
  const found = body.result?.structuredContent?.products;
  if (!found) throw new Error("search failed");
  return trimmed(found);
}

/* The shop limits how often it can be searched, and a hosted app shares its address with others. So each answer is
   kept: in memory, and in Redis where there is one. A copy under an hour old is used as it is. An older one is used
   only when the shop won't answer, and is marked with when it was saved. */
const FRESH = 3600_000, KEEP_S = 30 * 24 * 3600, AT_ONCE = 3;
/** Kept under a code, not the words: a search can be close to what someone said. */
export const hashed = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 32);
/** The shop's answer is what is kept, so a better rule for reading it needs no new search. Copies from before that
    hold only what had been read out of it: those are a fallback. */
type Saved = { at: number; raw?: unknown[]; products?: Product[] };
const memory = new Map<string, Saved>();
let blockedUntil = 0, running = 0;
const waiting: (() => void)[] = [];
async function turn<T>(job: () => Promise<T>) {
  while (running >= AT_ONCE) await new Promise<void>((go) => waiting.push(go));
  running++;
  try { return await job(); } finally { running--; waiting.shift()?.(); }
}

export async function searchSaved(query: string): Promise<Product[]> {
  const q = query.toLowerCase().trim(), key = `shop:${PUBLIC_SHOP}:${hashed(q)}`;
  let had = memory.get(q);
  if (!had) {
    // A slow store must not slow the search: past a second, the shop is asked instead.
    const got = await Promise.race([redis((r) => r.get(key)), new Promise<null>((done) => setTimeout(done, 1000, null))]);
    if (got?.value) { had = JSON.parse(got.value) as Saved; memory.set(q, had); }
  }
  const kept = (s: Saved) => (s.raw ? fromShop(s.raw) : once(s.products ?? []));
  if (had?.raw && Date.now() - had.at < FRESH) return kept(had);
  try {
    const raw = await turn(async () => {
      if (Date.now() < blockedUntil) throw new Error("rate limited");
      return searchShop(q);
    });
    // The read-out copy is kept beside it: a version of the app from before `raw` reads only that.
    const now = { at: Date.now(), raw, products: fromShop(raw) };
    memory.set(q, now);
    if (memory.size > 500) memory.delete(memory.keys().next().value!);
    void redis((r) => r.set(key, JSON.stringify(now), "EX", KEEP_S));
    return now.products;
  } catch (e) {
    if (had) return kept(had).map((p) => ({ ...p, savedAt: had.at }));
    throw e;
  }
}
