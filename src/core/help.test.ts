import { describe, expect, it } from "vitest";
import { aboutIt, adjust, adjusting, bought, followUp, ideas } from "./help";

describe("ideas when no dish is named", () => {
  it("offers dishes for a meal", () => {
    expect(ideas("suggest a high-protein breakfast", null)?.options[0].say).toBe("I want to make moong dal chilla for 4 people");
    expect(ideas("ingredients for dinner for six people", 6)?.meal).toBe("dinner");
  });
  it("leaves a named dish, an occasion or an item alone", () => {
    for (const said of ["paneer butter masala for dinner", "healthy breakfast for the week for 2 people", "mehmaan aa rahe hain, nashta chahiye", "breakfast", "milk for breakfast"]) expect(ideas(said, null), said).toBeNull();
  });
});

describe("a change to the dish that is there", () => {
  it("reads size and heat, apart or together, in either language", () => {
    for (const [said, people, heat] of [
      ["Ab chhe logon ke liye kar do, aur thoda teekha banana hai", 6, "hot"], ["make it for six and spicier", 6, "hot"], ["make it spicier for 6 people", 6, "hot"],
      ["अब छह लोगों के लिए कर दो, और थोड़ा तीखा बनाना है", 6, "hot"], ["Make it spicier and adjust quantities", null, "hot"], ["thoda teekha banana hai", null, "hot"],
      ["8 log hain aur kam teekha", 8, "mild"], ["for two, not too spicy", 2, "mild"], ["ab do log hain", 2, null], ["do logon ke liye kar do", 2, null],
      ["make it for eight", 8, null], ["for 6 people", 6, null], ["ab 8 log hain", 8, null], ["we are 5 now", 5, null], ["make it 6", 6, null], ["4 ke liye karo", 4, null],
      ["make it spicier", null, "hot"], ["thoda teekha karo", null, "hot"], ["make it less spicy", null, "mild"], ["zyada teekha nahi", null, "mild"], ["sada", null, "mild"],
    ] as const) expect(adjust(said), said).toEqual({ people, heat });
  });
  it("counts on from who is there now", () => {
    expect(adjust("do log aur aa rahe hain")).toMatchObject({ people: null, more: 2 });
    expect(adjust("two more people")).toMatchObject({ people: null, more: 2 });
    expect(adjust("double it")).toMatchObject({ people: null, times: 2 });
    expect(adjust("guests badh gaye, ab 8 log")).toEqual({ people: 8, heat: null });
    expect(adjust("mirchi zyada")).toEqual({ people: null, heat: "hot" });
    expect(adjust("mirchi")).toBeNull();
  });
  it("leaves anything that names a thing alone", () => {
    for (const said of ["rajma chawal for 3", "2", "add 1 litre milk", "eight eggs", "spicy namkeen", "teekha chole for 4", "make the atta 5 kg", "kar do", "make it healthy", "do"]) expect(adjust(said), said).toBeNull();
  });
  it("keeps what was said beside it", () => {
    expect(adjusting("make it for six and add milk")).toEqual({ people: 6, heat: null, rest: "add milk" });
    expect(adjusting("cream hata do aur thoda teekha karo")).toEqual({ people: null, heat: "hot", rest: "cream hata do" });
    expect(adjusting("make it for six but remove cream")).toEqual({ people: 6, heat: null, rest: "remove cream" });
    expect(adjusting("milk and bread")).toBeNull();
  });
  it("knows when the words are about what is there", () => {
    for (const said of ["make it creamier", "isko healthy kar do"]) expect(aboutIt(said), said).toBe(true);
    expect(aboutIt("paneer butter masala banana hai")).toBe(false);
  });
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
