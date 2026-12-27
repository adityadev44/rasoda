import { fail, read } from "@/server/http";
import { OrderRequest, placeOrder } from "@/server/orders";

export async function POST(req: Request) {
  const body = await read(req, OrderRequest);
  if (!body) return fail("bad_request");
  const got = await placeOrder(body);
  return Response.json(got, { status: "order" in got ? 200 : 409 });
}
