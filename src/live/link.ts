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

export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");

/** False only if trying again could help. */
export async function post(code: string, to: "owner" | "cook", message: ToOwner | ToCook) {
  try {
    const r = await fetch(`/api/home/${code}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ to, message }), signal: AbortSignal.timeout(10_000) });
    return r.ok || r.status === 400;
  } catch { return false; }
}

/** Asks for new messages every 2 seconds while the page can be seen, and every 10 while the link is down. */
export function follow<M>(code: string, to: "owner" | "cook", got: (messages: M[], first: boolean) => void, tick?: () => void) {
  const key = `rasoda:${code}:${to}:seq`;
  let after = Number(store.get(key)) || 0, first = !after, over = false, timer: ReturnType<typeof setTimeout>;
  const ask = async () => {
    clearTimeout(timer);
    let wait = 2000;
    if (!document.hidden) {
      try {
        const r = await fetch(`/api/home/${code}?to=${to}&after=${after}`, { signal: AbortSignal.timeout(10_000) });
        if (!r.ok) throw new Error();
        const { messages, seq } = (await r.json()) as { messages: { seq: number; message: M }[]; seq: number };
        if (over) return;
        if (seq > after) { after = seq; store.set(key, String(seq)); }
        if (messages.length) got(messages.map((m) => m.message), first);
        first = false;
        tick?.();
      } catch { wait = 10_000; }
    }
    if (!over) timer = setTimeout(ask, wait);
  };
  void ask();
  return () => { over = true; clearTimeout(timer); };
}
