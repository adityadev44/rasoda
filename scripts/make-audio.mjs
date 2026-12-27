/* Makes the fixed replies and notes in public/audio, and the test clips in e2e/audio. Needs a speech key.
   Without one it only updates the list of files, so a real recording dropped into public/audio is used.
   Run: node scripts/make-audio.mjs. Files that exist are kept. Delete one to make it again. */
import "./load.mjs";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
const { pick, speak } = await import("../src/server/providers.ts");
const { SOUNDS } = await import("../src/core/replies.ts");

const CLIPS = { "paneer-hatao": "पनीर हटा दो, दही डाल दो", "dal-khatam": "दाल ख़त्म। पनीर भी, छह लोग हैं।", "doodh-bread": "एक लीटर दूध, और ब्रेड" };
const by = pick().speak[0];
mkdirSync("public/audio", { recursive: true });

/** 16-bit WAV of any rate or channels, as 16 kHz mono. */
function mono16k(wav) {
  let at = 12, rate = 0, channels = 1, data;
  while (at + 8 <= wav.length) {
    const id = wav.toString("latin1", at, at + 4), size = wav.readUInt32LE(at + 4);
    if (id === "fmt ") { channels = wav.readUInt16LE(at + 10); rate = wav.readUInt32LE(at + 12); }
    if (id === "data") { data = wav.subarray(at + 8, at + 8 + size); break; }
    at += 8 + size + (size % 2);
  }
  if (!data || !rate) throw new Error("not a WAV file");
  const n = Math.floor(data.length / 2 / channels), out = Buffer.alloc(44 + 2 * Math.floor((n * 16000) / rate));
  out.write("RIFF"); out.writeUInt32LE(out.length - 8, 4); out.write("WAVEfmt ", 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22);
  out.writeUInt32LE(16000, 24); out.writeUInt32LE(32000, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write("data", 36); out.writeUInt32LE(out.length - 44, 40);
  for (let i = 0; i < (out.length - 44) / 2; i++) out.writeInt16LE(data.readInt16LE(2 * channels * Math.min(n - 1, Math.floor((i * rate) / 16000))), 44 + 2 * i);
  return out;
}

if (by) {
  for (const [name, text] of Object.entries(SOUNDS)) if (!existsSync(`public/audio/${name}.mp3`)) writeFileSync(`public/audio/${name}.mp3`, (await speak(by, text)).audio);
  mkdirSync("e2e/audio", { recursive: true });
  for (const [name, text] of Object.entries(CLIPS)) if (!existsSync(`e2e/audio/${name}.wav`)) writeFileSync(`e2e/audio/${name}.wav`, mono16k((await speak(by, text, "wav")).audio));
} else console.log("No speech key. The browser's Hindi voice says everything that has no file.");

const files = readdirSync("public/audio").filter((f) => f.endsWith(".mp3")).map((f) => f.slice(0, -4)).filter((f) => f in SOUNDS).sort();
writeFileSync("src/live/files.ts", `/* Sounds that exist in public/audio. Written by scripts/make-audio.mjs. */\nexport const FILES: string[] = ${JSON.stringify(files)};\n`);
console.log(`${files.length} sounds in public/audio.`);
