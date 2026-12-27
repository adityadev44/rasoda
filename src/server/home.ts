/* Carries messages between two phones. They last two weeks, so a phone that was off still gets them, and Rashi's recording an hour. */
import type { ToCook, ToOwner } from "../core/messages";
import { redis } from "./redis";

const KEPT = 14 * 86_400, HOUR = 3600;
// Numbers come from the clock, so they keep rising even if Redis forgets everything.
const PUSH = `local n = math.max(tonumber(redis.call('get', KEYS[1]) or '0') + 1, tonumber(ARGV[1]))
redis.call('set', KEYS[1], string.format('%.0f', n), 'EX', ${KEPT})
redis.call('rpush', KEYS[2], string.format('%.0f', n) .. '|' .. ARGV[2])
redis.call('ltrim', KEYS[2], -50, -1)
redis.call('expire', KEYS[2], ${KEPT})
if ARGV[3] ~= '' then redis.call('set', KEYS[3] .. string.format('%.0f', n), ARGV[3], 'EX', ${HOUR}) end
return string.format('%.0f', n)`;

const keys = (code: string, to: string) => [`home:${code}:${to}:seq`, `home:${code}:${to}:list`, `home:${code}:${to}:audio:`] as const;

export async function send(code: string, to: "owner" | "cook", message: ToOwner | ToCook) {
  const { audio, ...rest } = { audio: null, ...message };
  const got = await redis((r) => r.eval(PUSH, 3, ...keys(code, to), Date.now(), JSON.stringify(rest), audio ?? ""));
  return got && Number(got.value);
}

export async function since(code: string, to: "owner" | "cook", after: number) {
  const [seqKey, listKey, audioKey] = keys(code, to);
  const got = await redis(async (r) => {
    const [seq, all] = await Promise.all([r.get(seqKey), r.lrange(listKey, 0, -1)]);
    const fresh = all.map((line) => ({ seq: Number(line.slice(0, line.indexOf("|"))), message: JSON.parse(line.slice(line.indexOf("|") + 1)) })).filter((m) => m.seq > after);
    const lists = fresh.filter((m) => m.message.type === "list").slice(-5);
    if (lists.length) (await r.mget(lists.map((m) => audioKey + m.seq))).forEach((audio, i) => { lists[i].message.audio = audio; });
    return { messages: fresh, seq: Number(seq ?? 0) };
  });
  return got && got.value;
}
