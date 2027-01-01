import { size } from "../core/real";
import type { Turn } from "./households";

export type Got = { lane: string; items: { product: { name: string; pack: string } | null; packs: number }[]; compare?: string[] };
/** What was wrong with one answer. An empty list is a pass. */
export function faults(turn: Turn, got: Got): string[] {
  const out: string[] = [], chosen = got.items.flatMap((i) => (i.product ? [{ ...i.product, packs: i.packs }] : []));
  if (got.lane !== turn.lane) out.push(`went to ${got.lane}, not ${turn.lane}`);
  if (turn.nothing && chosen.length) out.push(`offered ${chosen.length} things when nothing was asked for`);
  for (const { item, grams } of turn.must ?? []) {
    const found = chosen.filter((p) => item.test(p.name));
    if (!found.length) { out.push(`missing ${item.source}`); continue; }
    if (!grams || got.compare) continue;
    const total = found.reduce((s, p) => s + p.packs * (size(p.pack, "g")?.n ?? 0), 0);
    // A shop sells whole packs, so going over by less than one pack is right.
    const pack = Math.max(...found.map((p) => size(p.pack, "g")?.n ?? 0));
    if (total < grams[0] || total >= grams[1] + pack) out.push(`${item.source}: ${total} g or ml, wanted ${grams[0]} to ${grams[1]}`);
  }
  for (const p of chosen) if (turn.never?.test(p.name)) out.push(`should not offer ${p.name}`);
  return out;
}
