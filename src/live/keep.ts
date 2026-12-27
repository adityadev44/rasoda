/* Keeps Kokilaben's screen on the server, so another phone, or a cleared browser, opens the same home.
   The copy on this device is what she sees at once, and what is used when there is no network. */
import { load, save, type Home } from "@/core/home";
import { ask, newId, store } from "./link";

type Answer = { state?: unknown; rev?: number; by?: string; left?: Record<string, number> };

export function keeper(code: string, now: () => Home, adopt: (s: Home) => void, shelves: (left: Record<string, number>) => void) {
  const REV = `rasoda:${code}:rev`, UNSENT = `rasoda:${code}:unsent`, BY = `rasoda:${code}:by`, path = `/api/state/${code}`;
  // This page's name, and the page that last changed the copy on this device. If the page closes before a save is answered,
  // the server has a newer number with older contents. That save was ours, so the copy here is the newer one.
  const me = newId().slice(0, 12);
  const ours = (by?: string) => !!by && (by === me || by === store.get(BY));
  let rev = Number(store.get(REV)) || 0, sent = "", busy = false, over = false, timer: ReturnType<typeof setTimeout> | undefined;
  const at = (n: number) => { rev = n; store.set(REV, String(n)); };
  const wait = (ms: number) => { clearTimeout(timer); if (!over) timer = setTimeout(() => void push(), ms); };
  const take = (state: unknown, n: number) => {
    const got = load(JSON.stringify(state));
    at(n);
    if (!got) return;
    sent = save(got);
    store.set(UNSENT, "");
    adopt(got);
  };

  async function push() {
    if (busy || over) return;
    const text = save(now());
    if (text === sent) { store.set(UNSENT, ""); return; }
    busy = true;
    const got = await ask<Answer>(path, "PUT", { state: text, rev, by: me });
    busy = false;
    if (over) return;
    if (!got) return wait(10_000);
    if (got.status === 409 && got.body.state) {
      // Another phone saved first. Its screen wins, unless an order is going out from this one.
      if (!ours(got.body.by) && !now().pending) return take(got.body.state, got.body.rev!);
      at(got.body.rev!);
      return wait(0);
    }
    sent = text;
    if (got.status === 200) at(got.body.rev!);
    if (save(now()) === sent) store.set(UNSENT, ""); else wait(300);
  }
  async function pull() {
    const got = await ask<Answer>(path);
    if (!got || got.status !== 200 || over) return;
    const { state, rev: theirs = 0, by, left = {} } = got.body, mine = ours(by);
    if (mine && theirs > rev) at(theirs);
    if (state && !mine && theirs > rev && !now().pending) take(state, theirs);
    else if (store.get(UNSENT)) wait(0);
    shelves(left);
  }
  return {
    pull,
    /** Something changed on this screen. */
    changed() { if (save(now()) !== sent) { store.set(UNSENT, "1"); store.set(BY, me); wait(700); } },
    stop() { over = true; clearTimeout(timer); },
  };
}
