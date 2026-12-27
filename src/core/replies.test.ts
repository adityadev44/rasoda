import { expect, test } from "vitest";
import { P } from "./catalogue";
import { spokenList, spokenReply } from "./replies";

test("the list and replies match the PRD", () => {
  expect(spokenList([{ productId: "dal", packs: 1 }, { productId: "paneer", packs: 3 }])).toBe("तूर दाल एक किलो, पनीर छह सौ ग्राम।");
  expect(spokenList([{ productId: "cashew", packs: 3 }, { productId: "tea", packs: 1 }])).toBe("काजू डेढ़ किलो, चाय 250 ग्राम।");
  expect(spokenReply("coming", ["paneer"])).toBe("आ रहा है, आठ मिनट में। पनीर नहीं।");
  expect(spokenReply("later", ["paneer"])).toBe("अभी नहीं। कोकिलाबेन बाद में देखेंगी।");
});
test("every amount can be said", () => {
  for (const productId of Object.keys(P)) for (let packs = 1; packs <= 10; packs++) expect(spokenList([{ productId, packs }])).not.toMatch(/undefined|NaN/);
});
