/* The local Zepto screen's server side. It uses the sign-in saved on this computer, so it only answers this computer. */
import { cook, isThe, ranked, right, type Plan } from "../core/agent";
import { compare, subjects } from "../core/compare";
import { bigOf } from "../core/catalogue";
import { aboutIt, adjusting, bought as household, followUp, HOT, HOUSEHOLD, ideas, type Adjust } from "../core/help";
import { read as heardAs } from "../core/names";
import { noDish } from "../core/recipe";
import { MORE } from "../core/products";
import { choose, DISH, products, route, type Product, type Want } from "../core/real";
import { asksToOrder, asksWhatIsThere, kitchenId, priceLimit, refuses, removals, table, takenBack, wantsUsual, type Held, occasion } from "../core/intent";
import { parsePast, type Past } from "./past";
import { hashed, searchSaved } from "./public";
import { redis } from "./redis";
import { firstOf, needs, pick, understand } from "./providers";
import { call, connect, provider, transport } from "./zepto";

/** Never on the deployed app, and never for another machine or another website's page. */
export function local(req: Request) {
  const host = req.headers.get("host") ?? "", origin = req.headers.get("origin");
  return !process.env.VERCEL && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) && (!origin || origin === `http://${host}`);
}

let client: Promise<Awaited<ReturnType<typeof connect>>> | null = null;
async function open() {
  const c = await connect(transport(provider("http://localhost:8765/callback", () => { throw new Error("sign in again"); })));
  const saved = (await call(c, "list_saved_addresses")).structuredContent as { addresses?: { id?: string; addressId?: string }[] } | undefined;
  const a = saved?.addresses?.[0];
  if (!a) throw new Error("no saved address");
  await call(c, "select_saved_address", { addressId: a.id ?? a.addressId });
  return c;
}
export const zepto = () => (client ??= open().catch((e) => { client = null; throw e; }));

/** Zepto answers only the first few of a long list, so ask in small groups, side by side. */
const GROUP = 5;
/** A search is kept for a few minutes: quicker, and Zepto is asked less. Empty answers are never kept. */
export const cache = { keepMs: 5 * 60_000, found: new Map<string, { at: number; products: Product[] }>(), asked: 0 };
export type Store = "zepto" | "public";
async function search(queries: string[], store: Store = "zepto", unasked?: Set<string>): Promise<Product[][]> {
  if (store === "public") {
    // One refused search must not lose the others: what wasn't looked up is remembered and said.
    const got = await Promise.allSettled(queries.map(searchSaved)), refused = got.find((g) => g.status === "rejected");
    if (refused && got.every((g) => g.status === "rejected")) throw refused.reason;
    return got.map((g, i) => (g.status === "fulfilled" ? g.value : (unasked?.add(queries[i].toLowerCase()), [])));
  }
  const key = (q: string) => q.toLowerCase();
  const kept = (q: string) => { const k = cache.found.get(key(q)); return k && Date.now() - k.at < cache.keepMs ? k.products : null; };
  const fresh = [...new Set(queries.filter((q) => !kept(q)))];
  if (fresh.length) (await ask(fresh)).forEach((products, i) => { if (products.length) cache.found.set(key(fresh[i]), { at: Date.now(), products }); });
  return queries.map((q) => kept(q) ?? []);
}
async function ask(queries: string[]): Promise<Product[][]> {
  const c = await zepto();
  const groups = Array.from({ length: Math.ceil(queries.length / GROUP) }, (_, i) => queries.slice(i * GROUP, (i + 1) * GROUP));
  const got = await Promise.all(groups.map(async (group) => {
    const one = group.length === 1;
    const send = () => (cache.asked++, call(c, one ? "search_products" : "search_multiple_products", one ? { query: group[0] } : { queries: group }));
    let reply = await send();
    // Zepto limits how fast it is asked. One pause, one more try.
    if (reply.isError && limited(reply as { content?: unknown })) { await new Promise((r) => setTimeout(r, 2500)); reply = await send(); }
    if (reply.isError && limited(reply as { content?: unknown })) throw new Error("rate limited");
    const s = reply.structuredContent as { products?: unknown; sections?: { query: string; products: unknown }[] } | undefined;
    if (reply.isError || !s) { client = null; throw new Error("search failed"); }
    const lists = group.map((q) => {
      const raw = one ? s.products : s.sections?.find((x) => x.query === q)?.products;
      // A query with no section was not searched. That is a failure, not "not sold".
      if (!raw) throw new Error("search left something out");
      return products(raw);
    });
    // Throttled, Zepto can answer a group with nothing at all and no error.
    if (!one && lists.every((l) => !l.length)) throw new Error("rate limited");
    return lists;
  }));
  return got.flat();
}

const limited = (reply: { content?: unknown }) => /too many requests/i.test(JSON.stringify(reply.content ?? ""));

let bought: { at: number; all: Past[] } | null = null;
/** Zepto's own record of this account. If it can't be read, shopping carries on without it. */
async function past(): Promise<Past[]> {
  if (bought && Date.now() - bought.at < 10 * 60_000) return bought.all;
  try {
    const r = await call(await zepto(), "get_past_order_items");
    const text = (r.content as { text?: string }[] | undefined)?.[0]?.text ?? "";
    if (r.isError) return [];
    bought = { at: Date.now(), all: parsePast(text) };
    return bought.all;
  } catch { return []; }
}
const SHOP_SAYS: Record<string, string> = { Curd: "dahi", "Wheat flour": "atta" };
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

async function list(wants: Want[], store: Store, home = false): Promise<Plan> {
  // What the shop calls it, where our own list's name finds other things.
  const plainly = (w: Want) => SHOP_SAYS[w.query] ?? w.query, asked = wants.map((w) => (w.extra ? `${w.extra} ${plainly(w)}` : plainly(w)));
  const unasked = new Set<string>();
  const t = performance.now(), [found, before] = await Promise.all([search(asked, store, unasked), store === "zepto" ? past() : Promise.resolve([] as Past[])]);
  // Nothing by that brand or kind: look for the plain thing, and say so on the row.
  const without = wants.flatMap((w, i) => (w.extra && !right(asked[i], found[i]).some((p) => p.stock > 0) ? [i] : []));
  if (without.length) { const again = await search(without.map((i) => plainly(wants[i])), store, unasked).catch(() => without.map(() => [])); without.forEach((i, k) => { found[i] = again[k]; asked[i] = plainly(wants[i]); }); }
  const items = wants.map((w, i) => {
    const kept = right(asked[i], found[i]), usual = kept.find((p) => p.stock > 0 && (home ? household(asked[i], p) : before.some((b) => same(b.name, p.name))));
    // What this home bought before comes first, and the row says so. Otherwise Zepto's order stands.
    const l = choose(w, usual ? [usual, ...kept.filter((p) => p !== usual)] : kept);
    return { id: w.query, name: w.query, dish: "", product: l.product, packs: l.packs, note: usual && l.product === usual ? (home ? "your usual brand" : "you've bought this before") : !kept.length ? (unasked.has(asked[i].toLowerCase()) ? "not searched" : "no match in the shop's results") : without.includes(i) ? `no ${w.extra} one found: this is another` : l.note, shop: ranked(found[i], l.product, (p) => kept.includes(p)) };
  });
  return { items, atHome: [], paise: items.reduce((s, x) => s + x.packs * (x.product?.paise ?? 0), 0), steps: [{ by: "Shop search" as const, name: "Search for each item, side by side", ms: Math.round(performance.now() - t), detail: `${items.length} items` }] };
}

export const quick = async (phrase: string, store: Store) => (await search([phrase], store))[0].slice(0, 4);

/** What this home orders most, kitchen things only. No AI. */
async function usual(): Promise<Plan> {
  const t = performance.now(), nothing = (stopped: string): Plan => ({ items: [], atHome: [], paise: 0, steps: [], stopped });
  const top = (await past()).filter((p) => kitchenId(p.name)).sort((a, b) => b.times - a.times).slice(0, 8);
  if (!top.length) return nothing("Zepto has no past grocery orders to go by yet.");
  const found = await search(top.map((p) => p.name));
  const items = top.map((p, i) => {
    const product = found[i].find((x) => same(x.name, p.name) && x.stock > 0) ?? null;
    return { id: p.name, name: p.name, dish: "", product, packs: product ? 1 : 0, note: product ? `ordered ${p.times} time${p.times > 1 ? "s" : ""}` : "not in stock today" };
  });
  return { items, atHome: [], paise: items.reduce((s, x) => s + x.packs * (x.product?.paise ?? 0), 0), steps: [{ name: "Read past orders and search (code)", ms: Math.round(performance.now() - t), detail: `${items.length} usual items` }] };
}

/** Only something that was shown here can be put in the real cart. */
const seen = new Map<string, Product>();
/** The nearest thing in our own catalogue, for its drawing and its names. */
const ourId = (name: string) => { const id = heardAs(name)[0]?.productId; return id ? bigOf(id) : null; };

export type Lane = "search" | "agent" | "compare" | "change" | "usual";
/** The AI's answer for a request is kept a while, so the same dish again doesn't wait for it. */
const known = new Map<string, Awaited<ReturnType<typeof needs>>>();
async function neededFor(said: string) {
  const key = hashed(said.toLowerCase().replace(/\s+/g, " ").trim()), had = known.get(key);
  if (had) return { ...had, costPaise: 0 };
  const kept = await Promise.race([redis((r) => r.get(`needs:${key}`)), new Promise<null>((done) => setTimeout(done, 800, null))]);
  if (kept?.value) {
    const old = JSON.parse(kept.value) as NonNullable<Awaited<ReturnType<typeof needs>>>;
    known.set(key, old);
    return { ...old, costPaise: 0 };
  }
  const ask = () => firstOf(pick().understand, (p) => needs(p, said));
  let got = await ask();
  // An occasion answered with next to nothing is asked once more, never twice.
  if (occasion(said) && (got?.items.length ?? 0) < 3) got = await ask();
  if (got?.items.length) {
    known.set(key, got);
    void redis((r) => r.set(`needs:${key}`, JSON.stringify(got), "EX", 7 * 24 * 3600));
  }
  if (known.size > 200) known.delete(known.keys().next().value!);
  return got;
}

type Dishes = Parameters<typeof cook>[1];
/** The dish on the list, for another number of people, hotter or milder, or both. Never another dish. */
async function adjusted({ people: said, heat, more = 0, times = 1 }: Adjust, cart: Held[], dishes: Dishes, store: Store, home: boolean): Promise<{ result: Plan; remove: string[] }> {
  let result: Plan = { items: [], atHome: [], paise: 0, steps: [] }, remove: string[] = [];
  const stop = (stopped: string) => { if (!result.items.length) result.stopped ??= stopped; };
  const now = cart.findLast((l) => l.dish && l.people)?.people ?? 4, people = said ?? (more || times !== 1 ? Math.max(1, Math.ceil(now * times) + more) : null);
  if (people) {
    const dish = cart.find((l) => l.dish)!.dish!, held = cart.filter((l) => l.dish === dish), line = (name: string) => held.find((l) => l.id === name) ?? held.find((l) => isThe(l.id, name) || isThe(name, l.id));
    // Each line remembers what one person needs, so the same recipe is multiplied again. Only a list from before that asks the AI.
    const kept = held.flatMap((l) => (l.each ? [{ name: l.id, amount: l.each.n, unit: l.each.unit, hindi: l.hindi, also: l.each.also }] : []));
    result = await cook(`${dish} for ${people} people`, kept.length ? { ...dishes, needs: async () => ({ dish, people, items: kept }) } : dishes);
    if (kept.length) result.steps[0] = { ...result.steps[0], by: "Code rule", name: `Multiply each amount for ${people}`, detail: `${kept.length} ingredients, no AI` };
    // Only what is still on the list is sized again: nothing taken off comes back, and no line is there twice.
    const ids = new Set<string>();
    result.items = result.items.flatMap((i) => { const l = i.product && line(i.name); return l && !ids.has(l.id) && ids.add(l.id) ? [{ ...i, id: l.id, dish }] : []; });
    result.dish = dish; result.atHome = [];
    const left = held.filter((l) => !ids.has(l.id)).map((l) => l.id);
    if (result.items.length && left.length) (result.rules ??= []).push(`Left at the same amount: ${left.join(", ")}`);
    stop("I couldn't size that again. Your list is unchanged.");
  }
  if (heat === "mild") {
    remove = cart.filter((l) => HOT.test(l.id)).map((l) => l.id);
    result.items = result.items.filter((i) => !remove.includes(i.id));
    if (remove.length) { (result.rules ??= []).push(`Took off ${remove.join(", ")}`); result = { ...result, notice: result.stopped, stopped: undefined }; }
    else stop("Nothing hot is on your list. Use less of the chilli you have at home.");
  } else if (heat === "hot") {
    if (cart.some((l) => /(chilli|mirch) powder/i.test(l.id))) stop("Red chilli powder is already on your list.");
    else {
      const more = await list([{ query: "red chilli powder", amount: null, unit: null }], store, home);
      result = { ...result, items: [...result.items, ...more.items], steps: [...result.steps, ...more.steps], notice: result.stopped, stopped: undefined };
    }
  }
  result.paise = result.items.reduce((s, x) => s + x.packs * (x.product?.paise ?? 0), 0);
  return { result, remove };
}

export async function shop(text: string, cart: Held[] = [], listed?: (names: string[]) => void, store: Store = "zepto", atHome = false): Promise<Plan & { lane: Lane; remove: string[] }> {
  const t = performance.now(), got = route(text), routed = { by: "Code rule" as const, name: "Decide which way to go", ms: Math.round(performance.now() - t), detail: got.lane === "search" ? "plain items, no AI" : got.why };
  let result: Plan, lane: Lane = got.lane, remove: string[] = [];
  const nothing = (stopped: string): Plan => ({ items: [], atHome: [], paise: 0, steps: [], stopped });
  // The made-up household is for the public shop only: Zepto has the account's own past orders.
  const home = atHome && store === "public";
  const dishes = { search: (q: string[]) => search(q, store), needs: neededFor, listed, ...(home && { prefer: household, people: HOUSEHOLD.people }) };
  const change = adjusting(text), onDish = cart.some((l) => l.dish), limit = priceLimit(text);
  // What was said beside the change is done too, unless it is a new dish: then the size belongs to that.
  const besides = change?.rest ? route(change.rest) : null, coming = occasion(text) || /\b(coming|aa rahe)\b|आ रहे/i.test(text), changes = !!change && (onDish || !coming) && (!change.rest || (onDish && (besides!.lane === "search" || (besides!.lane === "agent" && besides!.why === "a change to the cart"))));
  const which = ideas(text, table(text) ?? (home ? HOUSEHOLD.people : null));
  if (refuses(text)) {
    lane = "agent"; result = nothing("I only add what you name, and I can't order. Nothing was added.");
  } else if (asksToOrder(text)) {
    lane = "change"; result = nothing("I can't order. Tap Add to cart when the list looks right.");
  } else if (asksWhatIsThere(text)) {
    lane = "change"; result = nothing(cart.length ? `On your list: ${cart.map((l) => l.id).join(", ")}.` : "Your list is empty.");
  } else if (changes) {
    lane = "change";
    if (!onDish) result = nothing("Which dish? Nothing was added.");
    else {
      ({ result, remove } = await adjusted(change!, cart, dishes, store, home));
      if (change!.rest) {
        const more = await shop(change!.rest, cart, listed, store, atHome);
        remove = [...new Set([...remove, ...more.remove])];
        const items = [...result.items.filter((i) => !more.remove.includes(i.id) && !more.items.some((m) => m.id === i.id || (!!ourId(m.id) && ourId(m.id) === ourId(i.id)))), ...more.items];
        result = { ...result, items, steps: [...result.steps, ...more.steps.slice(1)], stopped: items.length || remove.length ? undefined : (result.stopped ?? more.stopped) };
      }
    }
  } else if (which) {
    lane = "agent"; result = { ...nothing(which.question), ask: which };
  } else if (wantsUsual(text)) {
    lane = "usual"; result = store === "zepto" ? await usual() : home ? await list(HOUSEHOLD.usual.map((query) => ({ query, amount: null, unit: null })), store, home) : nothing("Add things to the cart once and they become your usual.");
  } else if (got.lane === "agent" && got.why === "a change to the cart") {
    lane = "change";
    const t2 = performance.now(), off = removals(text, cart);
    // "Cream hata do" needs no AI. Anything more is read by the AI too.
    // "Make the atta 5 kg": an amount for something already on the list is code's to read, unit and all.
    const sized = off.ids.length ? [] : heardAs(text).filter((c) => c.productId && c.amount && c.unit && cart.some((l) => ourId(l.id) === bigOf(c.productId!)));
    if (sized.length) {
      result = await list(sized.map((c) => ({ query: MORE[c.productId!].aliases[0], amount: c.amount, unit: c.unit })), store, home);
      result.steps.unshift({ by: "Code rule", name: "Change the amount", ms: Math.round(performance.now() - t2), detail: `${sized.length} changed` });
    } else {
    const read = off.all ? { changes: [], costPaise: 0 } : await firstOf(pick().understand, (p) => understand(p, text, cart.flatMap((l) => { const id = ourId(l.id); return id ? [{ productId: id, packs: 1 }] : []; }), "owner"));
    const back = new Set(takenBack(text));
    const gone = new Set([...back, ...(read?.changes ?? []).flatMap((c) => (c.action === "remove" && c.productId ? [bigOf(c.productId)] : []))]);
    remove = cart.map((l) => l.id).filter((id) => off.ids.includes(id) || gone.has(ourId(id) ?? ""));
    const wants = (read?.changes ?? []).filter((c) => c.action !== "remove" && c.productId && !back.has(bigOf(c.productId)));
    result = !read ? nothing("I couldn't work that out just now. Nothing was added.")
      : !wants.length ? (remove.length ? { items: [], atHome: [], paise: 0, steps: [] } : nothing("That isn't on your list. Nothing was changed."))
      : await list(wants.map((c) => ({ query: MORE[c.productId!].aliases[0], amount: c.amount, unit: c.unit })), store, home);
    result.cost = read?.costPaise;
    result.steps.unshift({ by: off.all ? "Code rule" : "AI", name: off.all ? "Take it off the list" : "Read the correction", ms: Math.round(performance.now() - t2), detail: `${remove.length} taken off, ${wants.length} wanted` });
    }
  } else if (got.lane === "agent" && noDish(text)) {
    result = nothing("Which dish? Nothing was added.");
  } else if (got.lane === "agent" && aboutIt(text) && !DISH.test(text.trim()) && !occasion(text)) {
    // About the dish that is there, in words code can't act on. Asked anyway, the AI makes up another dish.
    lane = "change"; result = nothing(onDish ? "I can change how many it's for, how hot it is, or any item. Your list is unchanged." : "Which dish? Nothing was added.");
  } else if (got.lane === "agent") {
    const unasked = new Set<string>();
    result = await cook(text, { ...dishes, search: (q) => search(q, store, unasked) });
    for (const item of result.items) if (!item.product && unasked.has(item.name)) item.note = "not searched";
  } else if (got.lane === "compare") {
    const plainly = limit ? route(limit.rest) : null, one = plainly?.lane === "search" ? plainly.wants[0] : null;
    const asked = one ? [`${one.extra ?? ""} ${SHOP_SAYS[one.query] ?? one.query}`.trim().toLowerCase()] : subjects(limit?.rest ?? text), t2 = performance.now();
    if (!asked.length) result = { items: [], atHome: [], paise: 0, steps: [], stopped: "Tell me what to compare, such as \"which atta\"." };
    else {
      const found = await search(asked, store), sold = found.flat().find((p) => p)?.currency ?? "INR", show = (n: number) => (sold === "INR" ? `₹${n}` : `${sold === "CAD" ? "CA$" : `${sold} `}${n.toFixed(2)}`);
      // A limit in other money is said, not guessed at: nothing here knows today's rate.
      const applies = limit && (!limit.currency || limit.currency === sold), all = limit ? compare(asked, found) : [];
      const rows = applies ? compare(asked, found.map((f) => f.filter((p) => p.paise <= limit.amount * 100))) : limit ? all : compare(asked, found);
      // Only the shop's real first is called that, not the first one left under the limit.
      if (applies) for (const r of rows) if (!all.some((a) => a.product === r.product && a.note.includes("the shop's first"))) r.note = r.note.replace("the shop's first · ", "");
      const cheapest = all.length ? Math.min(...all.map((r) => r.product.paise)) / 100 : 0;
      const notice = !limit || !all.length ? undefined : !applies ? `This shop's prices are in ${sold === "CAD" ? "Canadian dollars" : sold === "INR" ? "rupees" : sold}, so I didn't apply your ${limit.currency === "INR" ? "₹" : "CA$"}${limit.amount} limit. These are all it has.` : rows.length ? `${show(limit.amount)} or less, per pack.` : undefined;
      result = { notice, compare: asked, atHome: [], paise: 0, stopped: rows.length ? undefined : all.length ? `Nothing at ${show(limit!.amount)} or less. The lowest here is ${show(cheapest)}.` : "The shop's results had nothing by that name.",
        items: rows.map((r) => ({ id: r.product.variantId, name: r.asked, dish: "", product: r.product, packs: 1, note: r.note, shop: ranked(found[asked.indexOf(r.asked)] ?? [], r.product, () => true) })),
        steps: [{ by: "Shop search", name: "Search for each one", ms: Math.round(performance.now() - t2), detail: `${rows.length} to compare, prices worked out by code` }] };
    }
  } else result = await list(got.wants, store, home);
  if (limit && lane !== "compare" && result.items.length) result.notice = "I can only apply a price limit to one item at a time, so this list doesn't have one.";
  result.ask ??= followUp(text, result, home || !!table(text) || (!!change && onDish));
  for (const item of result.items) for (const p of [item.product, ...(item.shop ?? []).map((r) => r.product)]) if (p && store === "zepto") seen.set(p.variantId, p);
  while (seen.size > 2000) seen.delete(seen.keys().next().value!);
  return { ...result, steps: [routed, ...result.steps], lane, remove };
}

type CartLine = { productVariantId: string; storeProductId: string; quantity: number };
const inCart = async () => ((await call(await zepto(), "view_cart")).structuredContent as { items?: CartLine[] } | undefined)?.items ?? [];

/** Adds to the real cart, without clearing it. It never orders. Null if nothing asked for was shown here. */
export async function addToCart(wanted: { variantId: string; packs: number }[]): Promise<{ added: number; inCart: number; ids: string[] } | null> {
  const items = wanted.flatMap((w) => { const p = seen.get(w.variantId); return p && w.packs > 0 ? [{ p, packs: Math.min(w.packs, 10, p.stock) }] : []; });
  if (!items.length) return null;
  const before = await inCart();
  const cartItems = items.map(({ p, packs }) => {
    const had = before.find((l) => l.productVariantId === p.variantId)?.quantity ?? 0;
    // Enough for this list: what is there already counts.
    return { productVariantId: p.variantId, storeProductId: p.storeProductId, quantity: Math.max(had, packs), name: p.name, price: p.paise, packSize: p.pack };
  });
  const got = await call(await zepto(), "update_cart", { deviceId: "rasoda-local", cartItems });
  if (got.isError) throw new Error("cart failed");
  const after = await inCart();
  const ids = cartItems.map((c) => c.productVariantId).filter((id) => after.some((l) => l.productVariantId === id));
  return { added: ids.length, inCart: after.length, ids };
}
