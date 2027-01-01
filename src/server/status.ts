/* Is each thing this depends on working, right now? Asked only when the status page is opened. */
import { pick, speak, understand } from "./providers";
import { call } from "./zepto";
import { searchShop } from "./public";
import { zepto, type Store } from "./shop";
import { why } from "./trace";

export type Check = { name: string; ok: boolean; ms: number; detail: string };
async function one(name: string, job: () => Promise<string>): Promise<Check> {
  const t = performance.now(), ms = () => Math.round(performance.now() - t);
  try { const detail = await job(); return { name, ok: true, ms: ms(), detail }; } catch (e) { return { name, ok: false, ms: ms(), detail: why(e) }; }
}
export function check(store: Store): Promise<Check[]> {
  const p = pick();
  return Promise.all([
    store === "public" ? one("Shop search", async () => `${(await searchShop("milk")).length} results`) : one("Zepto: signed in and answering", async () => {
      const r = await call(await zepto(), "view_cart");
      if (r.isError) throw new Error(JSON.stringify(r.content));
      return "Cart can be read";
    }),
    one("AI that reads requests", async () => {
      if (!p.understand.length) throw new Error("status 401");
      await understand(p.understand[0], "milk", [], "owner");
      return p.understand[0].model;
    }),
    one("Voice that speaks", async () => {
      if (!p.speak.length) return "The browser's own voice";
      await speak(p.speak[0], "हाँ");
      return p.speak[0].model;
    }),
    one("Hearing", async () => (p.hear.length ? `${p.hear[0].model} (key set; not tried here)` : "The browser's own listening")),
  ]);
}
