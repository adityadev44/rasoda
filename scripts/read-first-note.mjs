/* Plays Rashi's first note to the real AI once, and saves what came back in src/core/first-note.ts.
   Run on a Mac: node scripts/read-first-note.mjs. Needs a speech key and a text key. About 4 paise. */
import "./load.mjs";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const { hear, pick, understand } = await import("../src/server/providers.ts");

const file = "public/audio/note-first.mp3", jobs = pick(), ear = jobs.hear[0], mind = jobs.understand[0];
if (!ear || !mind) { console.log("Needs a speech key and a text key."); process.exit(1); }
const seconds = Number(/estimated duration: ([\d.]+)/.exec(execFileSync("afinfo", [file], { encoding: "utf8" }))[1]);
const heard = await hear(ear, new Blob([readFileSync(file)], { type: "audio/mpeg" }), seconds);
const got = await understand(mind, heard.text, [], "cook");
const note = { text: heard.text, changes: got.changes, heardBy: ear.model, model: got.model, costPaise: +(heard.costPaise + got.costPaise).toFixed(2), readOn: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) };
writeFileSync("src/core/first-note.ts", `/* What the real AI made of Rashi's first note. Written by scripts/read-first-note.mjs. Don't edit it by hand. */\nimport type { Change } from "./changes";\n\nexport const FIRST_NOTE: { text: string; changes: Change[]; heardBy: string; model: string; costPaise: number; readOn: string } = ${JSON.stringify(note, null, 2)};\n`);
console.log(JSON.stringify({ ...note, seconds, hearing: heard.costPaise, understanding: got.costPaise }, null, 1));
