/* Words to changes. If the server can't be reached, the same keyword matcher runs here. */
import { Interpretation, type Change } from "@/core/changes";
import { read, relative } from "@/core/names";

export type Read = { changes: Change[]; how: "ai" | "matcher"; model: string; costPaise: number };

export async function understand(text: string, cart: { productId: string; packs: number }[], from: "owner" | "cook"): Promise<Read> {
  try {
    const r = await fetch("/api/interpret", {
      method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({ text: text.slice(0, 300), cart: cart.map((l) => ({ productId: l.productId, packs: l.packs })), from }),
    });
    if (!r.ok) throw new Error();
    const got = await r.json();
    return { changes: Interpretation.parse({ changes: got.changes }).changes, how: got.source === "ai" ? "ai" : "matcher", model: got.model ?? "", costPaise: Number(got.costPaise) || 0 };
  } catch {
    return { changes: relative(read(text), text, cart), how: "matcher", model: "keyword matcher", costPaise: 0 };
  }
}
