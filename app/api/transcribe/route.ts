import { fail } from "@/server/http";
import { allow } from "@/server/limits";
import { firstOf, hear, pick } from "@/server/providers";

export const maxDuration = 45;

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length")) > 2_200_000) return fail("too_long");
  let audio: unknown, said: unknown;
  try { const form = await req.formData(); audio = form.get("audio"); said = form.get("seconds"); } catch { return fail("bad_request"); }
  if (!(audio instanceof Blob)) return fail("bad_request");
  if (audio.size > 2_000_000) return fail("too_long");
  if (audio.size < 200) return fail("empty");
  // Recordings don't carry their length, so the browser says it. It is only used to work out the cost.
  const seconds = Math.min(30, Math.max(1, Number(said) || audio.size / 4000));
  const list = pick().hear;
  if (!list.length) return fail("busy");
  if (!(await allow(req))) return fail("limit");
  const note = audio;
  const got = await firstOf(list, async (p) => ({ ...(await hear(p, note, seconds)), model: p.model }));
  if (!got) return fail("busy");
  if (!got.text) return fail("empty");
  return Response.json({ text: got.text.slice(0, 300), seconds, costPaise: got.costPaise, model: got.model });
}
