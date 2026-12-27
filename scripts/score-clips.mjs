/* Plays the 12 test clips to the real AI and counts how many give the right cart. About 40 paise.
   Run: node scripts/score-clips.mjs. Needs a speech key, and the clips from make-audio.mjs. */
import "./load.mjs";
import { readFileSync } from "node:fs";
import { CLIPS } from "./clips.mjs";
const { hear, pick, understand } = await import("../src/server/providers.ts");
const { applyChanges } = await import("../src/core/cart.ts");
const { match } = await import("../src/core/matcher.ts");

const jobs = pick(), score = { ai: 0, matcher: 0 };
if (!jobs.hear[0] || !jobs.understand[0]) { console.log("Needs a speech key and a text key."); process.exit(1); }
for (const c of CLIPS) {
  const clip = readFileSync(`e2e/audio/${c.file}.wav`), lines = c.cart.map(([productId, packs]) => ({ productId, packs, reason: "" }));
  const cart = (changes) => applyChanges(lines, changes, c.from).lines.map((l) => `${l.productId} ${l.packs}`).join(", ");
  const same = (got) => got.split(", ").sort().join() === c.want.split(", ").sort().join();
  const { text } = await hear(jobs.hear[0], new Blob([clip], { type: "audio/wav" }), clip.length / 32000);
  const ai = cart((await understand(jobs.understand[0], text, lines, c.from)).changes), own = cart(match(text));
  score.ai += same(ai); score.matcher += same(own);
  console.log(`${same(ai) ? "ok " : "BAD"} ${c.file}: heard "${text}", AI: ${ai}${same(ai) ? "" : ` (wanted ${c.want})`}${same(own) ? "" : `, matcher: ${own || "nothing"}`}`);
}
console.log(`AI ${score.ai} of ${CLIPS.length}. Keyword matcher on the same words ${score.matcher} of ${CLIPS.length}.`);
