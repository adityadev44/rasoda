import { expect, it } from "vitest";
import { UNSEEN, cookLoad, cookNext, cookSave, cookSent, cookStart, type Cook, type CookEvent } from "./cook";
import { match } from "./matcher";
import { read, relative } from "./names";
import type { ToCook } from "./messages";

const run = (s: Cook, ...events: CookEvent[]) => events.reduce(cookNext, s);
const heard = (text: string): CookEvent => ({ type: "heard", said: { text, changes: match(text), source: "matcher", model: "", heardBy: "browser", costPaise: 0 } });
const reply = (type: ToCook["type"], ids: ToCook["ids"] = [], gone: string[] = []): CookEvent => ({ type: "reply", reply: { type, ids, gone }, now: 1000 });

it("hears a list, counts down, and sends it once", () => {
  let s = run(cookStart(), { type: "talk" }, { type: "working" }, heard("Dal khatam. Paneer bhi, chhe log hain."));
  expect([s.step, s.ids, s.left]).toEqual(["check", [["dal", 1], ["paneer", 3]], 5]);
  for (let i = 0; i < 7; i++) s = run(s, { type: "tick" });
  expect(s.left).toBe(0);
  s = run(s, { type: "sent", now: 5 });
  expect(s.step).toBe("sent");
  expect(run(s, { type: "sent", now: 9 })).toBe(s);
});
it("asks again when there is nothing to buy in it", () => {
  expect(run(cookStart(), { type: "talk" }, heard("accha theek hai")).step).toBe("missed");
  expect(run(cookStart(), { type: "talk" }, heard("dal nahi chahiye")).step).toBe("missed");
});
it("says what really happened", () => {
  const s = run(cookSent(0), reply("coming", [["dal", 1], ["curd", 1]], ["paneer"]));
  expect([s.step, s.ids, s.gone]).toEqual(["coming", [["dal", 1], ["curd", 1]], ["paneer"]]);
  expect(run(s, reply("cancelled", [["dal", 1]])).step).toBe("cancelled");
  expect(run(s, reply("later")).ids).toEqual(s.ids);
  expect(run(s, reply("restart", [["dal", 1], ["paneer", 3]]))).toEqual(cookSent(1000));
  expect(run(s, reply("restart")).step).toBe("idle");
});
it("says Kokilaben hasn't looked, after 5 minutes, and still takes her answer", () => {
  const s = cookSent(0);
  expect(run(s, { type: "clock", now: UNSEEN - 1 })).toBe(s);
  const late = run(s, { type: "clock", now: UNSEEN });
  expect(late.step).toBe("unseen");
  expect(run(late, reply("coming", [["dal", 1]])).step).toBe("coming");
});
it("is not interrupted while she talks", () => {
  const s = run(cookSent(0), { type: "talk" }, reply("coming", [["dal", 1]]));
  expect(s.step).toBe("listening");
  const missed = run(s, { type: "missed" }), clock: CookEvent = { type: "clock", now: 1 };
  expect([missed.step, run(missed, clock).step, run(missed, clock, clock, clock).step]).toEqual(["missed", "missed", "coming"]);
  expect(run(s, heard("aloo khatam"), { type: "sent", now: 1 }).step).toBe("sent");
});
it("saves what was sent, and never a half-spoken list", () => {
  const s = run(cookSent(7), reply("coming", [["dal", 1]], ["paneer"]));
  expect(cookLoad(cookSave(s))).toEqual(s);
  expect(cookLoad(cookSave(run(s, { type: "talk" })))?.step).toBe("idle");
  for (const bad of [null, "{", "null", '{"version":0}']) expect(cookLoad(bad)).toBeNull();
});
it("tells her what the store doesn't have", () => {
  const said = (text: string): CookEvent => ({ type: "heard", said: { text, changes: read(text), source: "matcher", model: "", heardBy: "browser", costPaise: 0 } });
  expect(run(cookStart(), { type: "talk" }, said("hing khatam"))).toMatchObject({ step: "unsold", missing: ["hing"] });
  expect(run(cookStart(), { type: "talk" }, said("hing khatam aur doodh khatam"))).toMatchObject({ step: "check", ids: [["milk", 1]], missing: ["hing"] });
});
it("says the order arrived, unless she has sent a new list since", () => {
  const s = run(cookSent(0), reply("coming", [["dal", 1]]), reply("delivered", [["dal", 1]]));
  expect([s.step, s.ids, cookLoad(cookSave(s))?.step]).toEqual(["delivered", [["dal", 1]], "delivered"]);
  const waiting = cookSent(0);
  expect(run(waiting, reply("delivered", [["dal", 1]]))).toBe(waiting);
});

const says = (text: string): CookEvent => ({ type: "heard", said: { text, changes: read(text), source: "matcher", model: "", heardBy: "browser", costPaise: 0 } });
const SEND: CookEvent = { type: "sent", now: 1 };
it("keeps one list, adds to it, and takes things off it", () => {
  let s = run(cookStart(), { type: "talk" }, says("dahi khatam"), SEND, { type: "talk" }, says("shimla mirch aur aloo khatam"), SEND);
  expect([s.ids, s.list]).toEqual([[["curd", 1], ["capsicum", 1], ["potato", 1]], [["curd", 1], ["capsicum", 1], ["potato", 1]]]);
  s = run(s, { type: "talk" }, says("yaar yaar shimla mirch galti se add kar diya tha, woh hata do"));
  expect([s.step, s.ids, s.gone]).toEqual(["check", [], ["capsicum"]]);
  s = run(s, SEND);
  expect([s.step, s.list, s.gone]).toEqual(["sent", [["curd", 1], ["potato", 1]], ["capsicum"]]);
});
it("shows Kokilaben's changes to the list at once, without a word", () => {
  const s = run(cookSent(0), reply("cart", [["dal", 1], ["curd", 2]]));
  expect([s.step, s.ids, s.list]).toEqual(["sent", [["dal", 1], ["curd", 2]], [["dal", 1], ["curd", 2]]]);
  expect(run(s, reply("cart", [["dal", 1], ["curd", 2]]))).toBe(s);
  const talking = run(s, { type: "talk" }, reply("cart", [["dal", 1]]));
  expect([talking.step, talking.list]).toEqual(["listening", [["dal", 1]]]);
  expect(run(s, reply("cart", [])).step).toBe("idle");
});
it("says when it is too late, or was never on the list", () => {
  const gone = run(cookSent(0), reply("coming", [["dal", 1], ["paneer", 3]]));
  expect([gone.list, gone.way]).toEqual([[], [["dal", 1], ["paneer", 3]]]);
  expect(run(gone, { type: "talk" }, says("paneer hata do")).step).toBe("late");
  expect(run(cookSent(0), { type: "talk" }, says("shimla mirch hata do")).step).toBe("absent");
  // Kokilaben ordered while she was still taking it off.
  expect(run(cookSent(0), { type: "talk" }, says("paneer hata do"), reply("coming", [["dal", 1], ["paneer", 3]]), SEND)).toMatchObject({ step: "coming", way: [["dal", 1], ["paneer", 3]] });
});
it("opens a screen saved before there was a live list", () => {
  expect(cookLoad('{"version":1,"step":"sent","ids":[["dal",1]],"gone":[],"sentAt":5}')).toMatchObject({ step: "sent", list: [["dal", 1]] });
  expect(cookLoad('{"version":1,"step":"coming","ids":[["dal",1]],"gone":[],"sentAt":5}')).toMatchObject({ step: "coming", list: [] });
});

it("a smaller pack is a change, not something taken off", () => {
  const list = run(cookStart(), { type: "talk" }, says("bread khatam"), SEND), text = "bread ka chhota packet kar de";
  const s = run(list, { type: "talk" }, { type: "heard", said: { text, changes: relative(read(text), text, [{ productId: "bread", packs: 1 }]), source: "matcher", model: "", heardBy: "", costPaise: 0 } });
  expect([s.step, s.ids, s.gone]).toEqual(["check", [["breadsmall", 1]], []]);
  expect(run(s, SEND).list).toEqual([["breadsmall", 1]]);
});
