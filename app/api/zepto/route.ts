import { serve } from "@/server/serve";
import { local } from "@/server/shop";
import { check } from "@/server/status";

export async function GET(req: Request) {
  if (!local(req)) return new Response(null, { status: 404 });
  return Response.json({ checks: await check("zepto") });
}
export async function POST(req: Request) {
  return local(req) ? serve(req, "zepto") : new Response(null, { status: 404 });
}
