/* Keeps Kokilaben's screen on the server, so another phone, or a cleared browser, opens the same home.
   The copy on this device is what she sees at once, and what is used when there is no network. */
import { load, save, type Home } from "@/core/home";
import { again, ask, newId, store } from "./link";

type Answer = { state?: unknown; rev?: number; by?: string; left?: Record<string, number> };

function contents(kept: string | null): Record<string, number> {
  try { const got = JSON.parse(kept ?? "{}"); return got && typeof got === "object" ? got : {}; } catch { return {}; }
}

export function keeper(code: string, now: () => Home, adopt: (s: Home) => void, shelves: (left: Record<string, number>) => void) {
  const REV = `rasoda:${code}:rev`, UNSENT = `rasoda:${code}:unsent`, BY = `rasoda:${code}:by`, path = `/api/state/${code}`;
  // Every change has a name: this page and a count. "Has" is the last change from each page that this copy already contains.
  // If a page closes before its save is answered, the server has a newer number with older contents, and this is how we know.
  const me = newId().slice(0, 12);
  let has = contents(store.get(BY)), count = 0;
  const ours = (by?: string) => { const [page, n] = (by ?? "").split(":"); return !!page && (has[page] ?? 0) >= Number(n); };
  let rev = Number(store.get(REV)) || 0, sent = "", busy = false, over = false, timer: ReturnType<typeof setTimeout> | undefined;
  let unsaved = 0, unread = 0, look: ReturnType<typeof setTimeout> | undefined;
  const at = (n: number) => { rev = n; store.set(REV, String(n)); };
  const wait = (ms: number) => { clearTimeout(timer); if (!over) timer = setTimeout(() => void push(), ms); };
  const take = (state: unknown, n: number, by = "") => {
    const got = load(JSON.stringify(state));
    at(n);
    if (!got) return;
    sent = save(got);
    const [page, made] = by.split(":");
    has = page ? { [me]: count, [page]: Number(made) } : { [me]: count };
    store.set(BY, JSON.stringify(has));
    store.set(UNSENT, "");
    adopt(got);
  };

  async function push() {
    if (busy || over) return;
    const text = save(now());
    if (text === sent) { store.set(UNSENT, ""); return; }
    busy = true;
    const got = await ask<Answer>(path, "PUT", { state: text, rev, by: `${me}:${count}` });
    busy = false;
    if (over) return;
    if (!got) return wait(again(++unsaved));
    unsaved = 0;
    if (got.status === 409 && got.body.state) {
      // Another phone saved first. Its screen wins, unless an order is going out from this one.
      if (!ours(got.body.by) && !now().pending) return take(got.body.state, got.body.rev!, got.body.by);
      at(got.body.rev!);
      return wait(0);
    }
    sent = text;
    if (got.status === 200) at(got.body.rev!);
    if (save(now()) === sent) store.set(UNSENT, ""); else wait(300);
  }
  async function pull() {
    clearTimeout(look);
    const got = await ask<Answer>(path);
    if (over) return;
    // Without this, a cleared browser that opened at a bad moment kept the example cart and never found her home.
    if (!got) { clearTimeout(look); look = setTimeout(() => void pull(), again(++unread)); return; }
    unread = 0;
    if (got.status !== 200) return;
    const { state, rev: theirs = 0, by, left = {} } = got.body, mine = ours(by);
    if (mine && theirs > rev) at(theirs);
    if (state && !mine && theirs > rev && !now().pending) take(state, theirs, by);
    else if (store.get(UNSENT)) wait(0);
    shelves(left);
  }
  return {
    pull,
    /** Something changed on this screen. */
    changed() {
      if (save(now()) === sent) return;
      has[me] = ++count;
      store.set(UNSENT, "1");
      store.set(BY, JSON.stringify(Object.fromEntries(Object.entries(has).slice(-12))));
      wait(700);
    },
    stop() { over = true; clearTimeout(timer); clearTimeout(look); },
  };
}
