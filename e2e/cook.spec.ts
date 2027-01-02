import { randomBytes } from "node:crypto";
import { expect, test, type Browser } from "@playwright/test";
import { button, hindiVoice, recogniser, sees, spoken, tap } from "./helpers";

/* Rashi's phone, and two phones sharing one home through the real server. */

const mic = "बोलिए", again = "कुछ और बोलिए";
/** Two separate browsers with the same code. */
async function home(browser: Browser, words: string[]) {
  const code = randomBytes(9).toString("hex");
  const cook = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(), owner = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await recogniser(cook, words);
  await hindiVoice(cook);
  await cook.goto(`/cook?h=${code}`);
  await owner.goto(`/?h=${code}`);
  return { cook, owner, code };
}

test("she talks, sees pictures, hears the list, and can say it was wrong", async ({ page }) => {
  await recogniser(page, ["aloo khatam", "Dal khatam. Paneer bhi, chhe log hain.", "dal, paneer, dahi, aloo khatam"]);
  await hindiVoice(page);
  await page.goto("/cook");
  await tap(page, mic);
  await sees(page, "सुन रही हूँ");
  await tap(page, "गलत है");
  await sees(page, "सुन रही हूँ");
  await sees(page, "तूर दाल एक किलो, पनीर छह सौ ग्राम।");
  await sees(page, "600 g");
  await sees(page, "कोकिलाबेन को भेज दिया।");
  expect((await spoken(page)).slice(-2)).toEqual(["तूर दाल एक किलो, पनीर छह सौ ग्राम।", "sent"]);
  await tap(page, again);
  await expect(page.getByText(/^(तूर दाल|पनीर|दही|आलू)$/)).toHaveCount(4, { timeout: 10_000 });
  await expect(button(page, "गलत है")).toBeInViewport({ ratio: 1 });
  await expect(page.getByText("कोकिलाबेन को भेज दिया।")).toBeVisible({ timeout: 10_000 });
  await page.reload();
  await sees(page, "कोकिलाबेन को भेज दिया।");
});

test("nothing heard, or no microphone, says so", async ({ page }) => {
  await recogniser(page, ["accha theek hai"]);
  await page.goto("/cook");
  await tap(page, mic);
  await sees(page, "फिर से बोलिए");
});
test("a refused microphone asks her to turn it on", async ({ page }) => {
  await recogniser(page, [], "not-allowed");
  await page.goto("/cook");
  await tap(page, mic);
  await sees(page, "माइक चालू कीजिए");
});
test("a list that can't be sent is never shown as sent", async ({ page }) => {
  await recogniser(page, ["dal khatam"]);
  await page.route("**/api/home/**", (r) => r.abort());
  await page.goto("/cook");
  await tap(page, mic);
  await sees(page, "फिर से बोलिए");
  await expect(page.getByText("कोकिलाबेन को भेज दिया।")).toHaveCount(0);
});

test("two phones: a list, an item dropped, the order, and Undo", async ({ browser }) => {
  const { cook, owner } = await home(browser, ["dal aur paneer khatam", "aloo khatam"]);
  await tap(owner, "Not now");
  await tap(cook, mic);
  await sees(cook, "कोकिलाबेन को भेज दिया।");
  const sent = Date.now();
  await sees(owner, /^Order ₹/);
  expect(Date.now() - sent).toBeLessThan(5000);
  await tap(owner, /^Paneer,/);
  await tap(owner, "Remove");
  await tap(owner, "Order ₹170");
  await sees(cook, "आ रहा है।");
  await sees(cook, "8 मिनट में। पनीर नहीं।");
  await expect.poll(async () => (await spoken(cook)).slice(-2)).toEqual(["coming", "gone-paneer"]);
  await tap(owner, "Yes, send it");
  await tap(owner, "See next week");
  await tap(owner, "Undo");
  await sees(cook, "दाल अब नहीं आ रही।");
  await tap(cook, again);
  await sees(owner, /Potatoes/);
  await tap(owner, "Not now");
  await sees(cook, "अभी नहीं। कोकिलाबेन बाद में देखेंगी।");
});

test("two phones: a rule sends her next list without asking", async ({ browser }) => {
  const { cook, owner } = await home(browser, ["dal khatam"]);
  await tap(owner, "Order ₹455");
  await tap(owner, "Yes, send it");
  // The rule allows one order in 7 days, so this week's has to be out of the way first.
  await tap(owner, "See next week");
  await tap(owner, "Undo");
  await sees(cook, "दाल अब नहीं आ रही।");
  await tap(cook, again);
  await sees(cook, "कोकिलाबेन को भेज दिया।");
  await sees(cook, "आ रहा है।");
  await sees(owner, /Dal is on its way/);
});

test("not seen after 5 minutes", async ({ page }) => {
  await page.clock.install();
  await recogniser(page, ["dal khatam"]);
  await page.goto("/cook");
  await tap(page, mic);
  await page.clock.runFor(12_000);
  await sees(page, "कोकिलाबेन को भेज दिया।");
  await page.clock.fastForward(5 * 60_000);
  await sees(page, "कोकिलाबेन ने अभी देखा नहीं है।");
});

test("both on one screen, with no link to the server", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.route("**/api/home/**", (r) => r.abort());
  await recogniser(page, ["doodh khatam"]);
  await page.goto("/first/both");
  await sees(page, "कोकिलाबेन को भेज दिया।");
  await tap(page, "Order ₹455");
  await expect(page.getByText("आ रहा है।")).toBeVisible({ timeout: 1500 });
  await tap(page, again);
  await sees(page, /Milk/);
  await sees(page, "Order ₹66");
});

test("a link that can't work says so, and never says sent", async ({ page }) => {
  for (const bad of ["abc", "this-code-is-much-too-long-to-work", "no spaces allowed"]) {
    await page.goto(`/cook?h=${encodeURIComponent(bad)}`);
    await sees(page, "यह लिंक अब नहीं चलता");
    await page.goto(`/?h=${encodeURIComponent(bad)}`);
    await sees(page, "This link doesn't work");
  }
});
test("two phones: three lists in a row all arrive, through a lost network and a refresh", async ({ browser }) => {
  const { cook, owner } = await home(browser, ["dahi khatam", "aloo khatam", "doodh khatam"]);
  await tap(cook, mic);
  await sees(cook, "कोकिलाबेन को भेज दिया।");
  await sees(owner, "Order ₹45");
  await owner.context().setOffline(true);
  await tap(cook, again);
  await sees(cook, "आलू एक किलो।");
  await sees(cook, "कोकिलाबेन को भेज दिया।");
  await tap(cook, again);
  await sees(cook, "दूध एक लीटर।");
  await sees(cook, "कोकिलाबेन को भेज दिया।");
  await owner.context().setOffline(false);
  await expect(button(owner, "Order ₹145")).toBeVisible({ timeout: 25_000 });
  await owner.reload();
  await sees(owner, "Order ₹145");
  await owner.waitForTimeout(3000);
  await sees(owner, "Order ₹145");
  await tap(owner, "Order ₹145");
  await sees(cook, "आ रहा है।");
});
test("she hears what the store doesn't have", async ({ page }) => {
  await recogniser(page, ["hing khatam", "hing khatam aur doodh khatam"]);
  await hindiVoice(page);
  await page.goto("/cook");
  await tap(page, mic);
  await sees(page, "hing दुकान में नहीं है।");
  await expect.poll(async () => (await spoken(page)).at(-1)).toBe("hing दुकान में नहीं है।");
  await tap(page, mic);
  await sees(page, "दूध एक लीटर।");
  await sees(page, "hing दुकान में नहीं है।");
});
test("a taste with no dish gets asked for the dish, and then it works", async ({ page }) => {
  await recogniser(page, ["तीखा बनाना है", "doodh khatam"]);
  await hindiVoice(page);
  await page.goto("/cook");
  await tap(page, mic);
  await sees(page, "कौन सी डिश? नाम बोलिए।");
  await expect.poll(async () => (await spoken(page)).at(-1)).toBe("कौन सी डिश? नाम बोलिए।");
  await tap(page, mic);
  await sees(page, "दूध एक लीटर।");
});
