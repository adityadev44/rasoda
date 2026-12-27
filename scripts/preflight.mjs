#!/usr/bin/env node
// Checks what the overnight build has to work with. Prints names and results only, never a key.
// FIX stops the build from starting. LATER does not.
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

let bad = 0;
const line = (ok, name, fix = "") => {
  if (!ok) bad++;
  console.log(`${ok ? "OK   " : "FIX  "} ${name}${ok || !fix ? "" : `\n       ${fix}`}`);
};
const later = (ok, name, note = "") => console.log(`${ok ? "OK   " : "LATER"} ${name}${ok || !note ? "" : `\n       ${note}`}`);
const run = (cmd, args) => {
  try { return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 }).trim(); } catch { return null; }
};

if (existsSync(".env.local")) {
  for (const row of readFileSync(".env.local", "utf8").split("\n")) {
    const m = row.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const [major, minor] = process.versions.node.split(".").map(Number);
line(major > 20 || (major === 20 && minor >= 9), `Node ${process.versions.node}`, "Install Node 22.");
line(existsSync("node_modules/next"), "Packages installed", "Run: npm ci");
line(!!run("git", ["rev-parse", "HEAD"]), "Git has a first commit", "Run the setup prompt in START-HERE.md");
line(!run("git", ["ls-files", ".env.local"]), ".env.local is not in git", "Run: git rm --cached .env.local");
line(!!run("claude", ["--version"]) || !!run("codex", ["--version"]), "Claude Code or Codex is installed");
later(!!run("codex", ["--version"]) && run("codex", ["login", "status"]) !== null, "Codex is installed and signed in", "Without it, nothing takes over at Claude's limit. Run: codex login");
later(!!run("git", ["remote", "get-url", "origin"]) && run("git", ["push", "--dry-run", "origin", "HEAD"]) !== null, "GitHub is connected and pushes without a password", "Run: gh auth login, then gh auth setup-git");

const has = (k) => !!process.env[k];
const hear = has("SARVAM_API_KEY") ? "Sarvam" : has("OPENAI_API_KEY") ? "OpenAI" : "the browser";
const think = has("SARVAM_API_KEY") ? "Sarvam" : has("ANTHROPIC_API_KEY") ? "Claude" : has("OPENAI_API_KEY") ? "OpenAI" : "the keyword matcher, not AI";
later(true, `Hearing: ${hear}. Understanding: ${think}.`);
later(has("SARVAM_API_KEY"), "Sarvam key", "The app works without it. Adding it later switches the voice to Sarvam.");

const redis = process.env.REDIS_URL;
if (redis) {
  try {
    const { default: Redis } = await import("ioredis");
    const r = new Redis(redis, { lazyConnect: true, connectTimeout: 8000, maxRetriesPerRequest: 1, retryStrategy: () => null });
    r.on("error", () => {});
    await r.connect();
    later((await r.ping()) === "PONG", "Redis answered");
    r.disconnect();
  } catch { later(false, "Redis can be reached", "Use Railway's public address. A .railway.internal address does not work from Vercel."); }
} else later(false, "Redis", "Needed only to link two separate phones.");

const live = process.env.LIVE_URL;
if (live) {
  try {
    const r = await fetch(live, { signal: AbortSignal.timeout(20_000) });
    later(r.ok && (await r.text()).includes("Rasoda"), `Live site opens for anyone (${r.status})`, "Turn off Vercel Authentication under Deployment Protection for this project.");
  } catch (e) { later(false, "Live site can be reached", String(e.message)); }
} else later(false, "Live site", "Connect the GitHub repo to Vercel and put the address in .env.local as LIVE_URL.");

console.log(bad ? `\n${bad} to fix before starting.` : "\nReady. Run: ./scripts/start-overnight.sh");
process.exit(bad ? 1 : 0);
