/* The only thing understanding, by AI or by keywords, may hand to the rest of the app. */
import { z } from "zod";
import { known } from "./products";

const size = z.number().nullish().transform((n) => (typeof n === "number" && Number.isFinite(n) && n > 0 ? n : null));

export const Change = z.object({
  action: z.enum(["add", "remove", "set"]),
  productId: z.string().nullish().transform((id) => (id && known(id) ? id : null)),
  heard: z.string().max(300).catch(""),
  /** What the AI says the word is in English. Only for checking a name. It never leaves the server. */
  english: z.string().max(80).optional().catch(undefined),
  amount: size,
  unit: z.enum(["pack", "piece", "g", "kg", "ml", "l"]).nullable().catch(null),
  people: size,
  /** What it is for, when a dish was asked for: "paneer butter masala, 6 people". */
  dish: z.string().max(80).optional().catch(undefined),
  /** The dish needs a little of it, and most kitchens have it. It is named, and not added. */
  check: z.boolean().optional().catch(undefined),
});
export const Interpretation = z.object({ changes: z.array(Change).max(30) });
export type Change = z.infer<typeof Change>;
