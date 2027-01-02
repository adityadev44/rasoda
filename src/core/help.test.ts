import { describe, expect, it } from "vitest";
import { bought, followUp, ideas, spice } from "./help";

describe("ideas when no dish is named", () => {
  it("offers dishes for a meal", () => {
    expect(ideas("suggest a high-protein breakfast", null)?.options[0].say).toBe("I want to make moong dal chilla for 4 people");
    expect(ideas("ingredients for dinner for six people", 6)?.meal).toBe("dinner");
  });
  it("leaves a named dish, an occasion or an item alone", () => {
    for (const said of ["paneer butter masala for dinner", "healthy breakfast for the week for 2 people", "mehmaan aa rahe hain, nashta chahiye", "breakfast", "milk for breakfast"]) expect(ideas(said, null), said).toBeNull();
  });
});

it("reads hotter and milder, and nothing longer", () => {
  expect(spice("make it spicier")).toBe("hot");
  expect(spice("thoda teekha karo")).toBe("hot");
  expect(spice("make it less spicy")).toBe("mild");
  expect(spice("sada")).toBe("mild");
  expect(spice("teekha banana hai")).toBeNull();
  expect(spice("spicy namkeen")).toBeNull();
});

it("asks how many first, then how hot", () => {
  const plan = { dish: "chole", people: 4, items: [{ name: "green chilli", product: {} }] };
  expect(followUp("chole banana hai", plan, false)?.question).toContain("For how many");
  expect(followUp("chole for 4", plan, true)?.question).toBe("Teekha or sada?");
  expect(followUp("teekha chole for 4", plan, true)).toBeUndefined();
  expect(followUp("milk", { items: [] }, false)).toBeUndefined();
});

it("knows the household's brands", () => {
  expect(bought("paneer", { brand: "Nanak", name: "Nanak Paneer" })).toBe(true);
  expect(bought("milk", { brand: "Nanak", name: "Nanak Milk" })).toBe(false);
});
