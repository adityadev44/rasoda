import { test, expect, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

/*
 * THE DESIGN LOCK. Each screen of the app is compared with the same screen of design/prototype.html,
 * drawn by the same browser. If one of these fails, the app is wrong, not the test.
 * Never loosen MAX_DIFF, delete a check, or edit design/ to make it pass.
 */
const MAX_DIFF = 0.004;
const prototype = pathToFileURL(resolve("design/prototype.html")).href;

async function matches(page: Page, screen: string) {
  const size = page.viewportSize()!;
  const ref = await page.context().newPage();
  await ref.setViewportSize(size);
  await ref.goto(`${prototype}?bare#${screen}`);
  await ref.evaluate(() => document.fonts.ready.then(() => true));
  await ref.waitForTimeout(400);
  const want = await ref.screenshot();
  await ref.close();

  const name = screen.replace("/", "-") + ".png";
  const file = test.info().snapshotPath(name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, want);

  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    document.querySelectorAll("div").forEach((d) => (d.scrollTop = 0));
    return document.fonts.ready.then(() => true);
  });
  await page.mouse.move(0, 0);
  await page.waitForTimeout(500);
  expect(await page.screenshot(), `${screen} must look like the prototype`).toMatchSnapshot(name, { maxDiffPixelRatio: MAX_DIFF });
}

/** AI answers are fixed here, so this file checks the screens and not the AI. */
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-27T21:00:00+05:30") });
  await page.route("**/api/voice", (r) => r.fulfill({ json: { hear: "server", speak: "browser" } }));
  await page.route("**/api/transcribe", (r) => r.fulfill({ json: { text: "Paneer hata do, dahi daal do", seconds: 2, costPaise: 2 } }));
  await page.route("**/api/interpret", (r) =>
    r.fulfill({
      json: {
        source: "ai",
        costPaise: 2,
        changes: [
          { action: "remove", productId: "paneer", heard: "paneer hata do", amount: null, unit: null, people: null },
          { action: "add", productId: "curd", heard: "dahi daal do", amount: null, unit: null, people: null },
        ],
      },
    }),
  );
});

const tap = (page: Page, name: string | RegExp) => page.getByRole("button", { name }).first().click();

test("first open", async ({ page }) => {
  await page.goto("/first");
  await matches(page, "kokilaben/open");
});

test("tap an item to change it", async ({ page }) => {
  await page.goto("/first");
  await tap(page, /Toor dal, 1 kg/);
  await matches(page, "kokilaben/edit");
});

test("order, yes, next week, undo", async ({ page }) => {
  await page.goto("/first");
  await tap(page, "Order ₹455");
  await matches(page, "kokilaben/placed");
  await tap(page, "How AI made this order");
  await expect(page.getByText("You. AI can never approve spending")).toBeVisible();
  await tap(page, "Close");
  await tap(page, "Yes, send it");
  await matches(page, "kokilaben/saved");
  await tap(page, "See next week");
  await matches(page, "kokilaben/auto");
  await tap(page, "Undo");
  await matches(page, "kokilaben/undone");
  await tap(page, "Ask me again next time");
  await expect(page.getByText("Next time Rashi asks for dal, you decide.")).toBeVisible();
});

test("order, keep asking, next week", async ({ page }) => {
  await page.goto("/first");
  await tap(page, "Order ₹455");
  await tap(page, "Keep asking me");
  await tap(page, "See next week");
  await matches(page, "kokilaben/asked");
  await tap(page, "Order ₹170");
  await expect(page.getByText("Dal is on the way.")).toBeVisible();
});

test("not now, then open again", async ({ page }) => {
  await page.goto("/first");
  await tap(page, "Not now");
  await matches(page, "kokilaben/waiting");
  await tap(page, /Rashi's list is waiting/);
  await matches(page, "kokilaben/open");
});

test("change the cart by voice, then order", async ({ page }) => {
  await page.goto("/first");
  await tap(page, /Change anything/);
  await expect(page.getByText("Listening. Tap when you finish.")).toBeVisible();
  await page.clock.runFor(500);
  await tap(page, /Listening/);
  await expect(page.getByText("You said")).toBeVisible();
  await page.clock.runFor(1_000);
  await expect(page.getByRole("button", { name: "Order ₹215" })).toBeVisible();
  await tap(page, "Order ₹215");
  await expect(page.getByText("Dal and curd are on the way.")).toBeVisible();
  await expect(page.getByText(/Paneer nahi/)).toBeVisible();
});

test("small iPhone: the whole first card fits", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 550 });
  await page.goto("/first");
  const box = await page.getByRole("button", { name: "Order ₹455" }).boundingBox();
  expect(box!.y + box!.height).toBeLessThanOrEqual(550);
});

test("laptop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto("/first");
  await matches(page, "laptop");
});

test("the cook's screen", async ({ page }) => {
  await page.goto("/cook");
  await matches(page, "rashi/idle");
});
