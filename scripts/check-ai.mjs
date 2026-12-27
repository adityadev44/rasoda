/* Calls every AI service that has a key, and says what the browser will do instead for the rest.
   Run: node scripts/check-ai.mjs. It never prints a key. */
import "./load.mjs";
import { existsSync, readFileSync } from "node:fs";
const { hear, pick, speak, understand } = await import("../src/server/providers.ts");
const { match } = await import("../src/core/matcher.ts");
const { applyChanges } = await import("../src/core/cart.ts");
const { spokenList } = await import("../src/core/replies.ts");

const TESTS = [
  { file: "paneer-hatao", say: ["Paneer hata do, dahi daal do", "पनीर हटा दो, दही डाल दो"], from: "owner", cart: [["dal", 1], ["paneer", 3]], want: "dal 1, curd 1" },
  { file: "dal-khatam", say: ["Dal khatam. Paneer bhi, chhe log hain.", "दाल ख़त्म। पनीर भी, छह लोग हैं।"], from: "cook", cart: [], want: "dal 1, paneer 3" },
  { file: "doodh-bread", say: ["Ek litre doodh, aur bread", "एक लीटर दूध, और ब्रेड"], from: "owner", cart: [], want: "milk 1, bread 1" },
];
const lines = (t) => t.cart.map(([productId, packs]) => ({ productId, packs, reason: "" }));
const result = (t, changes) => applyChanges(lines(t), changes, t.from).lines.map((l) => `${l.productId} ${l.packs}`).join(", ");
let failed = 0;
async function step(name, job) {
  const start = Date.now();
  try {
    const { ok, note } = await job();
    if (!ok) failed++;
    console.log(`  ${ok ? "ok  " : "BAD "} ${name}: ${note} (${Date.now() - start} ms)`);
  } catch (e) { failed++; console.log(`  FAIL ${name}: ${e.message}`); }
}

const jobs = pick();
console.log("Hearing:", jobs.hear.map((p) => p.model).join(", then ") || "no key. The browser listens.");
for (const p of jobs.hear) for (const t of TESTS) {
  await step(`${p.model}, "${t.say[0]}"`, async () => {
    const path = `e2e/audio/${t.file}.wav`;
    const clip = existsSync(path) ? readFileSync(path) : jobs.speak[0] ? (await speak(jobs.speak[0], t.say[1], "wav")).audio : null;
    if (!clip) return { ok: false, note: "no test clip" };
    const got = await hear(p, new Blob([clip], { type: "audio/wav" }), clip.length / 32000);
    return { ok: result(t, match(got.text)) === t.want, note: `"${got.text}", ${got.costPaise} paise` };
  });
}
console.log("Understanding:", jobs.understand.map((p) => p.model).join(", then ") || "no key. The keyword matcher reads the words.");
for (const p of jobs.understand) for (const t of TESTS) for (const text of t.say) {
  await step(`${p.model}, "${text}"`, async () => {
    const got = await understand(p, text, lines(t), t.from), cart = result(t, got.changes);
    return { ok: cart === t.want, note: `${cart}, ${got.costPaise} paise` };
  });
}
for (const t of TESTS) for (const text of t.say) await step(`matcher, "${text}"`, async () => ({ ok: result(t, match(text)) === t.want, note: result(t, match(text)) }));
console.log("Speaking:", jobs.speak.map((p) => p.model).join(", then ") || "no key. The browser's Hindi voice speaks.");
for (const p of jobs.speak) await step(p.model, async () => {
  const got = await speak(p, spokenList([{ productId: "dal", packs: 1 }]));
  return { ok: got.audio.length > 1000, note: `${got.audio.length} bytes, ${got.costPaise} paise` };
});
process.exit(failed ? 1 : 0);
