import { expect, test } from "@playwright/test";
import { sees } from "./helpers";

test("the main link opens the real shop, and the first version has its own address", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/shop$/);
  await sees(page, "on Indian Grocery Store, Canada");
  await page.goto("/both");
  await expect(page).toHaveURL(/\/shop\/both$/);
  await page.goto("/first");
  await expect(page.getByText("on Indian Grocery Store, Canada")).toHaveCount(0);
});
