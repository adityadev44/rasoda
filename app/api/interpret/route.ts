import { z } from "zod";
import { known } from "@/core/products";
import { fail, read } from "@/server/http";
import { interpret } from "@/server/interpret";
import { allow } from "@/server/limits";

export const maxDuration = 45;

const Body = z.object({
  text: z.string().trim(),
  cart: z.array(z.object({ productId: z.string().refine(known), packs: z.number().int().min(1).max(10) })).max(30),
  from: z.enum(["owner", "cook"]),
});

export async function POST(req: Request) {
  const body = await read(req, Body);
  if (!body) return fail("bad_request");
  if (!body.text) return fail("empty");
  if (body.text.length > 300) return fail("too_long");
  return Response.json(await interpret(body.text, body.cart, body.from, () => allow(req)));
}
