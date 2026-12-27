import { z } from "zod";
import { known } from "@/core/products";
import { spokenList, spokenReply } from "@/core/replies";
import { fail, read } from "@/server/http";
import { allow } from "@/server/limits";
import { firstOf, pick, speak } from "@/server/providers";

export const maxDuration = 45;

const id = z.string().refine(known);
const Body = z.union([
  z.object({ lines: z.array(z.object({ productId: id, packs: z.number().int().min(1).max(10) })).min(1).max(16) }),
  z.object({ reply: z.enum(["coming", "cancelled", "sent", "later", "unseen", "missed"]), gone: z.array(id).max(16) }),
]);

export async function POST(req: Request) {
  const body = await read(req, Body);
  if (!body) return fail("bad_request");
  const list = pick().speak;
  if (!list.length) return fail("busy");
  if (!(await allow(req))) return fail("limit");
  const got = await firstOf(list, (p) => speak(p, "lines" in body ? spokenList(body.lines) : spokenReply(body.reply, body.gone)));
  return got ? new Response(new Uint8Array(got.audio), { headers: { "content-type": "audio/mpeg", "x-cost-paise": String(got.costPaise) } }) : fail("busy");
}
