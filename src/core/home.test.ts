import { describe, expect, it } from "vitest";
import { match } from "./matcher";
import { read } from "./names";
import { cartTotal, describe as inWords, fresh, live, load, next, phrase, save, type Event, type Home } from "./home";

const T = "2026-12-27";
let n = 0;
const run = (s: Home, ...events: Event[]) => events.reduce(next, s);
/** A tap on Order, and the server saying yes. */
const ordered = (s: Home): Home => {
  const p = run(s, { type: "order", id: `order-${++n}` });
  return confirm(p);
};
const confirm = (p: Home) => run(p, { type: "ordered", id: p.pending!.id, lines: p.pending!.lines, total: p.pending!.total, today: T });
const week = (s: Home) => run(s, { type: "nextWeek", id: `week-${++n}`, today: T });
const say = (text: string): Event[] => [{ type: "heard", text }, { type: "understood", text, changes: match(text), how: "matcher", heardBy: "browser", model: "", costPaise: 0 }];
const list = (text: string): Event => ({ type: "incoming", id: `list-${++n}`, today: T, text, changes: match(text), how: "matcher", heardBy: "browser", model: "", costPaise: 0 });
const cart = (s: Home) => live(s).map((l) => [l.productId, l.packs]);
const last = (s: Home) => { const t = s.told.at(-1); return t && { type: t.type, ids: t.ids, gone: t.gone }; };
const start = () => fresh(T);

describe("every path has an ending", () => {
  it("dal, then Yes, send it: next week is the silent order, and the demo ends", () => {
    let s = ordered(start());
    expect([s.mode, s.offer, s.placedTotal]).toEqual(["placed", true, 455]);
    expect(last(s)).toEqual({ type: "coming", ids: [["dal", 1], ["paneer", 3]], gone: [] });
    s = run(s, { type: "always" });
    expect(s.offer).toBe(false);
    const p = week(s);
    expect(p.pending?.kind).toBe("auto");
    s = confirm(p);
    expect([s.mode, s.week, s.placedTotal, s.ended]).toEqual(["auto", 2, 170, true]);
    expect(last(s)).toEqual({ type: "coming", ids: [["dal", 1]], gone: [] });
    expect(week(s)).toBe(s);
  });
  it("dal, then Keep asking me: a normal dal card, then the offer again", () => {
    let s = week(run(ordered(start()), { type: "keepAsking" }));
    expect([s.mode, cart(s), cartTotal(s)]).toEqual(["card", [["dal", 1]], 170]);
    expect(last(s)).toEqual({ type: "sent", ids: [["dal", 1]], gone: [] });
    s = ordered(s);
    expect(s.offer).toBe(true);
  });
  it("without dal: no offer, Rashi hears what is not coming, then a dal card", () => {
    let s = ordered(run(start(), { type: "drop", id: "dal" }));
    expect(s.offer).toBe(false);
    expect(last(s)).toEqual({ type: "coming", ids: [["paneer", 3]], gone: ["dal"] });
    s = week(s);
    expect(cart(s)).toEqual([["dal", 1]]);
  });
  it("Not now, then back to the same card", () => {
    let s = run(start(), { type: "packs", id: "dal", packs: 2 }, { type: "notNow" });
    expect([s.mode, last(s)?.type]).toEqual(["waiting", "later"]);
    expect(week(s)).toBe(s);
    s = run(s, { type: "reopen" });
    expect([s.mode, cart(s)]).toEqual(["card", [["dal", 2], ["paneer", 3]]]);
  });
  it("removing everything from Rashi's list brings back her list", () => {
    const s = run(start(), { type: "drop", id: "dal" }, { type: "packs", id: "paneer", packs: 0 });
    expect([s.mode, last(s)?.type]).toEqual(["waiting", "later"]);
    expect(cart(run(s, { type: "reopen" }))).toEqual([["dal", 1], ["paneer", 3]]);
  });
  it("Your cart: no offer, and nothing said to Rashi", () => {
    const before = ordered(run(start(), { type: "drop", id: "dal" }));
    let s = run(before, { type: "add", id: "dal" });
    expect([s.mode, s.from]).toEqual(["card", "owner"]);
    s = ordered(s);
    expect([s.offer, s.told.length]).toEqual([false, before.told.length]);
    expect(week(s).mode).toBe("card");
  });
  it("Your cart, with a dal rule: next week is silent", () => {
    const s = ordered(run(ordered(start()), { type: "always" }, { type: "add", id: "milk" }));
    expect(week(s).pending?.kind).toBe("auto");
  });
  it("emptying Your cart closes it", () => {
    const s = run(ordered(start()), { type: "add", id: "milk" });
    expect(run(s, { type: "drop", id: "milk" }).mode).toBe("none");
    expect(run(s, { type: "notNow" }).mode).toBe("none");
  });
  it("Undo, then stop doing this", () => {
    let s = run(confirm(week(run(ordered(start()), { type: "always" }))), { type: "undo" });
    expect([s.mode, last(s)]).toEqual(["cancelled", { type: "cancelled", ids: [["dal", 1]], gone: [] }]);
    s = run(s, { type: "stopRule" });
    expect([s.stopped, s.rules]).toEqual([true, []]);
  });
  it("Start over clears everything and tells Rashi", () => {
    const s = run(run(ordered(start()), { type: "always" }), { type: "restart", today: T });
    expect([s.mode, s.week, s.rules, last(s)?.type]).toEqual(["card", 1, [], "restart"]);
  });
});

describe("voice", () => {
  it.each(["Paneer hata do, dahi daal do", "पनीर हटा दो, दही डाल दो"])("%s", (text) => {
    const s = run(start(), ...say(text));
    expect(s.lines.map((l) => [l.productId, !!l.gone, l.flash])).toEqual([["dal", false, undefined], ["paneer", true, "Removed"], ["curd", false, "Just added"]]);
    expect(cartTotal(s)).toBe(215);
    expect(last(ordered(s))).toEqual({ type: "coming", ids: [["dal", 1], ["curd", 1]], gone: ["paneer"] });
    const done = run(s, { type: "goneSettled" }, { type: "freshSettled" });
    expect([done.lines.length, done.heard, done.lines[1].flash]).toEqual([2, "", undefined]);
  });
  it("starts Your cart when no card is open", () => {
    const s = run(ordered(start()), ...say("Ek litre doodh, aur bread"));
    expect([s.mode, s.from, cart(s)]).toEqual(["card", "owner", [["milk", 1], ["bread", 1]]]);
  });
  it("changes nothing when it can't tell", () => {
    const s = run(start(), ...say("accha theek hai"));
    expect([cart(s), s.msg]).toEqual([[["dal", 1], ["paneer", 3]], "I can only change items. Try saying"]);
  });
  it("says so when there was nothing to change", () => {
    expect(run(start(), ...say("dal daal do")).msg).toBe("It's in your cart already.");
    const s = run(start(), { type: "understood", text: "dal thoda kam", how: "ai", heardBy: "", model: "", costPaise: 0, changes: [{ action: "set", productId: "dal", heard: "dal", amount: 1, unit: "pack", people: null }] });
    expect([cart(s), s.msg]).toEqual([[["dal", 1], ["paneer", 3]], "It's one pack already."]);
  });
  it("says what it couldn't find", () => {
    const s = run(start(), { type: "understood", text: "hing", how: "ai", heardBy: "", model: "", costPaise: 0, changes: [{ action: "add", productId: null, heard: "hing", amount: null, unit: null, people: null }] });
    expect(s.msg).toBe("We don't have hing yet.");
  });
  it("suggests words that fit the cart", () => {
    expect(phrase(start())).toBe("Paneer hata do, dahi daal do");
    expect(phrase(run(start(), { type: "drop", id: "paneer" }))).toBe("Dal do kilo kar do");
  });
  it("puts what it understood in words", () => {
    expect(inWords(match("Paneer hata do, dahi daal do"))).toBe("no paneer, and curd");
  });
});

describe("checkout", () => {
  it("ignores a second tap, cart changes and stale answers while an order is out", () => {
    const p = run(start(), { type: "order", id: "first-order" });
    expect(run(p, { type: "order", id: "second-order" })).toBe(p);
    expect(run(p, { type: "add", id: "milk" })).toBe(p);
    expect(run(p, { type: "ordered", id: "old-order", lines: [], total: 0, today: T })).toBe(p);
  });
  it("keeps the card after a failure, and tries again under the same id", () => {
    const s = run(start(), { type: "order", id: "first-order" }, { type: "orderFailed", id: "first-order" });
    expect([s.mode, s.pending, cart(s).length]).toEqual(["card", null, 2]);
    expect(run(s, { type: "order", id: "second-order" }).pending?.id).toBe("first-order");
    expect(run(s, { type: "add", id: "milk" }, { type: "order", id: "third-order" }).pending?.id).toBe("third-order");
  });
  it("shows a new price and asks again", () => {
    const s = run(start(), { type: "order", id: "first-order" }, { type: "repriced", id: "first-order", lines: [{ productId: "dal", packs: 1, price: 180 }, { productId: "paneer", packs: 3, price: 95 }] });
    expect([s.mode, cartTotal(s)]).toEqual(["card", 465]);
    expect(run(s, { type: "order", id: "second-order" }).pending).toMatchObject({ id: "second-order", total: 465 });
  });
  it("asks her when the silent order fails, and tells Rashi the truth", () => {
    const p = week(run(ordered(start()), { type: "always" }));
    const s = run(p, { type: "orderFailed", id: p.pending!.id });
    expect([s.mode, cart(s), last(s)?.type]).toEqual(["card", [["dal", 1]], "sent"]);
  });
});

describe("Rashi's lists", () => {
  it("replaces her last list and keeps what Kokilaben added", () => {
    const s = run(start(), { type: "add", id: "milk" }, list("aloo khatam"));
    expect([s.mode, s.from, cart(s)]).toEqual(["card", "cook", [["potato", 1], ["milk", 1]]]);
  });
  it("orders by itself only when every item has a rule", () => {
    const s = { ...run(ordered(start()), { type: "always" }), week: 2 };
    expect(run(s, list("dal khatam")).pending?.kind).toBe("auto");
    expect(run(s, list("dal khatam, paneer bhi")).pending).toBeNull();
    expect(run({ ...s, week: 1 }, list("dal khatam")).pending).toBeNull();
  });
  it("waits while an order is out", () => {
    const p = run(start(), { type: "order", id: "first-order" }, list("aloo khatam"));
    expect(p.mode).toBe("card");
    const s = confirm(p);
    expect([s.mode, cart(s), s.told.map((t) => t.type)]).toEqual(["card", [["potato", 1]], ["coming", "cart"]]);
  });
  it("ignores a list with nothing in it", () => {
    const s = start();
    expect(run(s, list("accha"))).toBe(s);
  });
});

describe("saving", () => {
  it("gives back the same state at every stop", () => {
    const stops = [start(), run(start(), { type: "notNow" }), run(start(), { type: "order", id: "first-order" }), ordered(start()), run(ordered(start()), { type: "always" }), confirm(week(run(ordered(start()), { type: "always" })))];
    for (const s of stops) expect(load(save(s))).toEqual(s);
  });
  it("starts fresh from a broken or old save", () => {
    const old = { ...JSON.parse(save(start())), version: 0 }, odd = JSON.parse(save(start()));
    odd.lines[0].productId = "gold";
    for (const text of [null, "", "{", "null", "[]", JSON.stringify(old), JSON.stringify(odd)]) expect(load(text)).toBeNull();
  });
});

describe("Rashi's lists", () => {
  const list = (text: string, seq?: number): Event => ({ type: "incoming", id: `list-${seq ?? text.length}-id`, today: T, text, changes: read(text), how: "ai", heardBy: "saaras:v4", model: "sarvam-105b", costPaise: 2, recording: `tape ${text}`, seq });
  it("adds a second list to one that isn't ordered yet", () => {
    const s = run(start(), list("dahi khatam", 1), list("aloo khatam", 2), list("do litre doodh", 3));
    expect([cart(s), s.mode, s.seq]).toEqual([[["curd", 1], ["potato", 1], ["milk", 2]], "card", 3]);
    expect([s.note?.text, s.tapes.length, s.note?.costPaise]).toEqual(["dahi khatam aloo khatam do litre doodh", 3, 6]);
    expect(s.orig.map((l) => l.productId)).toEqual(["curd", "potato", "milk"]);
  });
  it("uses each list once, also after a refresh", () => {
    const s = run(start(), list("dahi khatam", 7)), back = load(save(s))!;
    expect(back.seq).toBe(7);
    expect(run(back, list("dahi khatam", 7))).toBe(back);
    expect(run(s, { type: "restart", today: T }).seq).toBe(7);
  });
  it("keeps what Kokilaben did in between", () => {
    const s = run(start(), list("dahi aur aloo khatam", 1), { type: "add", id: "bread" }, { type: "drop", id: "potato" }, list("doodh khatam", 2));
    expect(cart(s).map(([p]) => p)).toEqual(["curd", "milk", "bread"]);
  });
  it("doesn't double what was asked twice, and takes back what she takes back", () => {
    expect(cart(run(start(), list("aloo khatam", 1), list("do kilo aloo chahiye", 2)))).toEqual([["potato", 2]]);
    expect(cart(run(start(), list("aloo aur dahi khatam", 1), list("aloo nahi chahiye", 2)))).toEqual([["curd", 1]]);
  });
  it("keeps every list that comes while an order is going out", () => {
    const p = run(start(), { type: "order", id: "first-order" }, list("dahi khatam", 1), list("aloo khatam", 2));
    expect([p.inbox.length, p.seq]).toEqual([2, 0]);
    expect(cart(run(p, { type: "orderFailed", id: "first-order" }))).toEqual([["curd", 1], ["potato", 1]]);
  });
  it("starts a new card once the last one is ordered", () => {
    expect(cart(run(ordered(run(start(), list("dahi khatam", 1))), list("aloo khatam", 2)))).toEqual([["potato", 1]]);
  });
  it("says what isn't sold, even when that's all there was", () => {
    const s = run(start(), list("hing chahiye", 1));
    expect([cart(s), s.msg, s.seq]).toEqual([[["dal", 1], ["paneer", 3]], "We don't have hing yet.", 1]);
  });
});

describe("an order arrives", () => {
  it("says delivered once, and tells Rashi what came", () => {
    const s = run(ordered(start()), { type: "delivered" });
    expect([s.mode, s.delivered, s.offer, last(s)]).toEqual(["placed", true, true, { type: "delivered", ids: [["dal", 1], ["paneer", 3]], gone: [] }]);
    expect(run(s, { type: "delivered" })).toBe(s);
    expect(load(save(s))?.delivered).toBe(true);
    expect(run(start(), { type: "delivered" }).delivered).toBe(false);
  });
  it("doesn't tell Rashi about Kokilaben's own cart", () => {
    const mine = ordered(run(ordered(start()), { type: "add", id: "milk" })), n = mine.told.length;
    expect(run(mine, { type: "delivered" }).told.length).toBe(n);
  });
});
describe("her own home", () => {
  it("drops the example note once Rashi is linked, but keeps a real cart", () => {
    expect(run(start(), { type: "own" })).toMatchObject({ mode: "none", lines: [], note: null, linked: true, own: true, times: {} });
    expect(cart(run(start(), { type: "add", id: "milk" }, { type: "drop", id: "dal" }, { type: "linked" }))).toEqual([["paneer", 3], ["milk", 1]]);
    const again = run(start(), { type: "own" }, { type: "add", id: "milk" }, { type: "restart", today: T });
    expect([again.mode, again.own, again.linked]).toEqual(["none", true, true]);
  });
  it("has no example week", () => { const s = run(ordered(start()), { type: "keepAsking" }, { type: "own" }); expect(run(s, { type: "nextWeek", id: "next-week-1", today: T })).toBe(s); });
  it("still opens a screen saved before all this existed", () => {
    const old = JSON.parse(save(ordered(start())));
    for (const k of ["seq", "toldTo", "linked", "own", "placedId", "placedAt", "toCancel", "delivered", "left"]) delete old[k];
    expect(load(JSON.stringify(old))).toMatchObject({ mode: "placed", delivered: false, left: {} });
  });
});
describe("stock", () => {
  const with_ = (left: Record<string, number>) => run(start(), { type: "left", left });
  const say2 = (s: Home, text: string) => run(s, { type: "understood", text, changes: match(text), how: "ai", heardBy: "", model: "", costPaise: 0 });
  it("says what is out of stock or running low", () => {
    expect(say2(with_({ milk: 0 }), "doodh daal do")).toMatchObject({ msg: "Milk is out of stock." });
    const few = say2(with_({ milk: 2 }), "paanch litre doodh");
    expect([few.lines.find((l) => l.productId === "milk")?.packs, few.msg]).toEqual([2, "Only 2 L of milk left."]);
    expect(run(with_({ tomato: 0 }), { type: "add", id: "tomato" }).msg).toBe("Tomatoes are out of stock.");
    expect(cart(run(with_({ dal: 1 }), { type: "packs", id: "dal", packs: 2 }))).toEqual([["dal", 1], ["paneer", 3]]);
  });
  it("tells Rashi that what she asked for isn't coming", () => {
    const s = run(with_({ curd: 0 }), { type: "incoming", id: "list-1-id", today: T, text: "dahi aur doodh khatam", changes: match("dahi aur doodh khatam"), how: "ai", heardBy: "", model: "", costPaise: 0, seq: 1 });
    expect([cart(s), s.msg]).toEqual([[["milk", 1]], "Curd is out of stock."]);
    expect(last(ordered(s))).toEqual({ type: "coming", ids: [["milk", 1]], gone: ["curd"] });
  });
  it("takes what the server says is left, and cancels on the server after Undo", () => {
    const p = run(start(), { type: "order", id: "first-order" });
    const s = run(p, { type: "repriced", id: "first-order", lines: [{ productId: "dal", packs: 1, price: 170 }], left: { paneer: 0 } });
    expect([cart(s), s.msg, s.left]).toEqual([[["dal", 1]], "Paneer is out of stock.", { paneer: 0 }]);
  });
  it("orders the same again", () => {
    expect(cart(run(ordered(start()), { type: "again", lines: [{ productId: "milk", packs: 2 }, { productId: "dal", packs: 1 }] }))).toEqual([["milk", 2], ["dal", 1]]);
  });
});

describe("the live list on Rashi's screen", () => {
  const say = (text: string, seq?: number, join?: boolean): Event => ({ type: "incoming", id: `l-${seq}-id`, today: T, text, changes: read(text), how: "ai", heardBy: "", model: "", costPaise: 0, seq, join });
  it("hears of every change to her list, and only the newest one is kept", () => {
    const s = run(start(), say("dahi aur shimla mirch khatam", 1), { type: "add", id: "bread" });
    expect(last(s)).toEqual({ type: "cart", ids: [["curd", 1], ["capsicum", 1], ["bread", 1]], gone: [] });
    expect(s.told.filter((t) => t.type === "cart").length).toBe(1);
    expect(last(run(s, { type: "drop", id: "curd" }))?.ids).toEqual([["capsicum", 1], ["bread", 1]]);
    expect(run(s, { type: "search", text: "a" }).told).toBe(s.told);
  });
  it("takes off what she takes back, and tells Kokilaben", () => {
    const s = run(start(), say("dahi aur shimla mirch khatam", 1), { type: "add", id: "bread" }, say("yaar shimla mirch galti se add kar diya tha, woh hata do", 2));
    expect([cart(s), s.msg]).toEqual([[["curd", 1], ["bread", 1]], "Rashi took off capsicum."]);
    expect(last(s)?.ids).toEqual([["curd", 1], ["bread", 1]]);
    expect([cart(run(s, say("bread hata do", 3)))]).toEqual([[["curd", 1]]]);
  });
  it("is Kokilaben's own cart again once nothing of Rashi's is left", () => {
    const s = run(start(), say("shimla mirch khatam", 1), { type: "add", id: "bread" }, say("shimla mirch hata do", 2));
    expect([s.from, s.mode, cart(s), last(s)]).toEqual(["owner", "card", [["bread", 1]], { type: "cart", ids: [], gone: [] }]);
    const none = run(start(), say("shimla mirch khatam", 1), say("shimla mirch hata do", 2));
    expect([none.mode, none.lines, none.msg]).toEqual(["none", [], "Rashi took off capsicum."]);
  });
  it("adds to the example on /both, where Rashi can see it", () => {
    expect(cart(run(start(), say("shimla mirch khatam", undefined, true)))).toEqual([["dal", 1], ["paneer", 3], ["capsicum", 1]]);
    expect(cart(run(start(), say("paneer hata do", undefined, true)))).toEqual([["dal", 1]]);
  });
  it("can't take anything off an order that has gone", () => {
    const s = ordered(run(start(), say("shimla mirch khatam", 1)));
    expect(run(s, say("shimla mirch hata do", 2)).placed).toEqual(s.placed);
  });
});
