import { expect, test, type Browser, type Page } from "@playwright/test";
import { button, recogniser, sees, tap } from "./helpers";

/* Her own home on the server: the link to Rashi's phone, past orders, stock, and coming back with nothing on the device. */
test.skip(!process.env.BASE_URL && !process.env.TEST_DATABASE_URL, 'needs a database: eval "$(scripts/test-db.sh)"');

const phone = async (browser: Browser, words: string[] = []) => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await recogniser(page, words);
  return page;
};
const homeOf = async (page: Page) => (await page.waitForFunction(() => localStorage.getItem("rasoda:home"))).jsonValue();
const mic = "बोलिए", again = "कुछ और बोलिए", sent = "कोकिलाबेन को भेज दिया।";

test("link Rashi, get her list, order, delivered, past orders, then lose the phone and come back", async ({ browser }) => {
  test.setTimeout(120_000);
  const owner = await phone(browser), cook = await phone(browser, ["dahi, paneer aur aloo chahiye", "doodh khatam"]);
  await owner.goto("/first");
  await tap(owner, "Menu");
  await tap(owner, /Add Rashi's phone/);
  const link = await owner.getByText(/\/cook\?h=r-/).innerText();
  const home = await homeOf(owner);
  expect(link).not.toContain(home!);
  await cook.goto(link);
  await sees(owner, "Rashi's phone is linked.");
  await tap(owner, "Back");
  await tap(owner, "Close");
  await expect(owner.getByText("Dal khatam")).toHaveCount(0);

  await tap(cook, mic);
  await sees(cook, sent);
  await sees(owner, "Order ₹174");
  await tap(owner, "Order ₹174");
  await sees(cook, "आ रहा है।");
  await expect(owner.getByText("Curd, paneer and potatoes delivered.")).toBeVisible({ timeout: 25_000 });
  await sees(cook, "सामान आ गया।");
  await tap(cook, again);
  await sees(cook, "दूध एक लीटर।");
  await sees(cook, sent);
  await sees(owner, "Order ₹66");
  await owner.waitForTimeout(1800); // It is saved within a second.

  // A new phone, with nothing on it but her link.
  const fresh = await phone(browser);
  await fresh.goto(`/?h=${home}`);
  await sees(fresh, "Order ₹66");
  await tap(fresh, "Menu");
  await tap(fresh, "Past orders");
  await sees(fresh, "Curd, 400 g · Paneer, 200 g · Potatoes, 1 kg");
  await sees(fresh, "Delivered");
  await tap(fresh, "Order again, ₹174");
  await sees(fresh, "Order ₹240");
});

test("opened while the connection is dead: her own home comes by itself when it's back, and Rashi's list too", async ({ browser }) => {
  const owner = await phone(browser), cook = await phone(browser, ["dahi khatam"]);
  await owner.goto("/first");
  const home = await homeOf(owner);
  await tap(owner, /^Add Milk$/);
  await sees(owner, "Order ₹521");
  await owner.waitForTimeout(1800); // It is saved within a second.
  const fresh = await phone(browser), dead = /\/api\/(state|home)\//;
  await fresh.route(dead, (r) => r.abort());
  await fresh.goto(`/?h=${home}`);
  await sees(fresh, "Order ₹455"); // The example, because nothing answers.
  await fresh.waitForTimeout(3000);
  await fresh.unroute(dead);
  await sees(fresh, "Order ₹521");
  await cook.goto(`/cook?h=${home}`);
  await tap(cook, mic);
  await sees(cook, sent);
  await sees(fresh, /^Curd,/);
});

test("a replaced link stops working at once, and the new one works", async ({ browser }) => {
  const owner = await phone(browser), old = await phone(browser, ["dal khatam"]), next = await phone(browser, ["dal khatam"]);
  await owner.goto("/first");
  await tap(owner, "Menu");
  await tap(owner, /Add Rashi's phone/);
  const first = await owner.getByText(/\/cook\?h=r-/).innerText();
  await old.goto(first);
  await sees(owner, "Rashi's phone is linked.");
  await tap(owner, "Make a new link");
  await tap(owner, "Yes, make a new link");
  await expect(owner.getByText(/\/cook\?h=r-/)).not.toHaveText(first);
  const second = await owner.getByText(/\/cook\?h=r-/).innerText();
  await expect(old.getByText("यह लिंक अब नहीं चलता")).toBeVisible({ timeout: 15_000 });
  await next.goto(second);
  await tap(next, mic);
  await sees(next, sent);
  await tap(owner, "Back"); await tap(owner, "Close");
  await sees(owner, "Order ₹170");
});

test("Rashi's link can't open Kokilaben's home, read her orders or place one", async ({ browser, request, baseURL }) => {
  const owner = await phone(browser);
  await owner.goto("/first");
  await tap(owner, "Menu"); await tap(owner, /Add Rashi's phone/);
  const code = new URL(await owner.getByText(/\/cook\?h=r-/).innerText()).searchParams.get("h")!;
  const statuses = await Promise.all([
    request.get(`${baseURL}/api/state/${code}`), request.get(`${baseURL}/api/orders/${code}`), request.get(`${baseURL}/api/link/${code}`), request.get(`${baseURL}/api/home/${code}?to=owner&after=0`),
    request.post(`${baseURL}/api/order`, { data: { id: "order-0001", home: code, lines: [{ productId: "dal", packs: 1 }], expectedTotal: 170 } }),
    request.post(`${baseURL}/api/home/${code}`, { data: { to: "cook", message: { type: "coming", ids: [], gone: [] } } }),
  ]);
  expect(statuses.map((r) => r.status())).toEqual([400, 400, 400, 400, 400, 400]);
  await owner.goto(`/?h=${code}`);
  await sees(owner, "This link doesn't work");
});

test("two of her phones: the one used last wins, and neither breaks", async ({ browser }) => {
  const one = await phone(browser), two = await phone(browser);
  await one.goto("/first");
  await tap(one, "Add Milk");
  await sees(one, "Order ₹521");
  await one.waitForTimeout(1800);
  const home = await homeOf(one);
  await two.goto(`/?h=${home}`);
  await sees(two, "Order ₹521");
  await tap(two, "Add Curd");
  await two.waitForTimeout(1800);
  await one.reload();
  await sees(one, "Order ₹566");
});

test("a refresh in the middle of a slow save loses nothing", async ({ browser }) => {
  const one = await phone(browser);
  await one.goto("/first");
  const home = await homeOf(one);
  await tap(one, "Add Milk");
  await one.waitForTimeout(1800);
  // The save reaches the server, but its answer never gets back, like a phone losing its network.
  await one.route("**/api/state/*", async (r) => { if (r.request().method() === "PUT") { await r.fetch(); await new Promise((d) => setTimeout(d, 4000)); await r.abort().catch(() => {}); } else await r.continue(); });
  await tap(one, "Add Curd");
  await one.waitForTimeout(1500);
  await tap(one, "Add Bread");
  await one.waitForTimeout(100);
  await one.unroute("**/api/state/*");
  await one.reload();
  await sees(one, "Order ₹616");
  // Again, with two refreshes before anything is answered.
  await one.route("**/api/state/*", async (r) => { await new Promise((d) => setTimeout(d, 900)); await r.continue().catch(() => {}); });
  await tap(one, "Add Tomatoes");
  await one.waitForTimeout(800);
  await one.reload();
  await tap(one, "Add Onions");
  await one.reload();
  await sees(one, "Order ₹682");
  await one.waitForTimeout(4500);
  await sees(one, "Order ₹682");
  const two = await phone(browser);
  await two.goto(`/?h=${home}`);
  await sees(two, "Order ₹682");
});

test("stock runs out, and Undo puts it back", async ({ browser, request, baseURL }) => {
  const owner = await phone(browser);
  await owner.goto("/first");
  const home = await homeOf(owner);
  const buy = (n: number, packs: number) => request.post(`${baseURL}/api/order`, { data: { id: `order-000${n}`, home, lines: [{ productId: "milk", packs }], expectedTotal: packs * 66 } });
  for (const n of [1, 2, 3, 4]) expect((await buy(n, 10)).status()).toBe(200);
  await tap(owner, /^Add Milk$/);
  await tap(owner, "Order ₹521");
  await sees(owner, "Milk is out of stock.");
  await sees(owner, "Order ₹455");
  expect((await request.delete(`${baseURL}/api/order`, { data: { home, id: "order-0004" } })).status()).toBe(200);
  await owner.reload();
  await tap(owner, /^Add Milk$/);
  await tap(owner, "Order ₹521");
  await sees(owner, "Dal, paneer and milk are on the way.");
});

for (const width of [320, 390, 1280]) test(`the Menu fits, ${width} wide`, async ({ page }) => {
  await page.setViewportSize({ width, height: width < 400 ? 568 : 844 });
  await page.goto("/first");
  for (const [open, ready] of [[/Add Rashi's phone/, "Waiting for Rashi to open it."], [/Past orders/, "No orders yet."], [/Open on another phone/, "Copy the link"], [/^Start over/, "Yes, start over"]] as const) {
    await tap(page, "Menu"); await tap(page, open); await sees(page, ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await button(page, "Back").click(); await tap(page, "Close");
  }
});
