import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { button, hindiVoice, recogniser, sees, spoken, tap } from "./helpers";

/* The live list on Rashi's phone, taking things off it, and the − and + in the store. */

const mic = "बोलिए", again = "कुछ और बोलिए", SENT = "कोकिलाबेन को भेज दिया।";

test("the store button takes away as well as adds", async ({ page }) => {
  await page.goto("/first");
  await tap(page, "One less Paneer");
  await sees(page, "Order ₹360");
  await tap(page, "One more Paneer");
  await tap(page, "One more Paneer");
  await sees(page, "Order ₹550");
  await tap(page, "One less Toor dal");
  await sees(page, "Order ₹380");
  await expect(button(page, "Add Toor dal")).toBeVisible();
  await tap(page, "Add Toor dal");
  await expect(button(page, "One less Toor dal")).toBeVisible();
  for (const width of [320, 375, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => [...document.querySelectorAll('article [role="group"], article button')].every((b) => { const card = b.closest("article")!.getBoundingClientRect(), r = b.getBoundingClientRect(); return r.right <= card.right + 1 && r.left >= card.left - 1; })), `${width} wide`).toBe(true);
  }
});

test("two phones: Rashi sees the list as it is, and takes off what she added by mistake", async ({ browser }) => {
  const code = randomBytes(9).toString("hex"), size = { viewport: { width: 390, height: 844 } };
  const cook = await (await browser.newContext(size)).newPage(), owner = await (await browser.newContext(size)).newPage();
  await recogniser(cook, ["doodh aur shimla mirch khatam", "यार यार शिमला मिर्च गलती से ऐड कर दिया था वो हटा दो", "dahi khatam", "doodh hata do"]);
  await hindiVoice(cook);
  await cook.goto(`/cook?h=${code}`);
  await owner.goto(`/?h=${code}`);
  await tap(cook, mic);
  await sees(cook, SENT);
  await sees(owner, /^Capsicum,/);

  await tap(cook, again);
  await sees(cook, "अभी की लिस्ट");
  await expect(cook.getByRole("region", { name: "अभी की लिस्ट" }).getByText("शिमला मिर्च")).toBeInViewport();
  await sees(cook, "शिमला मिर्च हटा रही हूँ।");
  await sees(cook, SENT);
  await sees(owner, "Rashi took off capsicum.");
  await expect(button(owner, /^Capsicum,/)).toHaveCount(0);

  // What Kokilaben changes shows on Rashi's phone, silently.
  const before = (await spoken(cook)).length;
  await tap(owner, "Add Bread");
  await expect(cook.getByText("ब्रेड")).toBeVisible({ timeout: 6000 });
  expect((await spoken(cook)).length).toBe(before);

  await tap(owner, /^Order ₹/);
  await sees(cook, "आ रहा है।");
  await tap(cook, again);
  await sees(cook, "दही");
  await sees(cook, SENT);
  await tap(cook, again);
  await sees(cook, "ऑर्डर हो चुका है।");
});

test("on /both her next list adds to the one on her screen", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await recogniser(page, ["shimla mirch khatam", "shimla mirch galti se add kar diya tha, woh hata do"]);
  await page.goto("/first/both");
  await tap(page, again);
  await sees(page, "अभी की लिस्ट");
  await expect(button(page, /^Capsicum,/)).toBeVisible({ timeout: 12_000 });
  await expect(button(page, /^Toor dal,/)).toBeVisible();
  await tap(page, again);
  await expect(button(page, "Order ₹455")).toBeVisible({ timeout: 12_000 });
});

test("two phones: a smaller pack of bread, and a dozen eggs", async ({ browser }) => {
  const code = randomBytes(9).toString("hex"), size = { viewport: { width: 390, height: 844 } };
  const cook = await (await browser.newContext(size)).newPage(), owner = await (await browser.newContext(size)).newPage();
  await recogniser(cook, ["bread aur ek darjan ande", "यार ब्रेड का छोटा पैकेट कर दे"]);
  await cook.goto(`/cook?h=${code}`);
  await owner.goto(`/?h=${code}`);
  await tap(cook, mic);
  await sees(cook, SENT);
  await sees(owner, /^Bread, 400 g/);
  await sees(owner, /^Eggs, 12 pieces/);
  await tap(cook, again);
  await sees(cook, "200 g");
  await sees(cook, SENT);
  await sees(owner, /^Bread, 200 g/);
  await expect(owner.getByText(/^Bread, 400 g/)).toHaveCount(0);
  await expect(owner.getByText(/Rashi took off/)).toHaveCount(0);
});
