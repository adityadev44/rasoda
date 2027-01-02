import { expect, test } from "@playwright/test";
import { button, recogniser, sees, tap, type, typeInstead } from "./helpers";

/* What the app does, with nothing mocked except where a test says so. The design is checked in design.spec.ts. */

test("a refresh comes back to the same screen, and Start over clears it", async ({ page }) => {
  await page.goto("/first");
  await tap(page, /Toor dal, 1 kg/);
  await tap(page, /more/i);
  await sees(page, "Order ₹625");
  await page.reload();
  await sees(page, "Order ₹625");
  await sees(page, "You changed this");
  await tap(page, "Not now");
  await page.reload();
  await tap(page, /Rashi's list is waiting/);
  await tap(page, "Order ₹625");
  await sees(page, "Dal and paneer are on the way.");
  await page.reload();
  await tap(page, "Yes, send it");
  await page.reload();
  await tap(page, "See next week");
  await sees(page, "Dal is on its way. ₹340.");
  await page.reload();
  await sees(page, "Dal is on its way. ₹340.");
  await tap(page, "Undo");
  await page.reload();
  await tap(page, "Ask me again next time");
  await tap(page, "Menu");
  await tap(page, /^Start over/);
  await tap(page, "Yes, start over");
  await page.reload();
  await sees(page, "Order ₹455");
});

test("the date is today's in India", async ({ page }) => {
  await page.goto("/first");
  const now = new Date(Date.now() + 5.5 * 3_600_000);
  await sees(page, `${now.toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" })} ${now.getUTCDate()} ${now.toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" })}`);
});

test("search, add, remove", async ({ page }) => {
  await page.goto("/first");
  await page.getByRole("searchbox").fill("milk");
  await expect(page.getByRole("button", { name: /^Add / })).toHaveCount(2); // 1 L and 500 ml
  await tap(page, "Add Milk");
  await sees(page, "Order ₹521");
  await sees(page, "You added this");
  await tap(page, /^Milk, 1 L/);
  await tap(page, "Remove");
  await sees(page, "Order ₹455");
});

test("two quick taps make one order, and a lost network lets her try again", async ({ page }) => {
  const ids: string[] = [];
  let down = true;
  await page.route("**/api/order", async (r) => { ids.push(r.request().postDataJSON().id); if (down) return r.abort(); await new Promise((f) => setTimeout(f, 400)); return r.continue(); });
  await page.goto("/first");
  await tap(page, "Order ₹455");
  await expect.poll(() => ids.length).toBe(1);
  await page.waitForTimeout(200);
  down = false;
  await button(page, "Order ₹455").dblclick();
  await sees(page, "Dal and paneer are on the way.");
  expect(ids).toHaveLength(2);
  expect(ids[0]).toBe(ids[1]);
});

test("a changed price is shown, and nothing is ordered until she taps again", async ({ page }) => {
  await page.route("**/api/order", (r) => r.fulfill({ status: 409, json: { lines: [{ productId: "dal", packs: 1, price: 180 }, { productId: "paneer", packs: 3, price: 95 }], total: 465 } }), { times: 1 });
  await page.goto("/first");
  await tap(page, "Order ₹455");
  await sees(page, "Order ₹465");
});

test("a silent order that fails asks her instead", async ({ page }) => {
  await page.goto("/first");
  await tap(page, "Order ₹455");
  await tap(page, "Yes, send it");
  await page.route("**/api/order", (r) => r.abort());
  await tap(page, "See next week");
  await sees(page, "Order ₹170");
});

for (const words of ["Paneer hata do, dahi daal do", "पनीर हटा दो दही डाल दो"]) {
  test(`the browser hears "${words}"`, async ({ page }) => {
    await recogniser(page, [words]);
    await page.goto("/first");
    await tap(page, /Change anything/);
    await sees(page, "Listening. Tap when you finish.");
    // No second tap: it stops by itself after 2 quiet seconds.
    await sees(page, "You said");
    await expect(page.getByText(words).first()).toBeVisible();
    await sees(page, "Just added");
    await sees(page, "Order ₹215");
    await expect(page.getByText("Just added")).toBeHidden({ timeout: 5000 });
    await sees(page, "You asked for this");
    await tap(page, "Order ₹215");
    await sees(page, /Paneer nahi/);
    await tap(page, "How AI made this order");
    await sees(page, "The app understood");
    await sees(page, /keyword matcher read the words, not AI/);
  });
}

test("silence says so, and goes back to ready", async ({ page }) => {
  await recogniser(page, []);
  await page.goto("/first");
  await tap(page, /Change anything/);
  await page.waitForTimeout(400);
  await tap(page, /Listening/);
  await sees(page, "Didn't catch that. Try again.");
  await expect(page.getByText("Change anything? Say")).toBeVisible({ timeout: 8000 });
  await sees(page, "Order ₹455");
});

test("a refused microphone opens the text box", async ({ page }) => {
  await recogniser(page, [], "not-allowed");
  await page.goto("/first");
  await tap(page, /Change anything/);
  await sees(page, "Type it instead.");
  await page.getByPlaceholder(/Paneer hata do/).fill("paneer hata do, dahi daal do");
  await tap(page, "Done");
  await sees(page, "Order ₹215");
});

test("a browser that can't listen opens the text box", async ({ page }) => {
  await page.route("**/api/voice", (r) => r.fulfill({ json: { hear: "browser", speak: "browser" } }));
  await page.addInitScript(() => { const w = window as unknown as Record<string, unknown>; w.SpeechRecognition = w.webkitSpeechRecognition = undefined; });
  await page.goto("/first");
  await tap(page, /Change anything/);
  await sees(page, "Type it instead.");
});

test("over the limit, or with voice down, the text box says so", async ({ page }) => {
  await page.route("**/api/voice", (r) => r.fulfill({ json: { hear: "server", speak: "browser" } }));
  await page.route("**/api/transcribe", (r) => r.fulfill({ status: 429, json: { error: "limit" } }));
  await page.goto("/first");
  await tap(page, /Change anything/);
  await page.waitForTimeout(600);
  await tap(page, /Listening/);
  await sees(page, "Voice is busy. Type it instead.");
});

test("a recording stops by itself, is sent as sound, and lets the microphone go", async ({ page }) => {
  await page.route("**/api/voice", (r) => r.fulfill({ json: { hear: "server", speak: "browser" } }));
  await page.addInitScript(() => {
    const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (c) => ((window as unknown as { mic: MediaStream }).mic = await open(c));
  });
  let sent = "";
  await page.route("**/api/transcribe", (r) => { sent = r.request().headers()["content-type"]; return r.fulfill({ json: { text: "dal do kilo kar do", seconds: 1, costPaise: 5, model: "test-model" } }); });
  await page.goto("/first");
  await tap(page, /Change anything/);
  await page.waitForTimeout(700);
  await tap(page, /Listening/);
  await sees(page, "Order ₹625");
  expect(sent).toContain("multipart/form-data");
  expect(await page.evaluate(() => (window as unknown as { mic: MediaStream }).mic.getTracks().map((t) => t.readyState))).toEqual(["ended"]);
});

test("with no card open, voice starts Your cart", async ({ page }) => {
  await recogniser(page, ["Ek litre doodh, aur bread"]);
  await page.goto("/first");
  await tap(page, "Order ₹455");
  await sees(page, "Dal and paneer are on the way.");
  await tap(page, "Say what you need");
  await sees(page, "Your cart");
  await sees(page, "Order ₹116");
  await tap(page, "Empty cart");
  await expect(page.getByText("Your cart")).toBeHidden();
});

test("the server can't be reached: the words are still read", async ({ page }) => {
  await recogniser(page, ["dal hata do"]);
  await page.route("**/api/interpret", (r) => r.abort());
  await page.goto("/first");
  await tap(page, /Change anything/);
  await sees(page, "Order ₹285");
});

test("the walkthrough note, once", async ({ page }) => {
  await page.goto("/first");
  await tap(page, "Not now");
  await page.goto("/?note=cashews");
  await sees(page, "New for your home");
  await sees(page, "Order ₹1,900");
  await tap(page, "Order ₹1,900");
  await tap(page, "How AI made this order");
  await sees(page, /saved example. It was read earlier/);
  await tap(page, "Close");
  await page.reload();
  await sees(page, "Cashews are on the way.");
});

test("something the store doesn't have is named, and the rest still works", async ({ page }) => {
  const item = { action: "add", productId: null, heard: "hing", amount: 12, unit: null, people: null };
  await typeInstead(page);
  await page.route("**/api/interpret", (r) => r.fulfill({ json: { source: "ai", model: "stand-in", costPaise: 1, changes: [item, { ...item, productId: "milk", heard: "milk", amount: 2, unit: "l" }] } }));
  await page.goto("/first");
  await type(page, "Add a dozen hing and two litres of milk");
  await sees(page, "We don't have hing yet.");
  await sees(page, "Milk, 2 L");
});
test("a number of people sets the paneer, and doesn't add to it", async ({ page }) => {
  await typeInstead(page);
  await page.goto("/first");
  await tap(page, "Order ₹455");
  await sees(page, "on the way");
  await tap(page, "Add Paneer");
  await sees(page, "Order ₹95");
  await type(page, "4 logon ke liye paneer");
  await sees(page, "Paneer, 400 g");
  await sees(page, "Order ₹190");
});
test("the first note says which models read it earlier, and the cost", async ({ page }) => {
  await page.goto("/first");
  await tap(page, "Order ₹455");
  await tap(page, "How AI made this order");
  await sees(page, /Rashi's note was read earlier\. saaras:v4 heard it and sarvam-105b understood it, for ₹\d+\.\d\d\./);
});
