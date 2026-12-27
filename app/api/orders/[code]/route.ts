import { fail } from "@/server/http";
import { isHome } from "@/server/homes";
import { pastOrders } from "@/server/orders";

export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!isHome(code)) return fail("bad_request");
  const orders = await pastOrders(code);
  return orders ? Response.json({ orders }, { headers: { "cache-control": "no-store" } }) : fail("busy");
}
