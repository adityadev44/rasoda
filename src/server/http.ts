import type { z } from "zod";

const STATUS = { bad_request: 400, empty: 422, too_long: 413, limit: 429, busy: 503, ended: 410 };
export const fail = (error: keyof typeof STATUS) => Response.json({ error }, { status: STATUS[error] });

/** The checked body, or null if it isn't what the route takes. */
export async function read<S extends z.ZodType>(req: Request, shape: S): Promise<z.infer<S> | null> {
  try { return shape.parse(await req.json()); } catch { return null; }
}
