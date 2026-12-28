/* Words to changes: the AI if there is one, then the keyword matcher. Neither sees a price. */
import type { Change } from "../core/changes";
import { read, relative } from "../core/names";
import { firstOf, pick, understand, type Cart } from "./providers";

export type Understood = { changes: Change[]; source: "ai" | "matcher"; model: string; costPaise: number };

export async function interpret(text: string, cart: Cart, from: "owner" | "cook", allowed: () => Promise<boolean>): Promise<Understood> {
  const list = pick().understand;
  const got = list.length && (await allowed()) ? await firstOf(list, (p) => understand(p, text, cart, from)) : null;
  return got ? { ...got, source: "ai" } : { changes: relative(read(text), text, cart), source: "matcher", model: "keyword matcher", costPaise: 0 };
}
