import { fail, read } from "@/server/http";
import { CancelRequest, OrderRequest, cancelOrder, placeOrder } from "@/server/orders";

export async function POST(req: Request) {
  const body = await read(req, OrderRequest);
  if (!body) return fail("bad_request");
  const got = await placeOrder(body);
  return Response.json(got, { status: "order" in got ? 200 : 409 });
}

/** Undo. Doing it twice is fine. */
export async function DELETE(req: Request) {
  const body = await read(req, CancelRequest);
  if (!body) return fail("bad_request");
  return (await cancelOrder(body)) ? Response.json({ ok: true }) : fail("busy");
}
