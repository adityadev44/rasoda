import { z } from "zod";
import { CODE, ToCook, ToOwner } from "@/core/messages";
import { send, since } from "@/server/home";
import { fail, read } from "@/server/http";

type Context = { params: Promise<{ code: string }> };
const Body = z.discriminatedUnion("to", [z.object({ to: z.literal("owner"), message: ToOwner }), z.object({ to: z.literal("cook"), message: ToCook })]);

export async function POST(req: Request, { params }: Context) {
  const { code } = await params;
  const body = await read(req, Body);
  if (!body || !CODE.test(code)) return fail("bad_request");
  const seq = await send(code, body.to, body.message);
  return seq ? Response.json({ seq }) : fail("busy");
}

export async function GET(req: Request, { params }: Context) {
  const { code } = await params;
  const query = new URL(req.url).searchParams, to = query.get("to"), after = Number(query.get("after") ?? 0);
  if (!CODE.test(code) || (to !== "owner" && to !== "cook") || !Number.isFinite(after)) return fail("bad_request");
  const got = await since(code, to, after);
  return got ? Response.json(got, { headers: { "cache-control": "no-store" } }) : fail("busy");
}
