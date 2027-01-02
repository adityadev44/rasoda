/* Asks the live app whether the things it depends on are working. Exits 1 if not, so a scheduled run fails.
   node scripts/health.mjs [address of /api/shop] */
const url = process.argv[2] || "https://rasoda-olive.vercel.app/api/shop";
const WAIT = 30_000;

/** True if every check passed. Prints what it found. */
async function ask() {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!res.ok) throw new Error(`the app answered with status ${res.status}`);
    const { checks } = await res.json();
    if (!Array.isArray(checks) || !checks.length) throw new Error("the answer has no checks in it");
    for (const c of checks) console.log(`${c.ok === true ? "ok  " : "DOWN"}  ${c.name}  ${c.ms} ms  ${c.detail}`);
    return checks.every((c) => c.ok === true);
  } catch (e) {
    console.log(`DOWN  could not read ${url}: ${e.message}${e.cause?.code ? ` (${e.cause.code})` : ""}`);
    return false;
  }
}

let fine = await ask();
if (!fine) {
  // Once more, so that one slow answer doesn't send an alert.
  console.log(`Trying again in ${WAIT / 1000} seconds.`);
  await new Promise((done) => setTimeout(done, WAIT));
  fine = await ask();
}
console.log(fine ? "Everything checked is working." : "Something is down.");
process.exitCode = fine ? 0 : 1;
