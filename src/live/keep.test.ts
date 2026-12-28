import { beforeEach, expect, test, vi } from "vitest";
import { fresh, load, save, type Home } from "../core/home";
import { keeper } from "./keep";

/* Two pages, one server, and every order in which answers can get lost. */
let disk: Record<string, string>, server: { state: Record<string, unknown>; rev: number; by: string } | null, lose: boolean;
beforeEach(() => {
  vi.useFakeTimers();
  disk = {}; server = null; lose = false;
  vi.stubGlobal("localStorage", { getItem: (k: string) => disk[k] ?? null, setItem: (k: string, v: string) => { disk[k] = v; } });
  vi.stubGlobal("fetch", async (_: string, o: { method: string; body?: string }) => {
    const answer = (status: number, body: unknown) => { if (lose) throw new Error("no network"); return { status, json: async () => body }; };
    if (o.method === "GET") return answer(200, { ...server, left: {} });
    const { state, rev, by } = JSON.parse(o.body!);
    if (rev !== (server?.rev ?? 0)) return answer(409, server);
    server = { state: JSON.parse(state), rev: rev + 1, by };
    return answer(200, { rev: server.rev });
  });
});
const KEY = "rasoda:home-code-1";
/** A page on a device. `local` is that device's own storage, shared by its pages. */
function open() {
  let s: Home = load(disk[KEY] ?? null) ?? fresh("2026-12-28");
  const k = keeper("home-code-1", () => s, (got) => { s = got; disk[KEY] = save(got); }, () => {});
  return { k, set: (week: number) => { s = { ...s, week }; disk[KEY] = save(s); k.changed(); }, week: () => s.week };
}
const later = (ms: number) => vi.advanceTimersByTimeAsync(ms);

test("a cleared browser that opens while the network is down still finds her home", async () => {
  const a = open(); a.set(4); await later(800); a.k.stop();
  disk = {}; lose = true;
  const b = open(); void b.k.pull(); await later(5000); expect(b.week()).toBe(1);
  lose = false; await later(8000); expect(b.week()).toBe(4);
  b.k.stop();
});

test("answers lost over several refreshes never bring an older screen back", async () => {
  const a = open(); a.set(1); lose = true; await later(800); a.k.stop();
  const b = open(); b.set(2); await later(100); b.k.stop();
  const c = open(); c.set(3); await later(100); c.k.stop();
  lose = false;
  const d = open(); await d.k.pull(); await later(1000);
  expect([d.week(), server?.state.week]).toEqual([3, 3]);
});
test("another phone's newer screen is used", async () => {
  const a = open(); a.set(1); await later(800);
  const mine = disk; disk = {};
  const b = open(); await b.k.pull(); expect(b.week()).toBe(1);
  b.set(5); await later(800);
  disk = mine; await a.k.pull(); expect(a.week()).toBe(5);
  a.set(6); await later(800); expect(server?.state.week).toBe(6);
});
test("two pages open in one browser follow each other", async () => {
  const a = open(); a.set(1); await later(800);
  const b = open(); await b.k.pull();
  a.set(2); await later(800);
  await b.k.pull(); expect(b.week()).toBe(2);
  b.set(3); await later(800); await a.k.pull();
  expect([a.week(), server?.state.week]).toEqual([3, 3]);
});
