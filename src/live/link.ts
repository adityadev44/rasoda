/* Carries messages between two phones with the same code. If it can't, both screens carry on alone. */
import type { ToCook, ToOwner } from "@/core/messages";

export const store = {
  get(key: string) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key: string, value: string) { try { localStorage.setItem(key, value); } catch {} },
};

/** This device's own home, or the one in the link. */
export function homeCode(asked?: string) {
  if (asked) return asked;
  const kept = store.get("rasoda:home");
  if (kept) return kept;
  const made = newId().slice(0, 18);
  store.set("rasoda:home", made);
  return made;
}

/** How long to wait after a failed try: 1 s, 2, 4, 8, then every 10. A connection can go dead for some seconds, and she shouldn't wait longer than that. */
export const again = (failed: number) => Math.min(10_000, 1000 * 2 ** Math.max(0, failed - 1));

/** Asks the server, and gives null if it can't answer. */
export async function ask<T>(path: string, method = "GET", body?: unknown): Promise<{ status: number; body: T } | null> {
  try {
    // A save still goes out if she closes the page.
    const r = await fetch(path, { method, keepalive: method !== "GET", signal: AbortSignal.timeout(6000), ...(body === undefined ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }) });
    return r.status >= 500 ? null : { status: r.status, body: await r.json() };
  } catch { return null; }
}

export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");

/** "bad" means trying again can't help. Only "ok" may ever be shown as sent. */
export async function post(code: string, to: "owner" | "cook", message: ToOwner | ToCook): Promise<"ok" | "bad" | "again"> {
  try {
    const r = await fetch(`/api/home/${code}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ to, message }), signal: AbortSignal.timeout(10_000) });
    return r.ok ? "ok" : [400, 404, 410].includes(r.status) ? "bad" : "again";
  } catch { return "again"; }
}

/** Asks for new messages every 2 seconds while the page can be seen, and again soon if the link is down. */
export type Follow = {
  /** The last message this screen has already used. Without it, the last one this device has seen. */
  from?: number;
  tick?: () => void;
  /** The link has been replaced, or never worked. */
  ended?: () => void;
};
export function follow<M>(code: string, to: "owner" | "cook", got: (messages: { seq: number; message: M }[], first: boolean) => void, { from, tick, ended }: Follow = {}) {
  const key = `rasoda:${code}:${to}:seq`;
  let after = from ?? (Number(store.get(key)) || 0), first = !after, over = false, failed = 0, timer: ReturnType<typeof setTimeout>;
  const ask = async () => {
    clearTimeout(timer);
    let wait = 2000;
    if (!document.hidden) {
      try {
        const r = await fetch(`/api/home/${code}?to=${to}&after=${after}`, { signal: AbortSignal.timeout(6000) });
        if (over) return;
        if (r.status === 404 || r.status === 410) { over = true; ended?.(); return; }
        if (!r.ok) throw new Error();
        const { messages, seq } = (await r.json()) as { messages: { seq: number; message: M }[]; seq: number };
        if (over) return;
        if (seq > after) { after = seq; store.set(key, String(seq)); }
        if (messages.length) got(messages, first);
        first = false;
        failed = 0;
        tick?.();
      } catch { wait = again(++failed); }
    }
    if (!over) timer = setTimeout(ask, wait);
  };
  void ask();
  return () => { over = true; clearTimeout(timer); };
}
