/* Made-up households use the real shop, searching only: nothing is ever added to a cart.
   node scripts/shoppers.mjs [--runs 3] [--voice] [--out report.md]
   --voice says each line aloud with the speech service and listens to it again before shopping. */
await import("./load.mjs");
const fs = await import("node:fs");
const { HOUSEHOLDS: ON_ZEPTO, PUBLIC_HOUSEHOLDS } = await import("../src/sim/households.ts"), { faults } = await import("../src/sim/score.ts");
const { shop, cache } = await import("../src/server/shop.ts"), ai = await import("../src/server/providers.ts");
const store = process.argv.includes("--public") ? "public" : "zepto", HOUSEHOLDS = store === "public" ? PUBLIC_HOUSEHOLDS : ON_ZEPTO;
const arg = (name) => process.argv[process.argv.indexOf(name) + 1];
const runs = process.argv.includes("--runs") ? Number(arg("--runs")) : 1, voice = process.argv.includes("--voice");

async function aloud(text) {
  const out = await ai.firstOf(ai.pick().speak, (p) => ai.speak(p, text, "wav"));
  if (!out) throw new Error("no speech");
  const seconds = Math.max(1, (out.audio.length - 44) / 2 / out.audio.readUInt32LE(24));
  const t = performance.now(), heard = await ai.firstOf(ai.pick().hear, (p) => ai.hear(p, new Blob([out.audio], { type: "audio/wav" }), seconds));
  if (!heard) throw new Error("not heard");
  return { text: heard.text, ms: performance.now() - t, paise: heard.costPaise };
}

// --public uses the shop anyone can open, and asks it live.
// Searches are recorded on this computer and replayed for a day, so a rerun doesn't use up Zepto's limit. --live asks again.
const os = await import("node:os"), saved = `${os.homedir()}/.rasoda/searches.json`;
cache.keepMs = 24 * 3600_000;
if (!process.argv.includes("--live") && fs.existsSync(saved)) for (const [k, v] of JSON.parse(fs.readFileSync(saved, "utf8"))) cache.found.set(k, v);
const rows = [];
for (let run = 1; run <= runs; run++) for (const h of HOUSEHOLDS) for (const turn of h.turns) {
  const row = { run, home: h.name, say: turn.say, lane: turn.lane }, before = cache.asked;
  try {
    const ear = voice ? await aloud(turn.say) : { text: turn.say, ms: 0, paise: 0 };
    const t = performance.now(), got = await shop(ear.text, [], undefined, store);
    Object.assign(row, { heard: ear.text, ms: Math.round(ear.ms + performance.now() - t), paise: ear.paise + (got.cost ?? 0), faults: faults(turn, got) });
  } catch (e) {
    Object.assign(row, { heard: "", ms: 0, paise: 0, faults: [`broke: ${e.message}`] });
  }
  rows.push(row);
  row.replayed = cache.asked === before;
  fs.mkdirSync(`${os.homedir()}/.rasoda`, { recursive: true });
  fs.writeFileSync(saved, JSON.stringify([...cache.found]), { mode: 0o600 });
  // Zepto refuses a client that asks too fast. Not counted in the times.
  if (!row.replayed && store === "zepto") await new Promise((r) => setTimeout(r, 15_000));
  console.log(`${row.faults.length ? "FAIL" : "ok  "} ${run} ${h.name}: ${turn.say} (${row.ms} ms)${row.faults.length ? "\n       " + row.faults.join("; ") + (voice ? ` | heard: ${row.heard}` : "") : ""}`);
}
const pct = (list, q) => (list.length ? list.slice().sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(q * list.length))] : 0);
const table = ["| Flow | Passed | Typical time | Slowest 5% | AI cost a request |", "|---|---|---|---|---|",
  ...[["search", "Plain list"], ["agent", "Dish or chatter"], ["compare", "Compare"], ["change", "Correction"], ["usual", "My usual"]].map(([lane, name]) => {
    const mine = rows.filter((r) => r.lane === lane), ms = mine.filter((r) => !r.replayed && r.ms).map((r) => r.ms);
    return `| ${name} | ${mine.filter((r) => !r.faults.length).length} of ${mine.length} | ${(pct(ms, 0.5) / 1000).toFixed(1)} s | ${(pct(ms, 0.95) / 1000).toFixed(1)} s | ${(mine.reduce((s, r) => s + r.paise, 0) / (mine.length || 1)).toFixed(1)} paise |`;
  })].join("\n");
const total = `${rows.filter((r) => !r.faults.length).length} of ${rows.length} passed${voice ? ", spoken" : ", typed"}`;
console.log(`\n${total}\n${table}`);
if (process.argv.includes("--out")) fs.appendFileSync(arg("--out"), `\n## ${total}\n\n${table}\n\n${rows.filter((r) => r.faults.length).map((r) => `- "${r.say}" (run ${r.run}): ${r.faults.join("; ")}`).join("\n")}\n`);
process.exit(0);
