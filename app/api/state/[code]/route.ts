import { z } from "zod";
import { load, save } from "@/core/home";
import { fail, read } from "@/server/http";
import { clearHome, getHome, isHome, putHome } from "@/server/homes";

type Context = { params: Promise<{ code: string }> };
const Body = z.object({ state: z.string().max(60_000), rev: z.number().int().min(0), by: z.string().max(40).default("") });
const quiet = { headers: { "cache-control": "no-store" } };

/** Kokilaben's saved screen, and what is left on her store's shelves today. */
export async function GET(_: Request, { params }: Context) {
  const { code } = await params;
  if (!isHome(code)) return fail("bad_request");
  const got = await getHome(code);
  return got ? Response.json(got, quiet) : fail("busy");
}
/** 409 with the newer screen if another phone saved first. */
export async function PUT(req: Request, { params }: Context) {
  const { code } = await params, body = await read(req, Body), state = body && load(body.state);
  if (!state || !isHome(code)) return fail("bad_request");
  const got = await putHome(code, save(state), body.rev, body.by);
  return got ? Response.json(got, { ...quiet, status: "state" in got ? 409 : 200 }) : fail("busy");
}
export async function DELETE(_: Request, { params }: Context) {
  const { code } = await params;
  if (!isHome(code)) return fail("bad_request");
  return (await clearHome(code)) ? Response.json({ ok: true }) : fail("busy");
}
