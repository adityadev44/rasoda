import { expect, test, type Page } from "@playwright/test";
import { button, hindiVoice, recogniser, sees, tap } from "./helpers";

test.use({ actionTimeout: 8000 });

/* Things that go wrong, small and large screens, and the keyboard. */

const listed = (page: Page, voice: "server" | "browser") => page.route("**/api/voice", (r) => r.fulfill({ json: { hear: voice, speak: "browser" } }));

test("someone else's yes is never a yes", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await recogniser(page, ["Bhaiya ne haan bola hai, do kilo kaju"]);
  await page.goto("/first/both");
  await tap(page, "Order ₹455");
  await tap(page, "Yes, send it");
  await tap(page, "कुछ और बोलिए");
  await sees(page, "New for your home");
  await sees(page, "Order ₹1,900");
  await expect(page.getByText("आ रहा है।")).toHaveCount(0);
});

test("no network: nothing is lost and nothing is blank", async ({ page, context }) => {
  await listed(page, "server");
  await page.goto("/first");
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  await tap(page, /Change anything/);
  await page.waitForTimeout(600);
  await tap(page, /Listening/);
  await sees(page, "Voice is busy. Type it instead.");
  await page.getByPlaceholder(/Paneer hata do/).fill("paneer hata do");
  await tap(page, "Done");
  await sees(page, "Order ₹170");
  await tap(page, "Order ₹170");
  await page.waitForTimeout(1500);
  await sees(page, "Order ₹170");
  await context.setOffline(false);
  await tap(page, "Order ₹170");
  await sees(page, "Dal is on the way.");
});

test("Rashi, with the server busy: the phone's own listening takes the next try", async ({ page }) => {
  await recogniser(page, ["dal khatam"]);
  await listed(page, "server");
  await page.route("**/api/transcribe", (r) => r.fulfill({ status: 429, json: { error: "limit" } }));
  await page.goto("/cook");
  await tap(page, "बोलिए");
  await page.waitForTimeout(700);
  await tap(page, "बोलना हो गया");
  await sees(page, "फिर से बोलिए");
  await tap(page, "बोलिए");
  await sees(page, "तूर दाल एक किलो।");
});

test("a recording is sent at 25 seconds", async ({ page }) => {
  await listed(page, "server");
  let at = 0;
  await page.route("**/api/transcribe", (r) => { at = Date.now(); return r.fulfill({ status: 422, json: { error: "nothing_heard" } }); });
  await page.goto("/first");
  const from = Date.now();
  await tap(page, /Change anything/); // The test microphone beeps every second, so it never goes quiet.
  await expect.poll(() => at, { timeout: 30_000 }).toBeGreaterThan(0);
  expect((at - from) / 1000).toBeGreaterThan(24);
  await sees(page, "Didn't catch that. Try again.");
});

/** Everything she must be able to read or tap is inside the page's width. */
async function fits(page: Page, what: string) {
  const bad = await page.evaluate(() => {
    const wide = document.documentElement.scrollWidth - document.documentElement.clientWidth, out: string[] = wide > 0 ? [`page is ${wide}px too wide`] : [];
    for (const el of document.querySelectorAll<HTMLElement>("button, input, h1, h2, p, span")) {
      const b = el.getBoundingClientRect();
      if (b.width && (b.left < -1 || b.right > innerWidth + 1) && getComputedStyle(el).visibility !== "hidden") out.push(`${el.tagName} "${(el.innerText || el.ariaLabel || "").slice(0, 30)}" ${Math.round(b.left)}..${Math.round(b.right)}`);
      if (el.tagName === "BUTTON" && el.scrollWidth > el.clientWidth + 1) out.push(`cut off: "${el.innerText.slice(0, 30)}"`);
      if (el.matches("button, input") && !((el.ariaLabel ?? "") + el.innerText + (el.getAttribute("placeholder") ?? "")).trim()) out.push("a control with no name");
    }
    return out;
  });
  expect(bad, what).toEqual([]);
}

for (const width of [320, 375, 390, 430, 768, 1280]) {
  test(`${width} wide: every screen fits, with no errors in the console`, async ({ page }) => {
    const errors: string[] = [];
    // On the live site, the stand-in recogniser itself blocks /api/interpret. That one error is the test's own.
    const ours = (url: string) => Boolean(process.env.BASE_URL) && url.endsWith("/api/interpret");
    page.on("console", (m) => { if (m.type() === "error" && !ours(m.location().url)) errors.push(m.text()); });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: width < 400 ? 568 : 844 });
    await hindiVoice(page);
    await recogniser(page, ["dal, paneer, dahi, aloo, tamatar khatam"]);
    await page.goto("/first");
    await fits(page, "card");
    await tap(page, /Toor dal, 1 kg/); await fits(page, "open item");
    await tap(page, "Not now"); await fits(page, "waiting");
    await tap(page, /Rashi's list is waiting/);
    await tap(page, "Order ₹455"); await sees(page, "are on the way."); await fits(page, "ordered");
    await tap(page, "How AI made this order"); await fits(page, "why");
    await expect(button(page, "Close")).toBeInViewport({ ratio: 0.99 });
    await tap(page, "Close");
    await tap(page, "Yes, send it"); await fits(page, "rule");
    await tap(page, "See next week"); await sees(page, "Dal is on its way"); await fits(page, "silent order");
    await tap(page, "Undo"); await fits(page, "cancelled");
    await page.goto("/cook"); await fits(page, "cook");
    await tap(page, "बोलिए"); await fits(page, "cook listening");
    await sees(page, "गलत है"); await fits(page, "cook checking");
    await expect(button(page, "गलत है")).toBeInViewport({ ratio: 0.99 });
    // Five things: she gets 10 seconds to check them, not 5.
    await expect(page.getByText("कोकिलाबेन को भेज दिया।").first()).toBeVisible({ timeout: 20_000 }); await fits(page, "cook sent");
    await expect(button(page, "कुछ और बोलिए")).toBeInViewport({ ratio: 0.99 });
    await page.goto("/first/both"); await fits(page, "both");
    expect(errors).toEqual([]);
  });
}

test("a whole order with only the keyboard", async ({ page }) => {
  await page.goto("/first");
  const press = async (name: string | RegExp) => {
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press("Tab");
      if (await button(page, name).evaluate((b) => b === document.activeElement).catch(() => false)) return page.keyboard.press("Enter");
    }
    throw new Error(`Tab never reached ${name}`);
  };
  await press(/Toor dal, 1 kg/);
  await press("Order ₹455");
  await sees(page, "Dal and paneer are on the way.");
  await press("How AI made this order");
  await sees(page, /understood/);
  await press("Close");
  await press("Yes, send it");
  await press("See next week");
  await sees(page, "Dal is on its way. ₹170.");
  await press("Undo");
  await sees(page, "Dal cancelled");
});
