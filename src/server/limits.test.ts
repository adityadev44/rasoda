import { beforeEach, describe, expect, it, vi } from "vitest";

const from = (address: string) => new Request("http://x", { headers: { "x-forwarded-for": address } });
const tries = async (allow: (r: Request) => Promise<boolean>, address: string, n: number) => { let yes = 0; for (let i = 0; i < n; i++) if (await allow(from(address))) yes++; return yes; };

/** Redis missing, and then Redis that never answers in time. */
describe.each([["missing", undefined], ["down", "redis://127.0.0.1:1"]])("with Redis %s", (_, url) => {
  beforeEach(() => { vi.resetModules(); vi.stubEnv("REDIS_URL", url); vi.stubEnv("DAILY_AI_CAP", "50"); });
  it("allows 20 calls to each visitor, and stops at the day's cap", async () => {
    const { allow } = await import("./limits");
    expect(await tries(allow, "1.1.1.1", 25)).toBe(20);
    expect(await tries(allow, "2.2.2.2", 25)).toBe(20);
    expect(await tries(allow, "3.3.3.3", 25)).toBe(10);
  });
});
