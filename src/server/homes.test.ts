import { randomBytes } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { fresh, save } from "../core/home";
import { clearHome, getHome, getLink, homeOf, isHome, makeLink, putHome } from "./homes";
import { cancelOrder, pastOrders, placeOrder } from "./orders";

/* Runs against a throwaway Postgres: eval "$(scripts/test-db.sh)". Skipped without one. */
const url = process.env.TEST_DATABASE_URL;
beforeAll(() => { process.env.DATABASE_URL = url; delete process.env.REDIS_URL; });
const home = () => randomBytes(9).toString("hex"), order = (h: string, id: string, packs: number, productId = "milk") => placeOrder({ id, home: h, lines: [{ productId, packs }], expectedTotal: packs * (productId === "milk" ? 66 : 170) });

describe.skipIf(!url)("the database", () => {
  it("keeps a home, and never lets an old screen overwrite a newer one", async () => {
    const h = home(), a = save(fresh("2026-12-28")), b = save({ ...fresh("2026-12-28"), week: 2 });
    expect(await getHome(h)).toEqual({ left: {} });
    expect(await putHome(h, a, 0)).toEqual({ rev: 1 });
    expect(await putHome(h, b, 1)).toEqual({ rev: 2 });
    expect(await putHome(h, a, 1)).toMatchObject({ rev: 2, state: { week: 2 } });
    expect(await putHome(h, a, 0)).toMatchObject({ rev: 2 });
    expect(await getHome(h)).toMatchObject({ rev: 2, state: { week: 2 }, by: "" });
    expect(await putHome(h, a, 2, "page-one")).toEqual({ rev: 3 });
    expect([await getHome(h), await putHome(h, b, 2, "page-two")]).toMatchObject([{ rev: 3, by: "page-one" }, { rev: 3, by: "page-one" }]);
  });
  it("gives one link, and ends the old one when it is replaced", async () => {
    const h = home();
    expect(await getLink(h)).toBe("none");
    const one = (await makeLink(h, false))!;
    expect(await makeLink(h, false)).toEqual(one);
    expect([isHome(one.link), one.link.length, one.opened]).toEqual([false, 20, false]);
    expect(await homeOf(one.link)).toBe(h);
    expect(await getLink(h)).toEqual({ ...one, opened: true });
    const two = (await makeLink(h, true))!;
    expect(two.link).not.toBe(one.link);
    expect([await homeOf(one.link), await homeOf(two.link), await homeOf("r-000000000000000000")]).toEqual(["ended", h, "ended"]);
  });
  it("places an order once, counts stock, and never goes below zero", async () => {
    const h = home();
    const first = await order(h, "order-0001", 10), again = await order(h, "order-0001", 10);
    expect(again).toEqual(first);
    expect((await getHome(h))!.left).toEqual({ milk: 30 });
    for (const id of ["order-0002", "order-0003"]) await order(h, id, 10);
    await order(h, "order-0004", 7);
    expect(await order(h, "order-0005", 5)).toEqual({ lines: [{ productId: "milk", packs: 3, price: 66 }], total: 198, left: { milk: 3 } });
    // Two taps on two phones at the same moment can't both take the last packs.
    const both = await Promise.all(["order-0006", "order-0007"].map((id) => order(h, id, 3)));
    expect(both.filter((r) => "order" in r)).toHaveLength(1);
    expect((await pastOrders(h))!.length).toBe(5);
    expect(await order(home(), "order-0001", 10)).toHaveProperty("order");
  });
  it("puts a cancelled order back on the shelf, once", async () => {
    const h = home();
    await order(h, "order-0001", 4, "dal");
    expect(await cancelOrder({ home: h, id: "order-0001" })).toBe(true);
    expect(await cancelOrder({ home: h, id: "order-0001" })).toBe(true);
    expect((await getHome(h))!.left).toEqual({ dal: 40 });
    expect((await pastOrders(h))![0]).toMatchObject({ id: "order-0001", cancelled: true, total: 680, lines: [{ productId: "dal", packs: 4, price: 170 }] });
  });
  it("starts over with no orders and full shelves, and keeps the link", async () => {
    const h = home(), link = await makeLink(h, false);
    await order(h, "order-0001", 4);
    expect(await clearHome(h)).toBe(true);
    expect([await pastOrders(h), (await getHome(h))!.left, await getLink(h)]).toEqual([[], {}, link]);
  });
});
it("without a database, every answer is null and orders still go", async () => {
  delete process.env.DATABASE_URL;
  const h = home();
  expect([await getHome(h), await putHome(h, "{}", 0), await makeLink(h, false), await homeOf("r-000000000000000000"), await pastOrders(h)]).toEqual([null, null, null, null, null]);
  expect(await order(h, "order-0009", 2)).toHaveProperty("order");
});
