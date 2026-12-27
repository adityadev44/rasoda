/* Who decides. Only the owner's own rules can send an order without asking.
   These inputs are all there is: no transcript, and nothing an AI said. */
import { P } from "./catalogue";
import type { Line } from "./cart";

export type AlwaysRule = { productId: string; maxPacks: number; maxPrice: number; minDaysBetween: number };

const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** `maxPrice` is the price of one pack when the rule was made. Up to 10% more is still fine. */
export function decide(lines: Line[], rules: AlwaysRule[], lastOrdered: Record<string, string>, today: string): "send" | "ask" {
  if (!lines.length) return "ask";
  const fine = lines.every((l) => {
    const rule = rules.find((r) => r.productId === l.productId);
    if (!rule || !P[l.productId]) return false;
    const last = lastOrdered[l.productId];
    return l.packs >= 1 && l.packs <= rule.maxPacks && P[l.productId].pr * 10 <= rule.maxPrice * 11 && (!last || days(last, today) >= rule.minDaysBetween);
  });
  return fine ? "send" : "ask";
}
