/* Redis is a helper, never a need. If it is missing, slow or down, callers get null and carry on. */
import Redis from "ioredis";

let client: Redis | undefined, downUntil = 0;

function connect() {
  if (client) return client;
  client = new Redis(process.env.REDIS_URL!, {
    connectTimeout: 4000, commandTimeout: 4000, maxRetriesPerRequest: 0, enableOfflineQueue: true, lazyConnect: true,
    retryStrategy: () => null,
  });
  client.on("error", () => {}); // The caller already falls back.
  return client;
}

export async function redis<T>(job: (r: Redis) => Promise<T>): Promise<{ value: T } | null> {
  if (!process.env.REDIS_URL || Date.now() < downUntil) return null;
  try {
    const r = connect();
    if (r.status === "wait" || r.status === "end") await r.connect();
    return { value: await job(r) };
  } catch {
    console.warn("redis: no answer");
    downUntil = Date.now() + 10_000;
    client?.disconnect();
    client = undefined;
    return null;
  }
}

/** Opens the connection early, so the first order doesn't wait for it. */
export const warm = () => redis((r) => r.ping());
