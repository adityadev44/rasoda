import { z } from "zod";
import { fail, read } from "@/server/http";
import { getLink, isHome, makeLink } from "@/server/homes";

type Context = { params: Promise<{ code: string }> };

/** Rashi's link for this home, and whether she has opened it. */
export async function GET(_: Request, { params }: Context) {
  const { code } = await params;
  if (!isHome(code)) return fail("bad_request");
  const got = await getLink(code);
  return got ? Response.json(got === "none" ? { link: null, opened: false } : got, { headers: { "cache-control": "no-store" } }) : fail("busy");
}
export async function POST(req: Request, { params }: Context) {
  const { code } = await params, body = await read(req, z.object({ replace: z.boolean() }));
  if (!body || !isHome(code)) return fail("bad_request");
  const got = await makeLink(code, body.replace);
  return got ? Response.json(got) : fail("busy");
}
