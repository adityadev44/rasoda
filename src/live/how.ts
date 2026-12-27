/* "How AI made this order": this order's real words, and what really read them. */
import { P, cap, list } from "@/core/catalogue";
import { FIRST_NOTE } from "@/core/first-note";
import type { Home, Read } from "@/core/home";
import { NOTES } from "@/core/replies";

const heard = (r: Read) => (r.heardBy === "browser" ? "The browser's own speech recognition" : r.heardBy);
const rupees = (paise: number) => (paise < 1 ? "less than ₹0.01" : `₹${(paise / 100).toFixed(2)}`);

export function how(s: Home) {
  const cook = s.from === "cook", rows: { k: string; v: string }[] = [];
  const understood = (r: Read) => ({ k: r.how === "matcher" ? "The app understood" : "AI understood", v: cap(r.understood) });
  // The first note shows the words the AI really heard. The card keeps them in Roman letters.
  const read = cook && s.note?.how === "saved" && s.note.model ? s.note : null;
  if (cook && s.note) rows.push({ k: "Rashi said", v: read && read.text === NOTES.first.quote ? FIRST_NOTE.text : s.note.text }, understood(s.note));
  if (!cook) rows.push({ k: "You added", v: cap(list(s.placed.map((l) => P[l.productId].s))) });
  for (const r of s.said) rows.push({ k: "You said", v: r.text }, understood(r));
  rows.push(cook ? { k: "The app checked", v: "Price, stock and what you've ordered before" } : { k: "The app checked", v: "Price and stock" });
  if (cook) rows.push({ k: "Who decided", v: "You. AI can never approve spending" });

  const reads = [...(cook && s.note ? [s.note] : []), ...s.said], now = reads.filter((r) => r.how !== "saved");
  const ears = [...new Set(now.map(heard).filter((h) => h && h !== "typed"))], minds = [...new Set(now.filter((r) => r.how === "ai").map((r) => r.model).filter(Boolean))];
  const cost = now.reduce((t, r) => t + r.costPaise, 0);
  const note = [
    read ? `Rashi's note was read earlier. ${read.heardBy} heard it and ${read.model} understood it, for ${rupees(read.costPaise)}.` : reads.some((r) => r.how === "saved") && "Rashi's note is a saved example. It was read earlier.",
    now.length && (reads.length > now.length ? "Your change was read live." : "It was read live."),
    ears.length && `${ears.join(" and ")} heard it.`,
    minds.length && `${minds.join(" and ")} understood it.`,
    now.some((r) => r.how === "matcher") && "A keyword matcher read the words, not AI.",
    cost > 0 ? `Measured AI cost${read ? " of your change" : ""}: ${rupees(cost)}.` : read && !now.length ? "" : "AI cost for this order: ₹0.",
  ].filter(Boolean).join(" ");
  return { rows, note };
}
