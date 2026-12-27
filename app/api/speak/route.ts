import { z } from "zod";
import { known } from "@/core/products";
import { spokenList, spokenMissing, spokenReply } from "@/core/replies";
import { fail, read } from "@/server/http";
import { allow } from "@/server/limits";
import { firstOf, pick, speak } from "@/server/providers";

export const maxDuration = 45;

const id = z.string().refine(known);
/** Her own word for something the store doesn't have. Letters only, and short. */
const missing = z.array(z.string().regex(/^[\p{L}\p{M} ]{1,40}$/u)).max(4);
const Body = z.union([
  z.object({ missing: missing.min(1) }).strict(),
  z.object({ lines: z.array(z.object({ productId: id, packs: z.number().int().min(1).max(10) })).min(1).max(30), missing: missing.optional() }),
  z.object({ reply: z.enum(["coming", "delivered", "cancelled", "sent", "later", "unseen", "missed"]), gone: z.array(id).max(30) }),
]);

function words(body: z.infer<typeof Body>) {
  if ("reply" in body) return spokenReply(body.reply, body.gone);
  return [..."lines" in body ? [spokenList(body.lines)] : [], ...(body.missing?.length ? [spokenMissing(body.missing)] : [])].join(" ");
}

export async function POST(req: Request) {
  const body = await read(req, Body);
  if (!body) return fail("bad_request");
  const list = pick().speak;
  if (!list.length) return fail("busy");
  if (!(await allow(req))) return fail("limit");
  const got = await firstOf(list, (p) => speak(p, words(body)));
  return got ? new Response(new Uint8Array(got.audio), { headers: { "content-type": "audio/mpeg", "x-cost-paise": String(got.costPaise) } }) : fail("busy");
}
