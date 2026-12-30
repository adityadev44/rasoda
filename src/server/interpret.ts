/* Words to changes: the AI if there is one, then the keyword matcher. Neither sees a price. */
import type { Change } from "../core/changes";
import { atHome, read, relative } from "../core/names";
import { asksForDish, noDish, withDish } from "../core/recipe";
import { firstOf, pick, plan, understand, type Cart } from "./providers";

export type Understood = { changes: Change[]; source: "ai" | "matcher"; model: string; costPaise: number };

export async function interpret(text: string, cart: Cart, from: "owner" | "cook", allowed: () => Promise<boolean>): Promise<Understood> {
  // No dish was named, so there is nothing to work out. Asked anyway, the AI makes one up.
  if (noDish(text)) return { changes: [], source: "matcher", model: "keyword matcher", costPaise: 0 };
  const list = pick().understand;
  if (!list.length || !(await allowed())) return byRule(text, cart);
  // A dish needs two answers, asked at the same time so she doesn't wait twice: what was asked for, and what goes into it.
  const [got, dish] = await Promise.all([firstOf(list, (p) => understand(p, text, cart, from)), asksForDish(text) ? firstOf(list, (p) => plan(p, text)) : null]);
  if (!got && !dish?.changes.length) return byRule(text, cart);
  const plain = got ?? byRule(text, cart);
  return { changes: withDish(plain.changes, dish?.changes ?? [], atHome(text), cart).slice(0, 30), source: "ai", model: got?.model ?? dish!.model, costPaise: plain.costPaise + (dish?.costPaise ?? 0) };
}
const byRule = (text: string, cart: Cart): Understood => ({ changes: relative(read(text), text, cart), source: "matcher", model: "keyword matcher", costPaise: 0 });
