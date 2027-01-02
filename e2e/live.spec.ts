import { randomBytes } from "node:crypto";
import path from "node:path";
import { chromium, expect, test, type Page } from "@playwright/test";
import { button, sees, tap, type, typeInstead } from "./helpers";

/* The live site with the real AI, in a browser whose microphone plays a test clip. Nothing is mocked.
   Run: BASE_URL=$LIVE_URL npx playwright test live. One run is about 9 AI calls, and a visitor gets 20 in 10 minutes. */

const site = process.env.BASE_URL!;
test.skip(!site, "needs BASE_URL and a site with a speech key");

async function open(clip: string, to: string) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", ...(clip ? [`--use-file-for-fake-audio-capture=${path.resolve(`e2e/audio/${clip}.wav`)}%noloop`] : [])],
  });
  const context = await browser.newContext({ baseURL: site, viewport: { width: 390, height: 844 }, permissions: ["microphone"], timezoneId: "Asia/Kolkata" });
  const page = await context.newPage();
  await page.goto(to);
  return { browser, page };
}
/** When the recording left the phone, which is 2 seconds after the last word. */
const stopped = (page: Page) => page.waitForRequest("**/api/transcribe", { timeout: 30_000 }).then(() => Date.now());

test("she says it, the real AI changes the cart, and ₹215 is ordered", async () => {
  const { browser, page } = await open("paneer-hatao", "/first");
  try {
    expect(await page.evaluate(() => fetch("/api/voice").then((r) => r.json()))).toEqual({ hear: "server", speak: "server" });
    const stop = stopped(page);
    await tap(page, /Change anything/);
    const from = await stop;
    await page.getByText("You said").first().waitFor();
    const words = Date.now() - from;
    await button(page, "Order ₹215").waitFor();
    console.log(`owner: words ${words} ms, cart ${Date.now() - from} ms`);
    await tap(page, "Order ₹215");
    await sees(page, /Paneer nahi/);
    await tap(page, "How AI made this order");
    await expect(page.getByText(/keyword matcher/)).toHaveCount(0);
  } finally { await browser.close(); }
});

test("Rashi says it, a second phone shows the card, and she gets the answer", async () => {
  const code = randomBytes(9).toString("hex");
  const cook = await open("dal-khatam", `/cook?h=${code}`), owner = await open("", `/?h=${code}`);
  try {
    await tap(owner.page, "Not now");
    const stop = stopped(cook.page), voice = cook.page.waitForResponse("**/api/speak", { timeout: 40_000 }).catch(() => null);
    await tap(cook.page, "बोलिए");
    const from = await stop;
    await button(cook.page, "गलत है").waitFor({ timeout: 15_000 });
    await sees(cook.page, "तूर दाल एक किलो, पनीर छह सौ ग्राम।");
    const heard = Date.now() - from;
    expect((await voice)?.headers()["content-type"]).toContain("audio");
    await sees(cook.page, "कोकिलाबेन को भेज दिया।");
    const sent = Date.now();
    await button(owner.page, "Order ₹455").waitFor({ timeout: 10_000 });
    const card = Date.now() - sent;
    expect(card).toBeLessThan(5000);
    await tap(owner.page, "Order ₹455");
    const ordered = Date.now();
    await sees(cook.page, "आ रहा है।");
    console.log(`cook: pictures ${heard} ms, card on the other phone ${card} ms, answer ${Date.now() - ordered} ms`);
  } finally { await cook.browser.close(); await owner.browser.close(); }
});

/* Typed, so the words are exact. The real AI reads them. */
const real = async (page: Page, words: string) => {
  const answer = page.waitForResponse("**/api/interpret", { timeout: 40_000 });
  await type(page, words);
  expect((await (await answer).json()).source).toBe("ai");
};
test("hing and milk adds only milk", async ({ page }) => {
  await typeInstead(page);
  await page.goto("/first");
  await real(page, "Hing bhi daal do, aur do litre doodh");
  await sees(page, "We don't have hing yet.");
  await sees(page, "Milk, 2 L");
  // The first card is ₹455, and two litres of milk are ₹132. Nothing else came in.
  await sees(page, "Order ₹587");
});
for (const [words, item] of [["Hing khatam ho gaye", "hing"], ["Add a dozen hing please", "hing"]])
  test(`"${words}" says it isn't sold`, async ({ page }) => {
    await typeInstead(page);
    await page.goto("/first");
    await real(page, words);
    await sees(page, `We don't have ${item} yet.`);
    await sees(page, "Order ₹455");
  });
test("four people make 200 g of paneer 400 g", async ({ page }) => {
  await typeInstead(page);
  await page.goto("/first");
  await tap(page, "Order ₹455");
  await sees(page, "on the way");
  await tap(page, "Add Paneer");
  await sees(page, "Order ₹95");
  await real(page, "4 logon ke liye paneer");
  await sees(page, "Paneer, 400 g");
  await sees(page, "Order ₹190");
});
