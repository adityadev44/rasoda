import { afterEach, describe, expect, test, vi } from "vitest";
import { P, bigOf } from "../core/catalogue";
import { CallError, PROMPT, RECIPE_PROMPT, firstOf, fromAI, hear, pick, understand, voice, type Provider } from "./providers";

const S = { SARVAM_API_KEY: "s" }, C = { ANTHROPIC_API_KEY: "c" }, O = { OPENAI_API_KEY: "o" };
const names = (list: Provider[]) => list.map((p) => p.model).join(" ");

test.each([
  ["none", {}, "", "", "", "browser", "browser"],
  ["blank", { SARVAM_API_KEY: " " }, "", "", "", "browser", "browser"],
  ["sarvam", S, "saaras:v4", "sarvam-105b", "bulbul:v4-flash", "server", "server"],
  ["claude", C, "", "claude-haiku-5-5", "", "browser", "browser"],
  ["openai", O, "gpt-transcribe", "gpt-6-luna", "", "server", "browser"],
  ["sarvam, claude", { ...S, ...C }, "saaras:v4", "sarvam-105b claude-haiku-5-5", "bulbul:v4-flash", "server", "server"],
  ["sarvam, openai", { ...S, ...O }, "saaras:v4 gpt-transcribe", "sarvam-105b gpt-6-luna", "bulbul:v4-flash", "server", "server"],
  ["claude, openai", { ...C, ...O }, "gpt-transcribe", "claude-haiku-5-5 gpt-6-luna", "", "server", "browser"],
  ["all", { ...S, ...C, ...O }, "saaras:v4 gpt-transcribe", "sarvam-105b claude-haiku-5-5 gpt-6-luna", "bulbul:v4-flash", "server", "server"],
])("keys: %s", (_, env, hearing, understanding, speaking, h, s) => {
  const p = pick(env as Record<string, string>);
  expect([names(p.hear), names(p.understand), names(p.speak)]).toEqual([hearing, understanding, speaking]);
  expect(voice(env as Record<string, string>)).toEqual({ hear: h, speak: s });
});

test("toor dal goes by its full name in a recipe, so the AI can't slip from toor to tomato", () => {
  expect(RECIPE_PROMPT).toContain("\ntoordal: ");
  expect(RECIPE_PROMPT).not.toContain("\ndal: ");
  const items = ["toordal", "tomato"].map((productId) => ({ productId, amount: 50, unit: "g" as const, main: true }));
  expect(fromAI({ dishes: [{ name: "sambar", count: 4, of: "people", lacks: null, items }] }).dishes[0].items.map((i) => i.productId)).toEqual(["dal", "tomato"]);
});
test("the prompt has every product and no price or stock", () => {
  Object.keys(P).filter((id) => bigOf(id) === id).forEach((id) => expect(PROMPT).toContain(`${id}: `));
  expect(PROMPT).not.toContain("milksmall"); // Code picks the size.
  expect(PROMPT).not.toMatch(/₹|rupee|price|stock/i);
  Object.values(P).forEach((p) => expect(PROMPT).not.toMatch(new RegExp(`\\b${p.pr}\\b`)));
});

describe("falling back", () => {
  const list = pick({ ...S, ...C }).understand;
  test("one retry, then the next", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const tried: string[] = [];
    const got = await firstOf(list, async (p) => { tried.push(p.service); if (p.service === "sarvam") throw new CallError("status 503", true); return "ok"; });
    expect([got, tried]).toEqual(["ok", ["sarvam", "sarvam", "claude"]]);
  });
  test("a wrong key is not retried, and none left gives null", async () => {
    const tried: string[] = [];
    expect(await firstOf(list, async (p) => { tried.push(p.service); throw new CallError("status 403", false); })).toBe(null);
    expect(tried).toEqual(["sarvam", "claude"]);
  });
});

describe("the calls", () => {
  afterEach(() => vi.unstubAllGlobals());
  const changes = [{ action: "add", productId: "curd", heard: "dahi", amount: null, unit: null, people: null }];
  const text = JSON.stringify({ changes });
  test.each([
    ["sarvam", S, { choices: [{ message: { content: text } }], usage: { prompt_tokens: 1800, completion_tokens: 200 } }, 2.3],
    ["claude", C, { content: [{ type: "text", text }], usage: { input_tokens: 1800, output_tokens: 200 } }, 2.6],
    ["openai", O, { output: [{ type: "reasoning" }, { type: "message", content: [{ type: "output_text", text }] }], usage: { input_tokens: 1800, output_tokens: 200 } }, 2.6],
  ])("%s understands", async (_, env, answer, cost) => {
    const go = vi.fn(async (_url: string, _init: RequestInit) => Response.json(answer));
    vi.stubGlobal("fetch", go);
    const got = await understand(pick(env as Record<string, string>).understand[0], "dahi daal do", [{ productId: "dal", packs: 1 }], "owner");
    expect(got.changes).toEqual(changes);
    expect(got.costPaise).toBeCloseTo(cost, 2);
    expect(String(go.mock.calls[0][1].body)).toContain("dahi daal do");
  });
  test("hearing sends a plain audio type", async () => {
    let sent: FormData | undefined;
    vi.stubGlobal("fetch", async (_: string, init: RequestInit) => { sent = init.body as FormData; return Response.json({ transcript: " दही " }); });
    expect(await hear(pick(S).hear[0], new Blob(["x"], { type: "audio/webm;codecs=opus" }), 6)).toEqual({ text: "दही", costPaise: 4.9 });
    expect((sent!.get("file") as File).type).toBe("audio/webm");
    expect(JSON.parse(String(sent!.get("keyterms"))).length).toBeLessThanOrEqual(50);
  });
});
