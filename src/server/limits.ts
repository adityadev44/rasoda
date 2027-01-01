/* 20 AI calls for each visitor in 10 minutes, and a cap for the day. Counted in Redis, or in memory without it. */
import { createHash } from "node:crypto";
import { redis } from "./redis";

const EACH = 20, WINDOW = 600;
const memory = new Map<string, { n: number; until: number }>();

function count(key: string, seconds: number) {
  const now = Date.now(), old = memory.get(key);
  if (memory.size > 5000) for (const [k, v] of memory) if (v.until < now) memory.delete(k);
  const next = old && old.until > now ? { ...old, n: old.n + 1 } : { n: 1, until: now + seconds * 1000 };
  memory.set(key, next);
  return next.n;
}

/** A salted code, so an address can't be read back. */
function visitor(req: Request) {
  const address = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  return createHash("sha256").update((process.env.RATE_LIMIT_SALT || "rasoda") + address).digest("hex").slice(0, 24);
}

/** Counts one paid call. True if it may go ahead. */
export async function allow(req: Request, each = EACH, what = "limit") {
  const now = Date.now();
  const cap = Number(process.env.DAILY_AI_CAP) || 600;
  const mine = `${what}:${visitor(req)}:${Math.floor(now / (WINDOW * 1000))}`, day = `${what}:day:${new Date(now).toISOString().slice(0, 10)}`;
  const got = await redis(async (r) => {
    const n = await r.incr(mine);
    if (n === 1) await r.expire(mine, WINDOW);
    if (n > each) return false; // One visitor over the limit doesn't use up the day for everyone.
    const all = await r.incr(day);
    if (all === 1) await r.expire(day, 90_000);
    return all <= cap;
  });
  return got ? got.value : count(mine, WINDOW) <= each && count(day, 90_000) <= cap;
}
