/* Scores real people's recordings with the real AI. The steps are in docs/VOICES.md. About 1.50 rupees for all 30.
   Run: node scripts/score-voices.mjs [folder]. Files are named by line number, like 07.m4a or 07-anita.m4a. */
import "./load.mjs";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { VOICES } from "./voices.mjs";
const { hear, pick } = await import("../src/server/providers.ts");
const { interpret } = await import("../src/server/interpret.ts");
const { applyChanges } = await import("../src/core/cart.ts");

const folder = process.argv[2] ?? "voices", job = pick().hear[0];
const TYPES = { ".m4a": "audio/mp4", ".mp4": "audio/mp4", ".wav": "audio/wav", ".mp3": "audio/mpeg", ".webm": "audio/webm" };
const files = existsSync(folder) ? readdirSync(folder).filter((f) => /^\d+/.test(f) && TYPES[extname(f).toLowerCase()] && VOICES[parseInt(f) - 1]).sort() : [];
if (!job || !pick().understand[0]) { console.log("Needs SARVAM_API_KEY in .env.local."); process.exit(1); }
if (!files.length) { console.log(`No recordings in "${folder}". See docs/VOICES.md.`); process.exit(1); }

const text = (lines) => lines.map((l) => `${l.productId} ${l.packs}`).sort().join(", ");
const rows = [];
async function score(file) {
  const v = VOICES[parseInt(file) - 1], sound = readFileSync(join(folder, file));
  const start = v.cart.map(([productId, packs]) => ({ productId, packs, reason: "" })), before = text(start), want = v.want === "asks" ? before : v.want.split(", ").sort().join(", ");
  let heard = "", now = before, failed = "";
  try {
    heard = (await hear(job, new Blob([sound], { type: TYPES[extname(file).toLowerCase()] }), 5)).text;
    if (heard.trim()) now = text(applyChanges(start, (await interpret(heard, start, v.from, async () => true)).changes, v.from).lines);
  } catch (e) { failed = e.message; }
  // The bad kind of miss is a wrong cart. Nothing changing means the app asks again.
  const is = failed ? "failed" : now === want ? "right" : now === before ? "asks again" : "WRONG CART";
  rows.push({ file, is, line: `${is.padEnd(10)} ${file}: heard "${heard}", cart: ${now || "empty"}${is === "right" ? "" : `, wanted ${want || "empty"}`}${failed}` });
}
// Three at a time, with a pause, to stay under the speech service's limit of about 60 calls a minute.
const queue = [...files];
await Promise.all([0, 1, 2].map(async () => { for (let f; (f = queue.shift()); ) { await score(f); await new Promise((r) => setTimeout(r, 4500)); } }));
rows.sort((a, b) => a.file.localeCompare(b.file)).forEach((r) => console.log(r.line));
const count = (is) => rows.filter((r) => r.is === is).length, right = count("right"), wrong = count("WRONG CART"), lines = new Set(files.map((f) => parseInt(f))).size;
console.log(`\n${right} of ${rows.length} right. ${count("asks again")} asked again. ${wrong} gave a wrong cart. ${count("failed")} didn't run.`);
console.log(lines < VOICES.length ? `Only ${lines} of the 30 lines were recorded, so this isn't the full test yet.` : right >= rows.length * 0.9 && !wrong ? "PASS: 27 in 30 or better, and no wrong cart." : "NOT YET: it needs 27 in 30, and no wrong cart.");
