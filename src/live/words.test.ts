import { expect, it } from "vitest";
import { joinWords } from "./words";

it("joins pieces, and drops what Android repeats", () => {
  expect(joinWords(["paneer hata do ", " dahi daal do"])).toBe("paneer hata do dahi daal do");
  expect(joinWords(["पनीर", "पनीर हटा", "पनीर हटा दो"])).toBe("पनीर हटा दो");
  expect(joinWords(["dal", "dalia"])).toBe("dal dalia");
  expect(joinWords(["", " "])).toBe("");
});
