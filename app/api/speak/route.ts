import { z } from "zod";
import { known } from "@/core/products";
import { NOTICE, spokenCheck, spokenList, spokenMissing, spokenOff, spokenReply } from "@/core/replies";
import { fail, read } from "@/server/http";
import { allow } from "@/server/limits";
import { firstOf, pick, speak } from "@/server/providers";

export const maxDuration = 45;

const id = z.string().refine(known);
/** Her own word for something the store doesn't have. Letters only, and short. */
const missing = z.array(z.string().regex(/^[\p{L}\p{M} ]{1,40}$/u)).max(4);
const Body = z.union([
  z.object({ missing: missing.min(1) }).strict(),
  z.object({ notice: z.enum(["late", "absent", "dish"]) }).strict(),
  z.object({ lines: z.array(z.object({ productId: id, packs: z.number().int().min(1).max(10) })).max(30), off: z.array(id).max(30).optional(), check: z.array(id).max(30).optional(), missing: missing.optional() }).refine((b) => b.lines.length || b.off?.length),
  z.object({ reply: z.enum(["coming", "delivered", "cancelled", "sent", "later", "unseen", "missed"]), gone: z.array(id).max(30) }),
]);

function words(body: z.infer<typeof Body>) {
  if ("reply" in body) return spokenReply(body.reply, body.gone);
  if ("notice" in body) return NOTICE[body.notice];
  return [...("lines" in body && body.lines.length ? [spokenList(body.lines)] : []), ...("off" in body && body.off?.length ? [spokenOff(body.off)] : []), ...(body.missing?.length ? [spokenMissing(body.missing)] : []), ...("check" in body && body.check?.length ? [spokenCheck(body.check)] : [])].join(" ");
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
