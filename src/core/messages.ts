/* What the two phones may send each other. */
import { z } from "zod";
import { Interpretation } from "./changes";
import { known } from "./products";

export const CODE = /^[a-z0-9-]{6,20}$/;
/** The code in a link: none, a good one, or null if it can't be one. Phones like to add capitals and spaces. */
export function codeIn(asked: string | string[] | undefined): string | undefined | null {
  if (asked === undefined) return undefined;
  const code = String(asked).trim().toLowerCase();
  return CODE.test(code) ? code : null;
}
const pid = z.string().refine(known);

/** Rashi's list. Kokilaben's phone works out the cart from the changes, with its own prices. */
export const ToOwner = z.object({
  type: z.literal("list"), text: z.string().min(1).max(300), changes: Interpretation.shape.changes,
  source: z.enum(["ai", "matcher"]), model: z.string().max(60), heardBy: z.string().max(60), costPaise: z.number().min(0).max(100_000),
  audio: z.string().max(2_800_000).regex(/^data:audio\/(webm|mp4|ogg|wav)[\w;=.,-]*;base64,[A-Za-z0-9+/=]+$/).nullish(),
});
export const ToCook = z.object({
  /** "cart" is what is in the list now. It is only shown, never spoken. */
  type: z.enum(["coming", "later", "cancelled", "sent", "restart", "delivered", "cart"]), ids: z.array(z.tuple([pid, z.number().int().min(1).max(10)])).max(30), gone: z.array(pid).max(30),
});
export type ToOwner = z.infer<typeof ToOwner>;
export type ToCook = z.infer<typeof ToCook>;
